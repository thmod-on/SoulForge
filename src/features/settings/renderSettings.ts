import type { Definition, PackManifest } from "../../domain/types";
import type { SettingsViewState } from "../../app/types";
import type { SyncViewModel } from "../../sync/syncCoordinator";
import { renderPackReview, renderPackSettings, renderReviewCount } from "./packSettings";

const tabs = [
  { id: "packs", label: "Packs" },
  { id: "cloud", label: "Nuvem" },
  { id: "backup", label: "Backup e compartilhamento" }
] as const;

export type SettingsTab = typeof tabs[number]["id"];

type RenderSettingsOptions = {
  appVersion: string;
  state: SettingsViewState;
  escapeHtml: (value: string) => string;
  getPackDisplayName: (packId: string) => string;
  getPackDisplayDescription: (pack: PackManifest) => string;
  sync: SyncViewModel;
  tab?: SettingsTab;
};

export function renderSettings(options: RenderSettingsOptions): string {
  const { appVersion, escapeHtml, sync, tab = "packs" } = options;
  const reviewCount = renderReviewCount(options);
  const navigation = tabs.map(({ id, label }) => `<button class="settings-tab" type="button" role="tab" id="settings-tab-${id}" data-settings-tab="${id}"
    aria-controls="settings-panel-${id}" aria-selected="${tab === id}" tabindex="${tab === id ? 0 : -1}">${label}${id === "packs" ? ` <span class="settings-review-count" data-pack-region="review-count" ${reviewCount ? "" : "hidden"}>${reviewCount}</span>` : ""}</button>`).join("");
  const review = renderPackReview(options);
  return `<main class="content settings-content" data-settings>
    <header class="settings-page-heading">
      <h1>Configurações</h1>
      <dl class="settings-app-status" aria-label="Estado do SoulForge">${renderReadableSetting("Versão", `v${appVersion}`, escapeHtml)}${renderReadableSetting("Offline/PWA", "Pronta para uso offline", escapeHtml)}</dl>
    </header>
    <div class="settings-layout">
      <div class="settings-tabs" role="tablist" aria-label="Configurações">${navigation}</div>
      ${renderPanel("packs", tab, renderPackSettings(options))}
      ${renderPanel("cloud", tab, `<header class="settings-section-heading"><h2>Nuvem</h2></header>${renderCloudSettings(sync, escapeHtml)}`)}
      ${renderPanel("backup", tab, renderBackupSettings())}
    </div>
    <dialog class="pack-review-dialog" data-pack-review data-review-id="${review ? escapeHtml(options.state.privateLibrary.pendingUpdate!.entry.id) : ""}" aria-labelledby="pack-review-title">${review}</dialog>
  </main>`;
}

function renderPanel(id: SettingsTab, selected: SettingsTab, content: string): string {
  return `<section class="settings-section" role="tabpanel" id="settings-panel-${id}" aria-labelledby="settings-tab-${id}" tabindex="0" ${selected === id ? "" : "hidden"}>${content}</section>`;
}

function renderBackupSettings(): string {
  return `<div class="settings-data-grid">
    <section class="settings-data-group">
      <div><h2>Backup completo</h2><p>Guarda fichas, Packs importados, criações e complementos locais em um único arquivo.</p></div>
      <div class="settings-actions">
        <button class="sf-action sf-action--primary" type="button" data-action="create-full-backup">Criar backup completo</button>
        <button class="sf-action sf-action--secondary" type="button" data-action="open-backup-restore">Restaurar backup</button>
      </div>
    </section>
    <section class="settings-data-group">
      <div><h2>Conteúdo criado</h2><p>Compartilhe criações e complementos do Compendium sem incluir fichas ou Packs de terceiros.</p></div>
      <div class="settings-actions">
        <button class="sf-action sf-action--primary" type="button" data-action="open-content-import">Importar conteúdo</button>
        <button class="sf-action sf-action--secondary" type="button" data-action="export-local-content">Exportar conteúdo</button>
      </div>
    </section>
  </div>`;
}

function renderCloudSettings(sync: SyncViewModel, escapeHtml: (value: string) => string): string {
  const statusLabels = { "local-only": "Somente neste dispositivo", pending: "Pendente", syncing: "Sincronizando", synced: "Sincronizado", offline: "Offline", error: "Erro", conflict: "Conflito", "session-expired": "Sessão expirada" } as const;
  if (!sync.syncEnabled) return '<div class="cloud-settings"><p class="settings-panel-copy">A sincronização está desativada neste ambiente. Seus dados continuam armazenados somente neste dispositivo.</p></div>';
  if (!sync.session.authenticated) return `<div class="cloud-settings"><div class="cloud-status cloud-status--${sync.status}"><i aria-hidden="true"></i><div><strong>${statusLabels[sync.status]}</strong><span>${escapeHtml(sync.message ?? "Entre apenas se quiser backup e sincronização entre dispositivos.")}</span></div></div>${sync.googleClientId ? '<div class="cloud-google-button" data-google-signin></div>' : '<p class="form-error">Configure GOOGLE_CLIENT_ID no Worker para habilitar o login.</p>'}</div>`;
  const user = sync.session.user!;
  const conflicts = sync.conflicts.length ? `<section class="cloud-conflicts"><h3>Conflitos pendentes</h3>${sync.conflicts.map((conflict) => `<article><div><strong>${escapeHtml(conflict.local.type === "character" ? "Personagem" : conflict.local.type === "definition" ? "Criação do Compendium" : "Complemento")}</strong><span>${escapeHtml(conflict.local.id)}</span></div><div class="settings-actions"><button class="sf-action sf-action--primary" type="button" data-sync-conflict="${escapeHtml(conflict.key)}" data-sync-choice="local">Manter este dispositivo</button><button class="sf-action sf-action--secondary" type="button" data-sync-conflict="${escapeHtml(conflict.key)}" data-sync-choice="remote">Usar nuvem</button>${conflict.local.type === "character" ? `<button class="sf-action sf-action--secondary" type="button" data-sync-conflict="${escapeHtml(conflict.key)}" data-sync-choice="copy">Salvar ambos</button>` : ""}</div></article>`).join("")}</section>` : "";
  const access = sync.session.isAccessAdmin ? renderPrivateAccess(sync, escapeHtml) : "";
  return `<div class="cloud-settings"><div class="cloud-account">${user.picture ? `<img src="${escapeHtml(user.picture)}" alt="" referrerpolicy="no-referrer" />` : ""}<div><strong>${escapeHtml(user.name)}</strong><span>${escapeHtml(user.email)}</span></div></div><div class="cloud-status cloud-status--${sync.status}"><i aria-hidden="true"></i><div><strong>${statusLabels[sync.status]}</strong><span>${escapeHtml(sync.message ?? "Fichas e criações locais são salvas primeiro neste dispositivo.")}</span></div></div><div class="settings-actions"><button class="sf-action sf-action--primary" type="button" data-action="sync-now" ${sync.status === "syncing" ? "disabled" : ""}>Sincronizar agora</button><button class="sf-action sf-action--secondary" type="button" data-action="cloud-sign-out">Desconectar deste dispositivo</button></div><p class="cloud-disconnect-hint">Desconectar não apaga personagens, alterações locais nem dados já enviados à nuvem.</p>${conflicts}${access}<div class="cloud-danger-zone"><div><strong>Excluir dados da nuvem</strong><span>Esta é a única ação desta seção que remove permanentemente conteúdo remoto.</span></div><button class="sf-action sf-action--danger" type="button" data-action="delete-cloud-account">Excluir dados da nuvem</button></div></div>`;
}

function renderPrivateAccess(sync: SyncViewModel, escapeHtml: (value: string) => string): string {
  const grants = sync.accessGrants ?? [];
  const list = grants.length
    ? `<ul class="private-access-list">${grants.map((grant) => `<li><span>${escapeHtml(grant.email)}</span><button class="sf-action sf-action--secondary sf-action--compact" type="button" data-action="revoke-private-access" data-email="${escapeHtml(grant.email)}">Revogar</button></li>`).join("")}</ul>`
    : '<p class="settings-panel-copy">Nenhuma conta autorizada encontrada.</p>';
  return `<details class="settings-disclosure" data-cloud-access><summary>Acesso privado</summary><section class="private-access"><header><p>Autorize contas para usar sincronização e a biblioteca privada.</p><button class="sf-action sf-action--secondary sf-action--compact" type="button" data-action="refresh-private-access" ${sync.accessLoading ? "disabled" : ""}>Atualizar</button></header><div class="private-access-grant"><label class="form-field"><span>E-mail da pessoa</span><input type="email" inputmode="email" autocomplete="email" data-private-access-email placeholder="pessoa@example.com" ${sync.accessLoading ? "disabled" : ""}></label><button class="sf-action sf-action--primary" type="button" data-action="grant-private-access" ${sync.accessLoading ? "disabled" : ""}>Autorizar acesso</button></div><p class="private-access-hint">Enquanto o login Google estiver em teste, inclua esta conta também nos usuários de teste do Google.</p>${sync.accessError ? `<p class="form-error" role="alert">${escapeHtml(sync.accessError)}</p>` : ""}${sync.accessLoading && !sync.accessGrants ? '<p class="settings-panel-copy">Carregando contas autorizadas…</p>' : list}</section>`;
}

export function getPackDefinitionSummary(definitions: Definition[]): string {
  const counts = new Map<string, number>();
  definitions.forEach((definition) => counts.set(definition.type, (counts.get(definition.type) ?? 0) + 1));
  const labels: Record<string, string> = { ancestry: "ancestralidades", feature: "caracteristicas", card: "cartas", item: "itens", class: "classes", subclass: "subclasses", domain: "dominios", community: "comunidades", transformation: "transformações", condition: "condições" };
  return [...counts.entries()].map(([type, count]) => `${count} ${labels[type] ?? type}`).join(" · ");
}

function renderReadableSetting(label: string, value: string, escapeHtml: (value: string) => string): string {
  return `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`;
}
