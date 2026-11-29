import type { Character, Defense } from "../../domain/types";
import { isCoreResource, renderCoreResources } from "./renderCoreResources";
import type { Page } from "../../app/types";
import { getAttributeReference } from "./attributeDetails";
import { isCustomResource } from "../../domain/customResources";

type NavigationItem = { page: Page; label: string; icon?: string };

export type PlayerShellState = { page: Page };

export type PlayerShellDependencies = {
  state: PlayerShellState;
  appVersion: string;
  topNavigation: readonly NavigationItem[];
  editorNavigation: readonly NavigationItem[];
  escapeHtml: (value: string) => string;
  attributeTitle: (label: string) => string;
  progressPercent: (value: number, max: number) => number;
  getSpellcastAttributeId: (character: Character) => string | undefined;
  getCommunityName: (character: Character) => string;
};

export function renderSidebar(character: Character, dependencies: PlayerShellDependencies, combat?: { defense: Defense; armorPending: boolean }): string {
  const { appVersion, escapeHtml, attributeTitle, getSpellcastAttributeId } = dependencies;
  const defense = combat?.defense ?? character.defense;
  const spellcastAttributeId = getSpellcastAttributeId(character);
  const portrait = character.identity.portraitImage ? `<img src="${escapeHtml(character.identity.portraitImage)}" alt="Retrato de ${escapeHtml(character.identity.name)}" />` : "";
  const portraitAction = portrait ? ' data-action="open-character-portrait-preview" title="Ampliar foto"' : "";
  return `<aside class="sidebar"><div class="portrait"><button class="portrait-art ${portrait ? "has-image is-expandable" : ""}" type="button"${portraitAction} aria-label="${portrait ? `Ampliar retrato de ${escapeHtml(character.identity.name)}` : "Retrato indisponivel"}" ${portrait ? "" : "disabled"}>${portrait}${character.identity.community ? `<span class="portrait-community">${escapeHtml(character.identity.community)}</span>` : ""}</button><button class="portrait-change" type="button" data-action="open-character-portrait">Alterar foto</button></div><section class="sidebar-section"><div class="sidebar-section-title">Atributos</div><div class="sidebar-attribute-grid">${character.attributes.map((attribute) => { const isSpellcast = attribute.id === spellcastAttributeId; const reference = getAttributeReference(attribute.id); const label = reference?.label ?? attributeTitle(attribute.label); const value = attribute.value > 0 ? `+${attribute.value}` : String(attribute.value); return `<button class="attribute-badge is-interactive ${attribute.upgraded ? "is-upgraded" : ""} ${isSpellcast ? "is-spellcast" : ""}" type="button" data-action="open-attribute-detail" data-attribute-id="${attribute.id}" aria-label="${escapeHtml(label)}, valor ${escapeHtml(value)}. Ver explicação"><span title="${escapeHtml(label)}">${escapeHtml(label)}</span>${isSpellcast ? '<i class="attribute-spellcast-icon" role="img" aria-label="Atributo de Conjuração" title="Atributo de Conjuração">🪄</i>' : ""}<strong>${escapeHtml(value)}</strong></button>`; }).join("")}</div></section><section class="sidebar-section sidebar-combat-section"><div class="sidebar-section-title">Combate</div><div class="combat-primary-grid"><div class="combat-primary-stat combat-primary-evasion"><strong>${defense.evasion}</strong><span>Evasão</span></div><div class="combat-primary-stat combat-primary-armor"><strong>${defense.armor}</strong><span>Armadura</span></div><div class="combat-primary-stat combat-primary-proficiency" title="Proficiência"><strong>${character.proficiency}</strong><span>Proficiência</span></div></div><div class="damage-threshold-band" aria-label="Limiares de dano: menor ${defense.minor}, maior ${defense.major}, severo acima do limiar maior"><b class="damage-threshold-label">Menor</b><i aria-hidden="true">›</i><strong class="damage-threshold-value damage-threshold-minor">${defense.minor}</strong><b class="damage-threshold-label">Maior</b><i aria-hidden="true">›</i><strong class="damage-threshold-value damage-threshold-major">${defense.major}</strong><b class="damage-threshold-label damage-threshold-severe">Severo</b></div></section>${renderCoreResources(character, combat?.armorPending)}<footer class="sidebar-footer" title="A PWA instala o app e guarda a interface para uso offline."><div class="sidebar-footer-actions"><button class="sidebar-character-button" type="button" data-action="open-character-select" title="Trocar personagem">Personagens</button><span class="sidebar-offline-status"><i aria-hidden="true"></i>Pronto offline</span><span>v${appVersion}</span></div></footer></aside>`;
}

export function renderTopbar(character: Character, dependencies: PlayerShellDependencies): string {
  const { state, topNavigation, editorNavigation, escapeHtml, getCommunityName } = dependencies;
  const identity = character.identity;
  const identityLinks = [
    { kind: "character", label: "Personagem", value: identity.name },
    { kind: "class", label: "Classe", value: identity.className },
    { kind: "ancestry", label: "Ancestralidade", value: identity.ancestry },
    { kind: "community", label: "Comunidade", value: getCommunityName(character) }
  ];
  return `<header class="topbar"><div class="topbar-identity" aria-label="Identidade do personagem">${identityLinks.map((item, index) => { const opensSheet = item.kind === "character"; return `${index ? '<span class="topbar-identity-separator" aria-hidden="true">✦</span>' : ""}<button class="topbar-identity-link ${opensSheet ? "is-character" : ""} ${opensSheet && state.page === "overview" ? "is-active" : ""}" type="button" data-action="${opensSheet ? "open-character-sheet" : "open-character-identity"}"${opensSheet ? "" : ` data-identity-section="${item.kind}"`} aria-label="${opensSheet ? "Abrir ficha" : `Ver detalhes: ${escapeHtml(item.label)}`}" title="${opensSheet ? "Abrir ficha" : `Ver detalhes: ${escapeHtml(item.label)}`}\"><strong>${escapeHtml(item.value)}</strong>${opensSheet ? `<small class="topbar-character-level">Nível ${identity.level}</small>` : ""}</button>`; }).join("")}</div><div class="topbar-navigation-row"><nav class="top-nav" aria-label="Menu do personagem">${topNavigation.map((item) => `<button class="sf-tab top-link ${state.page === item.page ? "is-active" : ""}" data-page="${item.page}">${item.label}</button>`).join("")}</nav><nav class="topbar-utilities" aria-label="Menu global">${editorNavigation.map((item) => `<button class="sf-action sf-action--icon sf-action--secondary topbar-utility ${state.page === item.page ? "is-active" : ""}" data-page="${item.page}" aria-label="${item.label}" title="${item.label}"><span aria-hidden="true">${item.icon ?? ""}</span></button>`).join("")}</nav><div class="topbar-brand" aria-label="SoulForge"><div class="brand-mark"><img src="assets/brand/soulforge-symbol.png" alt="" /></div><strong>SOULFORGE</strong></div></div></header>`;
}

export function renderEditorHeader(dependencies: PlayerShellDependencies): string {
  const { state, editorNavigation } = dependencies;
  return `<header class="editor-header"><div class="editor-brand"><div class="brand-mark"><img src="assets/brand/soulforge-symbol.png" alt="" /></div><div><strong>SOULFORGE</strong><span>Modo Editor</span></div></div><nav class="editor-nav" aria-label="Areas globais">${editorNavigation.map((item) => `<button class="sf-tab editor-nav-button ${state.page === item.page ? "is-active" : ""}" type="button" data-page="${item.page}"><span aria-hidden="true">${item.icon ?? ""}</span>${item.label}</button>`).join("")}</nav><div class="editor-context"><button class="sf-action sf-action--secondary secondary-action" type="button" data-action="back-player-mode">Voltar a ficha</button></div></header>`;
}

export function renderResources(character: Character, dependencies: PlayerShellDependencies): string {
  const { escapeHtml } = dependencies;
  return `<section class="band resources-band" aria-labelledby="resources-title"><div class="section-heading"><h2 id="resources-title">Recursos especiais</h2><button class="sf-action sf-action--secondary sf-action--compact resource-add-button" type="button" data-action="add-resource"><span>+</span>Adicionar recurso</button></div><div class="resource-grid">${character.resources.filter((resource) => !isCoreResource(resource.id)).map((resource) => { const custom = isCustomResource(resource); return `<article class="resource-card tone-${resource.tone}"><div class="resource-card-header"><span>${escapeHtml(resource.id === "armor-slots" ? "Armadura" : resource.label)}</span><div class="resource-card-header-actions"><strong>${resource.value} / ${resource.max}</strong>${custom ? `<details class="resource-card-menu"><summary aria-label="Ações de ${escapeHtml(resource.label)}" title="Ações do recurso">•••</summary><div><button type="button" data-action="request-remove-custom-resource" data-resource-id="${escapeHtml(resource.id)}" aria-label="Remover ${escapeHtml(resource.label)}">Remover recurso</button></div></details>` : ""}</div></div><div class="resource-card-footer">${renderResourceIndicator(resource, dependencies)}<div class="resource-card-controls"><button class="sf-stepper-button" type="button" data-resource-adjust="-1" data-resource-id="${resource.id}" aria-label="Reduzir ${escapeHtml(resource.label)}" title="Reduzir" ${resource.value <= 0 ? "disabled" : ""}>−</button><button class="sf-stepper-button" type="button" data-resource-adjust="1" data-resource-id="${resource.id}" aria-label="Aumentar ${escapeHtml(resource.label)}" title="Aumentar" ${resource.value >= resource.max ? "disabled" : ""}>+</button></div></div></article>`; }).join("")}</div></section>`;
}

export function renderResourceIndicator(resource: Character["resources"][number], dependencies: PlayerShellDependencies): string {
  if (resource.max > 10) return `<div class="resource-meter" aria-hidden="true"><i style="width: ${dependencies.progressPercent(resource.value, resource.max)}%"></i></div>`;
  if (resource.id === "armor-slots") return `<div class="shield-pips" aria-hidden="true">${Array.from({ length: resource.max }, (_, index) => `<i class="${index < resource.value ? "filled" : ""}"></i>`).join("")}</div>`;
  return `<div class="pips" aria-hidden="true">${Array.from({ length: resource.max }, (_, index) => `<i class="${index < resource.value ? "filled" : ""}"></i>`).join("")}</div>`;
}
