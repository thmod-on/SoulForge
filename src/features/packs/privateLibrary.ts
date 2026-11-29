import type { Catalog } from "../../domain/catalog";
import type { Character, PackBundle, PackManifest } from "../../domain/types";
import { validatePackBundle } from "./packValidation";
import { analyzePackUpdate, hasPackUsageImpact, type PackUsageImpact } from "./packUsage";
import { installLibraryPacks } from "../../storage/packRepository";
import { isCloudAuthenticationError, readCloudApiError } from "../../sync/cloudClient";
import { comparePackVersions } from "./packVersion";

export type PrivateLibraryEntry = {
  id: string;
  name: string;
  version: string;
  checksum: string;
  changes: string;
  definitionCount: number;
};

export type PrivateLibraryCatalog = {
  format: "soulforge-private-library-v1";
  publishedAt: string;
  packs: PrivateLibraryEntry[];
};

export type PrivateLibraryView = {
  catalog?: PrivateLibraryCatalog;
  loading: boolean;
  error?: string;
  lastCheckedAt?: string;
  bootstrapComplete: boolean;
  status?: "offline" | "sign-in" | "error";
  deferred?: boolean;
  deferredCheck?: boolean;
  deferredBootstrap?: boolean;
  reviewIds?: string[];
  recentUpdates?: PrivateLibraryEntry[];
  pendingUpdate?: DownloadedPack & { impact: PackUsageImpact; impactChanged?: boolean };
};

type DownloadedPack = { entry: PrivateLibraryEntry; bundle: PackBundle; previous?: PackManifest };

export type PrivateLibraryControllerDependencies = {
  authenticated(): boolean;
  accountId?(): string | undefined;
  online?(): boolean;
  canApply?(): boolean;
  canConfirm?(): boolean;
  installedPacks(): PackManifest[];
  catalog(): Catalog;
  characters(): Character[] | Promise<Character[]>;
  view(): PrivateLibraryView;
  setView(view: PrivateLibraryView): void;
  refreshCatalog(): Promise<void>;
  afterInstall?(): void;
};

const bootstrapKey = "soulforge.private-library.bootstrap-complete";
const lastCheckedKey = "soulforge.private-library.last-checked";
let requestInFlight: Promise<void> | undefined;
let requestAccount: string | undefined;
const foregroundInterval = 60_000;

export function getPrivateLibraryBootstrapComplete(): boolean {
  return localStorage.getItem(bootstrapKey) === "true";
}

export function markPrivateLibraryBootstrapComplete(): void {
  localStorage.setItem(bootstrapKey, "true");
}

export function getInitialPrivateLibraryView(): PrivateLibraryView {
  const checked = localStorage.getItem(lastCheckedKey);
  return { loading: false, bootstrapComplete: getPrivateLibraryBootstrapComplete(), lastCheckedAt: checked && Number.isFinite(Date.parse(checked)) ? checked : undefined };
}

export async function fetchPrivateLibraryCatalog(): Promise<PrivateLibraryCatalog> {
  const response = await fetch("/api/library/catalog", { credentials: "same-origin", cache: "no-store" });
  if (!response.ok) throw await readCloudApiError(response, "Não foi possível consultar a biblioteca privada.");
  return validatePrivateLibraryCatalog(await response.json());
}

export function validatePrivateLibraryCatalog(value: unknown): PrivateLibraryCatalog {
  if (!value || typeof value !== "object") throw new Error("O catálogo privado é inválido.");
  const candidate = value as Partial<PrivateLibraryCatalog>;
  if (candidate.format !== "soulforge-private-library-v1" || typeof candidate.publishedAt !== "string" || !Array.isArray(candidate.packs) || !candidate.packs.length) throw new Error("O catálogo privado é inválido.");
  const ids = new Set<string>();
  const packs = candidate.packs.map((entry) => {
    if (!entry || typeof entry !== "object") throw new Error("O catálogo privado contém um Pack inválido.");
    const pack = entry as Partial<PrivateLibraryEntry>;
    if (typeof pack.id !== "string" || !pack.id || ids.has(pack.id) || typeof pack.name !== "string" || !pack.name || typeof pack.version !== "string" || !pack.version || !/^[a-f0-9]{64}$/i.test(String(pack.checksum)) || typeof pack.changes !== "string" || !pack.changes.trim() || !Number.isInteger(pack.definitionCount) || Number(pack.definitionCount) < 1) throw new Error("O catálogo privado contém um Pack inválido.");
    const id = pack.id as string;
    const name = pack.name as string;
    const version = pack.version as string;
    const checksum = pack.checksum as string;
    const changes = pack.changes as string;
    const definitionCount = pack.definitionCount as number;
    ids.add(id);
    return { id, name, version, checksum: checksum.toLowerCase(), changes, definitionCount };
  });
  return { format: "soulforge-private-library-v1", publishedAt: candidate.publishedAt, packs };
}

export async function downloadPrivateLibraryBundle(entry: PrivateLibraryEntry): Promise<PackBundle> {
  const response = await fetch(`/api/library/packs/${encodeURIComponent(entry.id)}/${encodeURIComponent(entry.version)}`, { credentials: "same-origin", cache: "no-store" });
  if (!response.ok) throw await readCloudApiError(response, `Não foi possível baixar ${entry.name}.`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (await sha256(bytes) !== entry.checksum) throw new Error(`A verificação de integridade de ${entry.name} falhou.`);
  const bundle = validatePackBundle(JSON.parse(new TextDecoder().decode(bytes)));
  if (bundle.manifest.id !== entry.id || bundle.manifest.version !== entry.version || bundle.definitions.length !== entry.definitionCount) throw new Error(`O conteúdo recebido para ${entry.name} não corresponde ao catálogo.`);
  return bundle;
}

function runLibraryTask(deps: PrivateLibraryControllerDependencies, task: (stillAuthorized: () => boolean) => Promise<void>): Promise<void> {
  if (requestInFlight) return requestInFlight;
  if (!deps.authenticated()) return Promise.resolve();
  if (deps.online?.() === false) {
    deps.setView({ ...deps.view(), loading: false, status: "offline", error: undefined });
    return Promise.resolve();
  }

  const account = deps.accountId?.();
  const stillAuthorized = () => deps.authenticated() && deps.accountId?.() === account;
  requestAccount = account;
  requestInFlight = Promise.resolve().then(async () => {
    try {
      if (!stillAuthorized()) return;
      deps.setView({ ...deps.view(), loading: true, status: undefined, error: undefined });
      await task(stillAuthorized);
    } catch (error) {
      if (stillAuthorized() || isCloudAuthenticationError(error)) {
        const status = isCloudAuthenticationError(error) ? "sign-in" : deps.online?.() === false ? "offline" : "error";
        deps.setView({ ...deps.view(), status, deferred: false,
          ...(status === "sign-in" ? { pendingUpdate: undefined } : {}),
          error: error instanceof Error ? error.message : "Não foi possível acessar a Biblioteca." });
      }
    } finally {
      requestInFlight = undefined;
      deps.setView({ ...deps.view(), loading: false });
    }
  });
  return requestInFlight;
}

export function refreshPrivateLibraryState(deps: PrivateLibraryControllerDependencies, trigger: "login" | "foreground" | "online" | "manual" = "manual"): Promise<void> {
  if (trigger === "login" && requestInFlight && requestAccount !== deps.accountId?.()) return requestInFlight.then(() => refreshPrivateLibraryState(deps, trigger));
  const view = deps.view();
  if (view.pendingUpdate && trigger !== "login") {
    if (!view.deferredCheck) deps.setView({ ...view, deferredCheck: true });
    return Promise.resolve();
  }
  if (trigger === "foreground" && deps.online?.() !== false && view.catalog && !view.status && Date.now() - Date.parse(view.lastCheckedAt ?? "") < foregroundInterval) return resumePrivateLibraryUpdate(deps);
  return runLibraryTask(deps, async (stillAuthorized) => {
    if (deps.view().deferredCheck) deps.setView({ ...deps.view(), deferredCheck: false });
    const catalog = await fetchPrivateLibraryCatalog();
    if (!stillAuthorized()) return;
    const bootstrap = !getPrivateLibraryBootstrapComplete() && !deps.installedPacks().length;
    if (deps.installedPacks().length) markPrivateLibraryBootstrapComplete();
    const lastCheckedAt = new Date().toISOString();
    localStorage.setItem(lastCheckedKey, lastCheckedAt);
    deps.setView({ ...deps.view(), ...(trigger === "login" ? { pendingUpdate: undefined } : {}), catalog, lastCheckedAt, bootstrapComplete: getPrivateLibraryBootstrapComplete() });
    await applySafeUpdates(deps, stillAuthorized, (trigger === "login" || Boolean(view.deferredBootstrap)) && bootstrap);
  });
}

export function resumePrivateLibraryUpdate(deps: PrivateLibraryControllerDependencies): Promise<void> {
  const view = deps.view();
  if (view.loading || deps.canApply?.() === false || view.pendingUpdate || deps.online?.() === false) return Promise.resolve();
  if (view.deferredCheck) return refreshPrivateLibraryState(deps);
  if (!view.deferred) return Promise.resolve();
  return runLibraryTask(deps, (stillAuthorized) => applySafeUpdates(deps, stillAuthorized, Boolean(deps.view().deferredBootstrap) && !getPrivateLibraryBootstrapComplete() && !deps.installedPacks().length));
}

async function applySafeUpdates(deps: PrivateLibraryControllerDependencies, stillAuthorized: () => boolean, bootstrap = false): Promise<void> {
  const view = deps.view();
  const installed = deps.installedPacks();
  const entries = bootstrap ? getMissingLibraryEntries(view.catalog, installed) : getLibraryUpdates(view.catalog, installed);
  if (view.pendingUpdate || deps.canApply?.() === false) {
    deps.setView({ ...view, deferred: Boolean(entries.length), deferredBootstrap: bootstrap && Boolean(entries.length) });
    return;
  }
  deps.setView({ ...view, deferred: false, deferredBootstrap: false, ...(entries.length ? {} : { reviewIds: [] }) });
  if (!entries.length) return;
  const downloaded = await Promise.all(entries.map((entry) => downloadForInstall(entry, installed)));
  if (!stillAuthorized()) return;
  const characters = await deps.characters();
  const catalog = deps.catalog();
  const reviewIds: string[] = [];
  const safe = downloaded.filter(({ entry, bundle }) => {
    if (!hasPackUsageImpact(analyzePackUpdate(characters, catalog, [bundle]))) return true;
    reviewIds.push(entry.id);
    return false;
  });
  deps.setView({ ...deps.view(), reviewIds });
  if (deps.canApply?.() === false) {
    deps.setView({ ...deps.view(), deferred: true, deferredBootstrap: bootstrap });
    return;
  }
  if (stillAuthorized() && safe.length) await applyDownloads(deps, safe);
}

export function installMissingPrivateLibrary(deps: PrivateLibraryControllerDependencies, id?: string): Promise<void> {
  return runLibraryTask(deps, async (stillAuthorized) => {
    const installed = deps.installedPacks();
    const entries = getMissingLibraryEntries(deps.view().catalog, installed).filter((entry) => !id || entry.id === id);
    const downloaded = await Promise.all(entries.map((entry) => downloadForInstall(entry, installed)));
    if (stillAuthorized() && downloaded.length && deps.canApply?.() !== false) await applyDownloads(deps, downloaded);
  });
}

export function canAdoptLibraryPack(entry: PrivateLibraryEntry, local: PackManifest): boolean {
  const comparison = comparePackVersions(entry.version, local.version);
  return local.installationSource !== "library" && (comparison === 0 || comparison === 1);
}

export function preparePrivateLibraryUpdate(deps: PrivateLibraryControllerDependencies, id: string): Promise<void> {
  return runLibraryTask(deps, async (stillAuthorized) => {
    const entry = deps.view().catalog?.packs.find((pack) => pack.id === id);
    const installed = deps.installedPacks();
    const local = installed.find((pack) => pack.id === id);
    if (!entry || !local || !(canAdoptLibraryPack(entry, local) || comparePackVersions(entry.version, local.version) === 1)) return;
    const downloaded = await downloadForInstall(entry, installed);
    const impact = analyzePackUpdate(await deps.characters(), deps.catalog(), [downloaded.bundle]);
    if (stillAuthorized()) deps.setView({ ...deps.view(), pendingUpdate: { ...downloaded, impact } });
  });
}

export function confirmPrivateLibraryUpdate(deps: PrivateLibraryControllerDependencies): Promise<void> {
  const canConfirm = deps.canConfirm ?? deps.canApply;
  return runLibraryTask(deps, async (stillAuthorized) => {
    const pending = deps.view().pendingUpdate;
    if (!pending || canConfirm?.() === false) return;
    const available = deps.view().catalog?.packs.find(({ id }) => id === pending.entry.id);
    if (available?.checksum !== pending.entry.checksum) {
      deps.setView({ ...deps.view(), pendingUpdate: undefined });
      throw new Error("A Biblioteca mudou. Revise a versão disponível antes de confirmar.");
    }
    const impact = analyzePackUpdate(await deps.characters(), deps.catalog(), [pending.bundle]);
    if (!stillAuthorized() || canConfirm?.() === false || deps.view().pendingUpdate !== pending) return;
    if (JSON.stringify(impact.references) !== JSON.stringify(pending.impact.references)) {
      deps.setView({ ...deps.view(), pendingUpdate: { ...pending, impact, impactChanged: true } });
      return;
    }
    await applyDownloads(deps, [pending]);
    deps.setView({ ...deps.view(), pendingUpdate: undefined });
  });
}

async function downloadForInstall(entry: PrivateLibraryEntry, installed: PackManifest[]): Promise<DownloadedPack> {
  return { entry, bundle: await downloadPrivateLibraryBundle(entry), previous: installed.find(({ id }) => id === entry.id) };
}

async function applyDownloads(deps: PrivateLibraryControllerDependencies, downloads: DownloadedPack[]): Promise<void> {
  const existing = new Map(deps.catalog().definitions.map((definition) => [definition.id, definition.packId]));
  for (const { bundle } of downloads) {
    if (bundle.definitions.some(({ id, packId }) => existing.has(id) && existing.get(id) !== packId)) {
      throw new Error(`${bundle.manifest.name} contém um ID em conflito com o catálogo deste dispositivo.`);
    }
  }
  await installLibraryPacks(downloads.map(({ bundle, entry, previous }) => ({ bundle, checksum: entry.checksum, previous })));
  markPrivateLibraryBootstrapComplete();
  await deps.refreshCatalog();
  const view = deps.view();
  deps.setView({ ...view, bootstrapComplete: true, reviewIds: view.reviewIds?.filter((id) => !downloads.some(({ entry }) => entry.id === id)), recentUpdates: downloads.filter(({ previous }) => previous).map(({ entry }) => entry) });
  if (deps.canApply?.() !== false) deps.afterInstall?.();
}

export function handlePrivateLibraryAction(target: HTMLElement, deps: PrivateLibraryControllerDependencies): boolean {
  const button = target.closest<HTMLElement>("[data-library-action]");
  if (!button) return false;
  if (deps.view().loading) return true;
  const { libraryAction, packId } = button.dataset;
  if (libraryAction === "refresh") void refreshPrivateLibraryState(deps);
  if (libraryAction === "install") void installMissingPrivateLibrary(deps, packId);
  if (libraryAction === "review" && packId) void preparePrivateLibraryUpdate(deps, packId);
  if (libraryAction === "confirm") void confirmPrivateLibraryUpdate(deps);
  if (libraryAction === "cancel") cancelPrivateLibraryUpdate(deps);
  return true;
}

export function cancelPrivateLibraryUpdate(deps: PrivateLibraryControllerDependencies): void {
  if (!deps.view().loading && deps.view().pendingUpdate) deps.setView({ ...deps.view(), pendingUpdate: undefined, error: undefined });
}

export function getLibraryUpdates(catalog: PrivateLibraryCatalog | undefined, installed: PackManifest[]): PrivateLibraryEntry[] {
  if (!catalog) return [];
  const installedById = new Map(installed.map((pack) => [pack.id, pack]));
  return catalog.packs.filter((entry) => {
    const local = installedById.get(entry.id);
    return local?.installationSource === "library" && comparePackVersions(entry.version, local.version) === 1;
  });
}

export function getMissingLibraryEntries(catalog: PrivateLibraryCatalog | undefined, installed: PackManifest[]): PrivateLibraryEntry[] {
  if (!catalog) return [];
  const ids = new Set(installed.map((pack) => pack.id));
  return catalog.packs.filter((entry) => !ids.has(entry.id));
}

async function sha256(value: Uint8Array): Promise<string> {
  const copy = new Uint8Array(value).buffer;
  const digest = await crypto.subtle.digest("SHA-256", copy);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
