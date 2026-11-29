import type { PackManifest } from "../../domain/types";
import type { SettingsViewState } from "../../app/types";
import type { SyncViewModel } from "../../sync/syncCoordinator";
import { canAdoptLibraryPack, type PrivateLibraryEntry, type PrivateLibraryView } from "../packs/privateLibrary";
import { hasPackUsageImpact, type PackUsageImpact } from "../packs/packUsage";
import { comparePackVersions } from "../packs/packVersion";

type PackSettingsOptions = {
  state: SettingsViewState;
  sync: SyncViewModel;
  escapeHtml: (value: string) => string;
  getPackDisplayName: (packId: string) => string;
  getPackDisplayDescription: (pack: PackManifest) => string;
};

export function renderReviewCount({ state, sync }: PackSettingsOptions): string {
  const { privateLibrary: library, installedPacks } = state;
  if (!sync.session.authenticated || sync.status === "session-expired" || library.status === "sign-in") return "";
  const count = library.catalog?.packs.filter((entry) => {
    const installed = installedPacks.find(({ id }) => id === entry.id);
    return installed?.installationSource === "library" && comparePackVersions(entry.version, installed.version) === 1 && library.reviewIds?.includes(entry.id);
  }).length ?? 0;
  return count ? `${count} para revisar` : "";
}

export function renderPackSettings(options: PackSettingsOptions): string {
  const { state, sync, escapeHtml } = options;
  const { privateLibrary: library, installedPacks } = state;
  const authenticated = sync.session.authenticated && sync.status !== "session-expired" && library.status !== "sign-in";
  const available = authenticated ? library.catalog?.packs ?? [] : [];
  const missing = available.filter(({ id }) => !installedPacks.some((pack) => pack.id === id));
  const rows = installedPacks.map((pack) => {
    const entry = available.find(({ id }) => id === pack.id);
    return renderInstalledPack(pack, entry, Boolean(library.reviewIds?.includes(pack.id)), options);
  }).join("");
  const catalogRows = missing.map((entry) => `<article class="private-library-update" data-settings-row="${escapeHtml(entry.id)}" tabindex="-1">
    <div><strong>${escapeHtml(entry.name)}</strong><span>v${escapeHtml(entry.version)}</span></div>
    <button class="sf-action sf-action--secondary" type="button" data-library-action="install" data-pack-id="${escapeHtml(entry.id)}">Instalar</button>
  </article>`).join("");
  return `<header class="settings-section-heading"><h2 id="settings-packs-heading" tabindex="-1">Conteúdo e Packs</h2>
    <strong class="settings-section-count" data-pack-region="count">${installedPacks.length} ${installedPacks.length === 1 ? "Pack instalado" : "Packs instalados"}</strong>
  </header>
  <section class="private-library" aria-labelledby="settings-library-heading">
    <div><h3 id="settings-library-heading">Biblioteca privada</h3>${renderLibraryStatus(library, sync, escapeHtml)}</div>
    <div class="private-library-actions" data-pack-region="library-actions">
      ${authenticated ? `<button class="sf-action sf-action--secondary" type="button" data-library-action="refresh" aria-disabled="${library.loading}">Verificar agora</button>` :
        '<button class="sf-action sf-action--secondary" type="button" data-settings-go="cloud">Abrir Nuvem</button>'}
      ${missing.length && !installedPacks.length ? '<button class="sf-action sf-action--primary" type="button" data-library-action="install">Instalar biblioteca</button>' : ""}
    </div>
  </section>
  <div class="settings-pack-toolbar"><button class="sf-action sf-action--secondary" type="button" data-action="open-pack-import">Importar Pack local</button></div>
  <div class="installed-pack-list" aria-label="Packs instalados" data-pack-rows="installed">${rows || '<p class="settings-panel-copy" data-settings-row="">Nenhum Pack instalado neste dispositivo.</p>'}</div>
  <details class="settings-disclosure" data-pack-available ${installedPacks.length ? "" : "open"} ${missing.length ? "" : "hidden"}>
    <summary>Disponíveis para instalar <span data-pack-region="available-count">${missing.length}</span></summary>
    <div class="private-library-updates" data-pack-rows="available">${catalogRows}</div>
  </details>
  <div class="settings-danger-zone" data-pack-region="remove-all">
    <p>Remova todos os Packs deste dispositivo. A biblioteca não será baixada novamente até uma reinstalação explícita.</p>
    <button class="sf-action sf-action--danger" type="button" data-action="open-remove-all-installed-packs" ${installedPacks.length ? "" : "disabled"}>Remover todos os Packs</button>
  </div>`;
}

function renderInstalledPack(pack: PackManifest, entry: PrivateLibraryEntry | undefined, review: boolean, options: PackSettingsOptions): string {
  const { escapeHtml, getPackDisplayName, getPackDisplayDescription } = options;
  const managed = pack.installationSource === "library";
  const order = entry ? comparePackVersions(entry.version, pack.version) : undefined;
  const needsReview = managed && order === 1 && review;
  const action = entry && canAdoptLibraryPack(entry, pack) ? "Usar versão da Biblioteca" : needsReview ? "Revisar atualização" : "";
  const label = needsReview ? "Revisão necessária" : !managed ? "Pack local" :
    order === 1 ? "Atualização disponível" : order === -1 ? "Instalada é mais recente" :
    order === 0 ? (pack.libraryChecksum === entry?.checksum ? "Atualizado" : "Versão diverge da Biblioteca") : "";
  const name = getPackDisplayName(pack.id);
  const description = getPackDisplayDescription(pack);
  return `<article class="installed-pack${needsReview ? " installed-pack--review" : ""}" data-settings-row="${escapeHtml(pack.id)}" tabindex="-1">
    <div class="installed-pack-copy"><strong>${escapeHtml(name)}</strong>
      <span>v${escapeHtml(pack.version)} · ${managed ? "Biblioteca privada" : "Arquivo local"}${label ? ` · ${label}` : ""}</span>
      ${order === 1 && entry ? `<small>Disponível v${escapeHtml(entry.version)} · ${escapeHtml(entry.changes)}</small>` : description ? `<small>${escapeHtml(description)}</small>` : ""}
    </div>
    <div class="installed-pack-actions">
      ${action ? `<button class="sf-action sf-action--secondary" type="button" data-library-action="review" data-pack-id="${escapeHtml(pack.id)}">${action}</button>` : ""}
      <button class="sf-action sf-action--icon sf-action--danger icon-action danger-icon-action" type="button" data-action="remove-installed-pack" data-pack-id="${escapeHtml(pack.id)}" aria-label="Remover ${escapeHtml(name)}">×</button>
    </div>
  </article>`;
}

function renderLibraryStatus(library: PrivateLibraryView, sync: SyncViewModel, escapeHtml: PackSettingsOptions["escapeHtml"]): string {
  const status = library.status === "sign-in" || sync.status === "session-expired" ? "Entre novamente para acessar a Biblioteca." :
    library.status === "offline" || sync.status === "offline" ? "Sem conexão. Os Packs instalados continuam disponíveis." :
    !sync.session.authenticated ? "Entre com uma conta autorizada para acessar a Biblioteca." :
    library.loading ? "Consultando a Biblioteca…" :
    library.error ?? (library.deferred ? "Atualização aguardando o fim da edição." : library.catalog ? "Consulta concluída." : "Biblioteca ainda não consultada.");
  const updated = sync.session.authenticated && sync.status !== "session-expired" && library.status !== "sign-in" && library.recentUpdates?.length
    ? `<p>Atualizados neste dispositivo: ${library.recentUpdates.map(({ name, version }) => escapeHtml(`${name} v${version}`)).join(", ")}.</p>` : "";
  const lastChecked = library.lastCheckedAt
    ? `<p>Última verificação bem-sucedida: ${escapeHtml(new Date(library.lastCheckedAt).toLocaleString("pt-BR"))}</p>` : "";
  return `<div data-pack-region="status" role="status"><p>${escapeHtml(status)}</p>${updated}${lastChecked}</div>`;
}

export function renderPackReview(options: PackSettingsOptions): string {
  const { state: { privateLibrary: library }, sync, escapeHtml } = options;
  const pending = library.pendingUpdate;
  if (!pending || !sync.session.authenticated || sync.status === "session-expired" || library.status === "sign-in") return "";
  const affected = hasPackUsageImpact(pending.impact);
  const title = pending.previous?.installationSource === "library" ? "Revisar atualização" : "Usar versão da Biblioteca";
  const error = library.status === "offline" ? "Sem conexão. Reconecte-se e tente novamente." : library.error;
  return `<div class="pack-review-heading">
    <h2 id="pack-review-title">${title}</h2>
    <p><strong>${escapeHtml(pending.entry.name)}</strong></p>
    <p>Instalada v${escapeHtml(pending.previous?.version ?? "")} → Disponível v${escapeHtml(pending.entry.version)}</p>
  </div>
  <div class="pack-review-body" tabindex="0" role="region" aria-label="Impacto da atualização">${renderUpdateImpact(pending.impact, escapeHtml)}</div>
  <div class="pack-review-footer">
    <div role="status">${library.loading ? "Atualizando Pack…" : error ? `<p class="form-error">${escapeHtml(error)}</p>` :
      pending.impactChanged ? "O impacto mudou. Revise as referências antes de confirmar novamente." : ""}</div>
    <div class="confirmation-actions">
      <button class="sf-action sf-action--secondary" type="button" data-library-action="cancel" aria-disabled="${library.loading}" autofocus>Cancelar</button>
      <button class="sf-action ${affected ? "sf-action--danger" : "sf-action--primary"}" type="button" data-library-action="confirm" aria-disabled="${library.loading}">${affected ? "Atualizar mesmo assim" : "Atualizar Pack"}</button>
    </div>
  </div>`;
}

function renderUpdateImpact(impact: PackUsageImpact, escapeHtml: PackSettingsOptions["escapeHtml"]): string {
  if (!hasPackUsageImpact(impact)) return '<p class="settings-panel-copy">As referências das fichas serão preservadas.</p>';
  const characters = new Map(impact.references.map(({ characterId, characterName }) => [characterId, characterName]));
  const rows = [...characters].map(([id, name]) => {
    const definitions = new Set(impact.references.filter(({ characterId }) => characterId === id).map(({ definitionName }) => definitionName));
    return `<li><strong>${escapeHtml(name)}</strong> · ${escapeHtml([...definitions].join(", "))}</li>`;
  }).join("");
  return `<div class="pack-usage-impact"><strong>${characters.size} ${characters.size === 1 ? "ficha afetada" : "fichas afetadas"}</strong><p>As fichas mantêm seus dados salvos. As referências abaixo podem ficar indisponíveis com esta versão.</p><ul>${rows}</ul></div>`;
}
