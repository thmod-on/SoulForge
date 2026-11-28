import type { Definition, PackManifest } from "../../domain/types";
import type { SettingsViewState } from "../../app/types";
import { hasPackUsageImpact, type PackUsageImpact } from "../packs/packUsage";
import type { SyncViewModel } from "../../sync/syncCoordinator";
import { canAdoptLibraryPack } from "../packs/privateLibrary";
import { comparePackVersions } from "../packs/packVersion";

type RenderSettingsOptions = {
  appVersion: string;
  state: SettingsViewState;
  escapeHtml: (value: string) => string;
  getPackDisplayName: (packId: string) => string;
  getPackDisplayDescription: (pack: PackManifest) => string;
  sync: SyncViewModel;
};

export function renderSettings(options: RenderSettingsOptions): string {
  const { appVersion, state, escapeHtml, getPackDisplayName, getPackDisplayDescription, sync } = options;
  const cloud = renderCloudSettings(sync, escapeHtml);
  const packCount = state.installedPacks.length;
  const packLabel = `${packCount} ${packCount === 1 ? "Pack instalado" : "Packs instalados"}`;
  const packs = state.installedPacks.length
    ? state.installedPacks.map((pack) => `<article class="installed-pack"><div><strong>${escapeHtml(getPackDisplayName(pack.id))}</strong><span>v${escapeHtml(pack.version)} · ${escapeHtml(getPackDisplayDescription(pack))} · ${pack.installationSource === "library" ? "Biblioteca privada" : "Arquivo local"}</span></div><button class="sf-action sf-action--icon sf-action--danger icon-action danger-icon-action" type="button" data-action="remove-installed-pack" data-pack-id="${escapeHtml(pack.id)}" aria-label="Remover ${escapeHtml(getPackDisplayName(pack.id))}">×</button></article>`).join("")
    : '<p class="settings-panel-copy">Nenhum Pack local instalado neste dispositivo.</p>';
  const library = renderPrivateLibrary(state, sync, escapeHtml);

  return `<main class="content settings-content"><header class="settings-page-heading"><div><h1>Configurações</h1><p>Sincronização, Packs e cópias dos dados deste dispositivo.</p></div><dl class="settings-app-status" aria-label="Estado do SoulForge">${renderReadableSetting("Versão", `v${appVersion}`, escapeHtml)}${renderReadableSetting("Offline/PWA", "Pronta para uso offline", escapeHtml)}</dl></header><div class="settings-layout"><section class="settings-section"><header class="settings-section-heading"><div><h2>Nuvem</h2><p>Conta opcional, sincronização e resolução de conflitos.</p></div></header>${cloud}</section><section class="settings-section"><header class="settings-section-heading"><div><h2>Conteúdo e Packs</h2><p>Instale conjuntos privados para ampliar o Compendium neste dispositivo.</p></div><strong class="settings-section-count">${packLabel}</strong></header>${library}<div class="settings-pack-toolbar"><span>Os Packs instalados não acompanham a exportação individual de uma ficha.</span><button class="sf-action sf-action--secondary" type="button" data-action="open-pack-import">Importar Pack local</button></div><div class="settings-pack-list-shell"><div class="installed-pack-list sf-scroll-region" aria-label="Packs instalados">${packs}</div><span class="settings-pack-scroll-cue" aria-hidden="true"><span class="settings-pack-scroll-cue-down">↓ Role para ver mais</span><span class="settings-pack-scroll-cue-up">↑ Voltar ao topo</span></span></div><div class="settings-danger-zone"><p>Remova todos os Packs deste dispositivo. A biblioteca não será baixada novamente até uma reinstalação explícita.</p><button class="sf-action sf-action--danger" type="button" data-action="open-remove-all-installed-packs" ${packCount ? "" : "disabled"}>Remover todos os Packs</button></div></section><section class="settings-section"><header class="settings-section-heading"><div><h2>Backup e compartilhamento</h2><p>Proteja todo o dispositivo ou leve somente as criações do Compendium.</p></div></header><div class="settings-data-grid"><section class="settings-data-group"><div><h3>Backup completo</h3><p>Guarda fichas, Packs importados, criações e complementos locais em um único arquivo.</p></div><div class="settings-actions"><button class="sf-action sf-action--primary" type="button" data-action="create-full-backup">Criar backup completo</button><button class="sf-action sf-action--secondary" type="button" data-action="open-backup-restore">Restaurar backup</button></div></section><section class="settings-data-group"><div><h3>Conteúdo criado</h3><p>Compartilhe apenas criações e complementos do Compendium, sem fichas nem Packs de terceiros.</p></div><div class="settings-actions"><button class="sf-action sf-action--primary" type="button" data-action="open-content-import">Importar conteúdo</button><button class="sf-action sf-action--secondary" type="button" data-action="export-local-content">Exportar conteúdo</button></div></section></div></section></div></main>`;
}

function renderPrivateLibrary(state: SettingsViewState, sync: SyncViewModel, escapeHtml: (value: string) => string): string {
  const library = state.privateLibrary;
  const authenticated = sync.session.authenticated;
  const installed = new Map(state.installedPacks.map((pack) => [pack.id, pack]));
  const available = authenticated ? library.catalog?.packs ?? [] : [];
  const missing = available.filter((entry) => !installed.has(entry.id));
  const status = library.status === "sign-in" || sync.status === "session-expired" ? "Entre novamente para acessar a Biblioteca." :
    library.status === "offline" || sync.status === "offline" ? "Sem conexão. Os Packs instalados continuam disponíveis." :
    !authenticated ? "Entre com uma conta autorizada para acessar a Biblioteca." :
    library.loading ? "Verificando a Biblioteca…" :
    library.error ?? (library.deferred ? "Atualização aguardando o fim da edição." : library.catalog ? "Consulta concluída." : "Biblioteca ainda não consultada.");
  const disabled = library.loading || library.status === "sign-in" ? "disabled" : "";
  const buttons = authenticated ? `<div class="private-library-actions"><button class="sf-action sf-action--secondary" type="button" data-library-action="refresh" ${disabled}>Verificar agora</button>${missing.length && !state.installedPacks.length ? `<button class="sf-action sf-action--primary" type="button" data-library-action="install" ${disabled}>Instalar biblioteca</button>` : ""}</div>` : "";
  const rows = available.map((entry) => {
    const local = installed.get(entry.id);
    const order = local ? comparePackVersions(entry.version, local.version) : undefined;
    const review = library.reviewIds?.includes(entry.id);
    const managed = local?.installationSource === "library";
    const label = !local ? "Disponível para instalar" : !managed ? "Pack local" :
      order === 0 && local.libraryChecksum === entry.checksum ? "Atualizado" :
      order === -1 ? "Instalada é mais recente" :
      order === 1 && !review ? "Atualização disponível" : "Revisão necessária";
    const action = !local ? "Instalar" : canAdoptLibraryPack(entry, local) ? "Usar versão da Biblioteca" : managed && order === 1 && review ? "Revisar atualização" : "";
    return `<article class="private-library-update"><div><strong>${escapeHtml(entry.name)}</strong><span>${label} · ${local ? `Instalada v${escapeHtml(local.version)} · ` : ""}Disponível v${escapeHtml(entry.version)}</span>${order === 1 ? `<small>${escapeHtml(entry.changes)}</small>` : ""}</div>${action ? `<button class="sf-action sf-action--secondary" type="button" data-library-action="${local ? "review" : "install"}" data-pack-id="${escapeHtml(entry.id)}" ${disabled}>${action}</button>` : ""}</article>`;
  }).join("");
  const pending = authenticated ? library.pendingUpdate : undefined;
  const pendingUpdate = pending ? `<section class="pack-update-impact"><h3>${pending.previous?.installationSource === "library" ? "Confirmar atualização" : "Usar versão da Biblioteca"}</h3><p><strong>${escapeHtml(pending.entry.name)}</strong> · instalada v${escapeHtml(pending.previous?.version ?? "")} · disponível v${escapeHtml(pending.entry.version)}.</p>${renderUpdateImpact(pending.impact, escapeHtml)}<div class="settings-actions"><button class="sf-action sf-action--secondary" type="button" data-library-action="cancel" ${disabled}>Cancelar</button><button class="sf-action ${hasPackUsageImpact(pending.impact) ? "sf-action--danger danger-action" : "sf-action--primary primary-action"}" type="button" data-library-action="confirm" ${disabled}>${hasPackUsageImpact(pending.impact) ? "Atualizar mesmo assim" : "Confirmar"}</button></div></section>` : "";
  const updated = authenticated && library.recentUpdates?.length ? `<p>Atualizados neste dispositivo: ${library.recentUpdates.map(({ name, version }) => escapeHtml(`${name} v${version}`)).join(", ")}.</p>` : "";
  const lastChecked = library.lastCheckedAt ? `<p>Última verificação bem-sucedida: ${escapeHtml(new Date(library.lastCheckedAt).toLocaleString("pt-BR"))}</p>` : "";
  return `<section class="private-library"><div><h3>Biblioteca privada</h3><div role="status"><p>${escapeHtml(status)}</p>${updated}</div>${lastChecked}</div>${buttons}${pendingUpdate}${rows ? `<div class="private-library-updates">${rows}</div>` : ""}</section>`;
}

function renderUpdateImpact(impact: PackUsageImpact, escapeHtml: (value: string) => string): string {
  if (!hasPackUsageImpact(impact)) return `<p class="settings-panel-copy">${impact.changedDefinitionIds.length ? `${impact.changedDefinitionIds.length} Definition${impact.changedDefinitionIds.length === 1 ? " será alterada." : "s serão alteradas."} ` : ""}As referências das fichas serão preservadas.</p>`;
  const characters = new Map(impact.references.map(({ characterId, characterName }) => [characterId, characterName]));
  const rows = [...characters].map(([id, name]) => {
    const definitions = new Set(impact.references.filter(({ characterId }) => characterId === id).map(({ definitionName }) => definitionName));
    return `<li><strong>${escapeHtml(name)}</strong> · ${escapeHtml([...definitions].join(", "))}</li>`;
  }).join("");
  return `<div class="pack-usage-impact"><strong>${characters.size} ${characters.size === 1 ? "ficha afetada" : "fichas afetadas"}</strong><p>As fichas mantêm seus dados salvos. As referências abaixo podem ficar indisponíveis com esta versão.</p><ul>${rows}</ul></div>`;
}

function renderCloudSettings(sync: SyncViewModel, escapeHtml: (value: string) => string): string {
  const statusLabels = { "local-only": "Somente neste dispositivo", pending: "Pendente", syncing: "Sincronizando", synced: "Sincronizado", offline: "Offline", error: "Erro", conflict: "Conflito", "session-expired": "Sessão expirada" } as const;
  if (!sync.syncEnabled) return '<div class="cloud-settings"><p class="settings-panel-copy">A sincronização está desativada neste ambiente. Seus dados continuam armazenados somente neste dispositivo.</p></div>';
  if (!sync.session.authenticated) return `<div class="cloud-settings"><div class="cloud-status cloud-status--${sync.status}"><i aria-hidden="true"></i><div><strong>${statusLabels[sync.status]}</strong><span>${escapeHtml(sync.message ?? "Entre apenas se quiser backup e sincronização entre dispositivos.")}</span></div></div>${sync.googleClientId ? '<div class="cloud-google-button" data-google-signin></div>' : '<p class="form-error">Configure GOOGLE_CLIENT_ID no Worker para habilitar o login.</p>'}</div>`;
  const user = sync.session.user!;
  const conflicts = sync.conflicts.length ? `<section class="cloud-conflicts"><h3>Conflitos pendentes</h3>${sync.conflicts.map((conflict) => `<article><div><strong>${escapeHtml(conflict.local.type === "character" ? "Personagem" : conflict.local.type === "definition" ? "Criação do Compendium" : "Complemento")}</strong><span>${escapeHtml(conflict.local.id)}</span></div><div class="settings-actions"><button class="sf-action sf-action--primary" type="button" data-sync-conflict="${escapeHtml(conflict.key)}" data-sync-choice="local">Manter este dispositivo</button><button class="sf-action sf-action--secondary" type="button" data-sync-conflict="${escapeHtml(conflict.key)}" data-sync-choice="remote">Usar nuvem</button>${conflict.local.type === "character" ? `<button class="sf-action sf-action--secondary" type="button" data-sync-conflict="${escapeHtml(conflict.key)}" data-sync-choice="copy">Salvar ambos</button>` : ""}</div></article>`).join("")}</section>` : "";
  const access = sync.session.isAccessAdmin ? renderPrivateAccess(sync, escapeHtml) : "";
  return `<div class="cloud-settings"><div class="cloud-account">${user.picture ? `<img src="${escapeHtml(user.picture)}" alt="" referrerpolicy="no-referrer" />` : ""}<div><strong>${escapeHtml(user.name)}</strong><span>${escapeHtml(user.email)}</span></div></div><div class="cloud-status cloud-status--${sync.status}"><i aria-hidden="true"></i><div><strong>${statusLabels[sync.status]}</strong><span>${escapeHtml(sync.message ?? "Fichas e criações locais são salvas primeiro neste dispositivo.")}</span></div></div><div class="settings-actions"><button class="sf-action sf-action--primary" type="button" data-action="sync-now" ${sync.status === "syncing" ? "disabled" : ""}>Sincronizar agora</button><button class="sf-action sf-action--secondary" type="button" data-action="cloud-sign-out">Desconectar deste dispositivo</button></div><p class="cloud-disconnect-hint">Desconectar não apaga personagens, alterações locais nem dados já enviados à nuvem.</p><div class="cloud-danger-zone"><div><strong>Excluir dados da nuvem</strong><span>Esta é a única ação desta seção que remove permanentemente conteúdo remoto.</span></div><button class="sf-action sf-action--danger" type="button" data-action="delete-cloud-account">Excluir dados da nuvem</button></div>${access}${conflicts}</div>`;
}

function renderPrivateAccess(sync: SyncViewModel, escapeHtml: (value: string) => string): string {
  const grants = sync.accessGrants ?? [];
  const list = grants.length
    ? `<ul class="private-access-list">${grants.map((grant) => `<li><span>${escapeHtml(grant.email)}</span><button class="sf-action sf-action--secondary sf-action--compact" type="button" data-action="revoke-private-access" data-email="${escapeHtml(grant.email)}">Revogar</button></li>`).join("")}</ul>`
    : '<p class="settings-panel-copy">Nenhuma conta autorizada encontrada.</p>';
  return `<section class="private-access"><header><div><h3>Acesso privado</h3><p>Autorize contas para usar sincronização e a biblioteca privada.</p></div><button class="sf-action sf-action--secondary sf-action--compact" type="button" data-action="refresh-private-access" ${sync.accessLoading ? "disabled" : ""}>Atualizar</button></header><div class="private-access-grant"><label class="form-field"><span>E-mail da pessoa</span><input type="email" inputmode="email" autocomplete="email" data-private-access-email placeholder="pessoa@example.com" ${sync.accessLoading ? "disabled" : ""}></label><button class="sf-action sf-action--primary" type="button" data-action="grant-private-access" ${sync.accessLoading ? "disabled" : ""}>Autorizar acesso</button></div><p class="private-access-hint">Enquanto o login Google estiver em teste, inclua esta conta também nos usuários de teste do Google.</p>${sync.accessError ? `<p class="form-error" role="alert">${escapeHtml(sync.accessError)}</p>` : ""}${sync.accessLoading && !sync.accessGrants ? '<p class="settings-panel-copy">Carregando contas autorizadas…</p>' : list}</section>`;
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
