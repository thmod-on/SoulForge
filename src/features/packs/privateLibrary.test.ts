import { createHash } from "node:crypto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCatalog } from "../../domain/catalog";
import { demoCharacter } from "../../domain/demoCharacter";
import type { PackBundle } from "../../domain/types";
import { listCharacters, saveCharacter } from "../../storage/characterRepository";
import { loadCustomDefinitions, loadDefinitionOverrides, putDefinitionOverride, type ItemPersonalOverride } from "../../storage/compendiumRepository";
import { installLibraryPacks, installLocalPacks, loadInstalledPacks, removeLocalPack } from "../../storage/packRepository";
import { cancelPrivateLibraryUpdate, confirmPrivateLibraryUpdate, getLibraryUpdates, getMissingLibraryEntries, preparePrivateLibraryUpdate, refreshPrivateLibraryState, resumePrivateLibraryUpdate, validatePrivateLibraryCatalog, type PrivateLibraryView } from "./privateLibrary";

const catalog = validatePrivateLibraryCatalog({
  format: "soulforge-private-library-v1",
  publishedAt: "2026-10-25T12:00:00.000Z",
  packs: [
    { id: "pack.core", name: "Core", version: "2.0.0", checksum: "a".repeat(64), changes: "Revisão.", definitionCount: 3 },
    { id: "pack.hope", name: "Hope", version: "1.0.0", checksum: "b".repeat(64), changes: "Inicial.", definitionCount: 2 }
  ]
});

function bundle(id: string, version: string, item = "item"): PackBundle {
  return {
    format: "soulforge-pack-v1",
    manifest: { id, name: id, description: "Fixture", version },
    definitions: [{ id: `${id}.${item}`, packId: id, type: "item", name: "Item", summary: version, category: "equipamento", weight: 1 }]
  };
}

function libraryEntry(pack: PackBundle) {
  return { id: pack.manifest.id, name: pack.manifest.name, version: pack.manifest.version, changes: "Atualização", definitionCount: pack.definitions.length, checksum: createHash("sha256").update(JSON.stringify(pack)).digest("hex") };
}

async function setupLibrary(published: PackBundle[]) {
  let view: PrivateLibraryView = { loading: false, bootstrapComplete: false };
  let installed = await loadInstalledPacks();
  let current = createCatalog(installed, await loadCustomDefinitions());
  const access = { authenticated: true, online: true, canApply: true, failure: 0, corrupt: false };
  const fetchLibrary = vi.fn(async (path: string) => {
    if (access.failure) return Response.json({ error: "Falha de consulta" }, { status: access.failure });
    if (path.endsWith("/catalog")) return Response.json({ ...catalog, packs: published.map(libraryEntry) });
    const pack = published.find(({ manifest }) => path.endsWith(`/${manifest.id}/${manifest.version}`));
    return Response.json(access.corrupt ? {} : pack);
  });
  vi.stubGlobal("fetch", fetchLibrary);
  const deps = {
    authenticated: () => access.authenticated,
    online: () => access.online,
    canApply: () => access.canApply,
    installedPacks: () => installed,
    catalog: () => current,
    characters: listCharacters,
    view: () => view,
    setView: (next: PrivateLibraryView) => { view = next; },
    refreshCatalog: async () => {
      installed = await loadInstalledPacks();
      current = createCatalog(installed, await loadCustomDefinitions());
    }
  };
  return { deps, access, fetchLibrary };
}

function installedCopy(pack: PackBundle) {
  return { bundle: pack, checksum: libraryEntry(pack).checksum };
}

describe("atualização da Biblioteca pela PWA", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("indexedDB", new IDBFactory());
  });
  afterEach(() => vi.unstubAllGlobals());

  it("agrupa consultas simultâneas, atualiza o lote gerenciado e preserva fichas, ajustes e conteúdo local", async () => {
    const core = bundle("core", "1.0.0-local");
    const hope = bundle("hope", "1.0.0-local");
    const local = bundle("local", "1.0.0");
    await installLibraryPacks([installedCopy(core), installedCopy(hope)]);
    await installLocalPacks([local]);
    const character = { ...demoCharacter, inventory: { ...demoCharacter.inventory, entries: [{ definitionId: "core.item", quantity: 1 }] } };
    await saveCharacter(character);
    const override: ItemPersonalOverride = { id: "item-personal:core.item", kind: "item-personal", definitionId: "core.item", sourcePackVersion: "1.0.0-local", updatedAt: "2026-11-28", changes: { summary: "Meu ajuste" }, baseline: {} };
    await putDefinitionOverride(override);

    const { deps, fetchLibrary } = await setupLibrary([bundle("core", "2.0.0-local"), bundle("hope", "2.0.1-local"), bundle("local", "2.0.0"), bundle("missing", "2.0.0")]);
    await Promise.all([refreshPrivateLibraryState(deps, "login"), refreshPrivateLibraryState(deps, "online"), refreshPrivateLibraryState(deps, "foreground")]);
    await refreshPrivateLibraryState(deps, "foreground");

    expect(fetchLibrary.mock.calls.map(([path]) => path)).toEqual(["/api/library/catalog", "/api/library/packs/core/2.0.0-local", "/api/library/packs/hope/2.0.1-local"]);
    expect(deps.installedPacks().map(({ id, version }) => [id, version])).toEqual([["core", "2.0.0-local"], ["hope", "2.0.1-local"], ["local", "1.0.0"]]);
    expect(await listCharacters()).toEqual([character]);
    expect(await loadDefinitionOverrides()).toEqual([override]);
    expect(deps.view().recentUpdates?.map(({ id }) => id)).toEqual(["core", "hope"]);
    expect(deps.view().lastCheckedAt).toBeDefined();
  });

  it("adia edição, pede confirmação por perda de referência e adota arquivos somente de forma explícita", async () => {
    await installLibraryPacks([installedCopy(bundle("core", "1.0.0"))]);
    await installLocalPacks([bundle("local", "1.0.0")]);
    await saveCharacter({ ...demoCharacter, inventory: { ...demoCharacter.inventory, entries: [{ definitionId: "core.item", quantity: 1 }] } });
    const { deps, access, fetchLibrary } = await setupLibrary([bundle("core", "2.0.0", "other"), bundle("local", "2.0.0")]);
    access.canApply = false;
    await refreshPrivateLibraryState(deps, "foreground");
    expect(deps.view().deferred).toBe(true);
    expect(fetchLibrary).toHaveBeenCalledTimes(1);
    access.canApply = true;
    await resumePrivateLibraryUpdate(deps);
    expect(deps.view().reviewIds).toEqual(["core"]);
    expect(deps.installedPacks().map(({ version }) => version)).toEqual(["1.0.0", "1.0.0"]);

    await preparePrivateLibraryUpdate(deps, "core");
    expect(deps.view().pendingUpdate?.impact.references[0].characterName).toBe(demoCharacter.identity.name);
    await confirmPrivateLibraryUpdate(deps);
    expect(deps.installedPacks()[0].version).toBe("2.0.0");
    await preparePrivateLibraryUpdate(deps, "local");
    expect(deps.view().pendingUpdate?.previous?.installationSource).toBe("local");
    await confirmPrivateLibraryUpdate(deps);
    expect(deps.installedPacks()[1]).toMatchObject({ installationSource: "library", version: "2.0.0" });
  });

  it("preserva o lote se checksum, sessão ou rede falhar e retoma ao reconectar", async () => {
    await installLibraryPacks([installedCopy(bundle("core", "1.0.0"))]);
    const { deps, access } = await setupLibrary([bundle("core", "2.0.0")]);
    access.online = false;
    await refreshPrivateLibraryState(deps, "foreground");
    expect(deps.view().status).toBe("offline");
    access.online = true;
    access.failure = 401;
    await refreshPrivateLibraryState(deps, "online");
    expect(deps.view().status).toBe("sign-in");
    access.failure = 503;
    await refreshPrivateLibraryState(deps);
    expect(deps.view().status).toBe("error");
    access.failure = 0;
    access.corrupt = true;
    await refreshPrivateLibraryState(deps, "login");
    expect(deps.view().error).toMatch(/integridade/);
    expect((await loadInstalledPacks())[0].version).toBe("1.0.0");
    access.corrupt = false;
    await refreshPrivateLibraryState(deps, "online");
    expect((await loadInstalledPacks())[0].version).toBe("2.0.0");
  });

  it("adia consultas durante a revisão e recalcula o impacto antes de aplicar a decisão", async () => {
    await installLocalPacks([bundle("core", "1.0.0")]);
    const { deps, access, fetchLibrary } = await setupLibrary([bundle("core", "2.0.0", "other")]);
    const review = { ...deps, canConfirm: () => true };
    await refreshPrivateLibraryState(review);
    await preparePrivateLibraryUpdate(review, "core");
    access.canApply = false;
    await refreshPrivateLibraryState(review, "online");
    expect(fetchLibrary).toHaveBeenCalledTimes(2);
    expect(deps.view().deferredCheck).toBe(true);
    cancelPrivateLibraryUpdate(review);
    expect(deps.view().pendingUpdate).toBeUndefined();
    expect(deps.installedPacks()[0].version).toBe("1.0.0");
    access.canApply = true;
    await resumePrivateLibraryUpdate(review);
    expect(fetchLibrary).toHaveBeenCalledTimes(3);

    await preparePrivateLibraryUpdate(review, "core");
    access.canApply = false;
    await saveCharacter({ ...demoCharacter, inventory: { ...demoCharacter.inventory, entries: [{ definitionId: "core.item", quantity: 1 }] } });
    await confirmPrivateLibraryUpdate(review);
    expect(deps.view().pendingUpdate?.impactChanged).toBe(true);
    expect(deps.view().pendingUpdate?.impact.references).toHaveLength(1);
    expect(deps.installedPacks()[0].version).toBe("1.0.0");

    access.online = false;
    await confirmPrivateLibraryUpdate(review);
    expect(deps.view().status).toBe("offline");
    expect(deps.view().pendingUpdate).toBeDefined();
    access.online = true;
    await confirmPrivateLibraryUpdate(review);
    expect(deps.installedPacks()[0]).toMatchObject({ version: "2.0.0", installationSource: "library" });
    expect(deps.view().pendingUpdate).toBeUndefined();
  });

  it("respeita remoção manual e impede atualização concorrente sobre um Pack removido", async () => {
    await installLibraryPacks([installedCopy(bundle("core", "1.0.0"))]);
    const { deps } = await setupLibrary([bundle("core", "2.0.0")]);
    await refreshPrivateLibraryState(deps);
    const previous = deps.installedPacks()[0];
    await removeLocalPack("core");
    await expect(installLibraryPacks([{ ...installedCopy(bundle("core", "3.0.0")), previous }])).rejects.toThrow(/mudou/);
    await deps.refreshCatalog();
    await refreshPrivateLibraryState(deps, "login");
    expect(deps.installedPacks()).toEqual([]);
  });
});

describe("biblioteca privada de Packs", () => {
  it("rejeita catálogo sem checksum, nota ou IDs únicos", () => {
    expect(() => validatePrivateLibraryCatalog({ ...catalog, packs: [{ ...catalog.packs[0], checksum: "ruim" }] })).toThrow("inválido");
    expect(() => validatePrivateLibraryCatalog({ ...catalog, packs: [catalog.packs[0], catalog.packs[0]] })).toThrow("inválido");
  });

  it("instala apenas os Packs ausentes e nunca trata arquivo local como atualização automática", () => {
    const installed = [
      { id: "pack.core", name: "Core", version: "1.0.0", description: "", installationSource: "local" as const },
      { id: "pack.hope", name: "Hope", version: "0.9.0", description: "", installationSource: "library" as const, libraryChecksum: "old" }
    ];
    expect(getMissingLibraryEntries(catalog, installed).map((entry) => entry.id)).toEqual([]);
    expect(getLibraryUpdates(catalog, installed).map((entry) => entry.id)).toEqual(["pack.hope"]);
  });

  it("não atualiza para uma versão mais antiga ou para a mesma versão com outro checksum", () => {
    const installed = [
      { ...bundle("pack.core", "2.0.1-local").manifest, installationSource: "library" as const },
      { ...bundle("pack.hope", "1.0.0").manifest, installationSource: "library" as const, libraryChecksum: "old" }
    ];
    expect(getLibraryUpdates(catalog, installed)).toEqual([]);
  });
});
