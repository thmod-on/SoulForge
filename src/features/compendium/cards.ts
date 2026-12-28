import type { Catalog } from "../../domain/catalog";
import type { CardDefinition, Character, GameMarkerDefinition } from "../../domain/types";
import { readLocalImage } from "../../app/media";
import { readGameMarker, renderGameMarkerFields } from "./gameMarkerForm";
import { cardReactivationLabels, getUnavailableCard } from "../player/cardAvailability";
import { isEvasionSheetModifier } from "../player/sheetModifiers";
import { renderCardEffect } from "../cards/renderCardEffect";
import { renderCardDetailArtwork, renderCardThumbnailImage } from "../cards/renderCardArtwork";

export type CardFeatureState = {
  compendiumCardSearch: string;
  compendiumDomainFilter: string;
  compendiumTierFilter: string;
  cardModalOpen: boolean;
  editingCompendiumCardId?: string;
  deletingCompendiumCardId?: string;
  modalCardId?: string;
  character?: Character;
  characters?: Character[];
};

export type CardFeatureDependencies = {
  state: CardFeatureState;
  catalog: Catalog;
  escapeHtml: (value: string) => string;
  renderEmptyInline: (message: string) => string;
  saveCustomDefinition: (definition: CardDefinition) => Promise<void>;
  saveCardMarkerOverride: (definitionId: string, gameMarkers: GameMarkerDefinition[]) => Promise<void>;
  deleteCustomDefinition: (definitionId: string) => Promise<void>;
  refreshCatalog: () => Promise<void>;
  render: () => void;
  listCharacters?: () => Promise<Character[]>;
};

export function renderCompendiumCardsManager(dependencies: CardFeatureDependencies): string {
  const { state, catalog, escapeHtml, renderEmptyInline } = dependencies;
  const filteredCards = getFilteredCompendiumCards(dependencies);
  const tiers = [...new Set(catalog.cards.map((card) => card.tier))].sort((a, b) => a - b);
  return `<main class="content compendium-content"><div class="screen-title compendium-index-heading"><div><div class="compendium-index-title-row"><h1>Cartas</h1><span class="compendium-index-count">${catalog.cards.length} ${catalog.cards.length === 1 ? "carta" : "cartas"}</span></div><p>Crie e organize cartas locais, sempre vinculadas a um dominio do Compendium.</p></div><div class="compendium-index-heading-actions"><button class="sf-action sf-action--primary primary-action" type="button" data-action="new-compendium-card">Nova carta</button><button class="sf-action sf-action--secondary secondary-action screen-title-action" type="button" data-action="back-compendium-index">Voltar ao indice</button></div></div><section class="compendium-book-index compendium-card-index"><label class="sf-search-field search-box compendium-index-search"><span>BUSCA</span><input type="search" placeholder="Procurar carta..." aria-label="Procurar carta" data-compendium-card-search value="${escapeHtml(state.compendiumCardSearch)}" /></label><div class="compendium-dynamic" data-compendium-dynamic><div class="compendium-index-filters"><div class="compendium-filter-block"><span>Dominio</span><div class="domain-strip compendium-filter-row"><button class="domain-chip sf-filter-option ${state.compendiumDomainFilter === "todos" ? "is-active" : ""}" type="button" data-compendium-domain-filter="todos" style="--domain-color: #c39bff">Todos</button>${catalog.domains.map((domain) => `<button class="domain-chip sf-filter-option ${state.compendiumDomainFilter === domain.id ? "is-active" : ""}" type="button" data-compendium-domain-filter="${domain.id}" style="--domain-color: ${escapeHtml(domain.color)}">${escapeHtml(domain.name)}</button>`).join("")}</div></div><div class="compendium-filter-block"><span>Nível</span><div class="filter-row compendium-filter-row"><button class="chip sf-filter-option ${state.compendiumTierFilter === "todos" ? "is-active" : ""}" type="button" data-compendium-tier-filter="todos">Todos</button>${tiers.map((tier) => `<button class="chip sf-filter-option ${state.compendiumTierFilter === String(tier) ? "is-active" : ""}" type="button" data-compendium-tier-filter="${tier}">Nível ${tier}</button>`).join("")}</div></div></div><div class="compendium-results-heading"><strong>${filteredCards.length}</strong><span>${filteredCards.length === 1 ? "carta encontrada" : "cartas encontradas"}</span></div>${filteredCards.length ? `<div class="compendium-card-results">${filteredCards.map((card) => renderCompendiumCardResult(card, dependencies)).join("")}</div>` : renderEmptyInline("Nenhuma carta encontrada com os filtros atuais.")}</div></section></main>`;
}

export function renderCompendiumCardFormModal(dependencies: CardFeatureDependencies): string {
  const { state, catalog, escapeHtml } = dependencies;
  if (!state.cardModalOpen) return "";
  const card = state.editingCompendiumCardId ? catalog.cards.find((entry) => entry.id === state.editingCompendiumCardId) : undefined;
  if (card && card.packId !== "local") {
    return `<div class="modal-backdrop" data-modal-backdrop><section class="form-modal card-form-modal compendium-form-modal" role="dialog" aria-modal="true" aria-labelledby="card-form-modal-title"><button class="modal-close" data-modal-close aria-label="Fechar marcador">x</button><header class="compendium-form-header"><h2 id="card-form-modal-title">Complementar marcador</h2><p><strong>${escapeHtml(card.name)}</strong> pertence a um pack e permanece inalterada. Este complemento e salvo somente neste dispositivo.</p></header><div class="compendium-form-body">${renderGameMarkerFields("pack-card", card.gameMarkers?.[0], escapeHtml)}</div><footer class="compendium-form-footer"><p class="form-error" data-compendium-card-error hidden></p><div class="modal-actions"><button class="sf-action sf-action--secondary secondary-action" type="button" data-modal-close aria-label="Cancelar" title="Cancelar">Cancelar</button><button class="sf-action sf-action--primary primary-action" type="button" data-action="save-pack-card-marker" aria-label="Salvar marcador" title="Salvar marcador">Salvar</button></div></footer></section></div>`;
  }
  const domains = [...catalog.domains].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  return `<div class="modal-backdrop" data-modal-backdrop><section class="form-modal card-form-modal compendium-form-modal" role="dialog" aria-modal="true" aria-labelledby="card-form-modal-title"><button class="modal-close" data-modal-close aria-label="Fechar carta">x</button><header class="compendium-form-header"><h2 id="card-form-modal-title">${card ? "Editar carta" : "Nova carta"}</h2><p>A carta sera salva localmente e ficara disponivel para os fluxos compativeis deste dispositivo.</p></header><div class="compendium-form-body"><div class="form-grid"><label class="form-field"><span>Nome *</span><input data-compendium-card-name value="${escapeHtml(card?.name ?? "")}" placeholder="Ex.: Passo Sombrio" /></label><label class="form-field"><span>Dominio *</span><select data-compendium-card-domain>${domains.map((domain) => `<option value="${domain.id}" ${domain.id === card?.domainId ? "selected" : ""}>${escapeHtml(domain.name)}</option>`).join("")}</select></label><label class="form-field"><span>Nível *</span><select data-compendium-card-tier>${[1, 2, 3, 4].map((tier) => `<option value="${tier}" ${tier === (card?.tier ?? 1) ? "selected" : ""}>Nível ${tier}</option>`).join("")}</select></label><label class="form-field"><span>Tipo *</span><select data-compendium-card-type>${(["acao", "reacao", "passiva"] as const).map((type) => `<option value="${type}" ${type === (card?.cardType ?? "acao") ? "selected" : ""}>${type}</option>`).join("")}</select></label><label class="form-field"><span>Custo de uso</span><input data-compendium-card-cost value="${escapeHtml(card?.cost ?? "")}" placeholder="Ex.: 1 Esperanca" /></label><label class="form-field"><span>Custo de recall</span><input data-compendium-card-recall-cost type="number" min="0" step="1" value="${card?.recallCost ?? 0}" /><small>Stress para trazer esta carta do Vault fora de um descanso.</small></label></div><label class="form-field"><span>Imagem</span><input data-compendium-card-image type="file" accept="image/png,image/jpeg,image/webp" /><small>${card?.image ? "Uma imagem ja esta associada; envie outra para substitui-la." : "PNG, JPG ou WebP; ate 1,5 MB."}</small></label><label class="form-field"><span>Efeito *</span><textarea data-compendium-card-effect placeholder="Descreva a regra e o efeito completo da carta.">${escapeHtml(card?.effect ?? "")}</textarea></label></div><footer class="compendium-form-footer"><p class="form-error" data-compendium-card-error hidden></p><div class="modal-actions"><button class="sf-action sf-action--secondary secondary-action" type="button" data-modal-close aria-label="Cancelar" title="Cancelar">Cancelar</button><button class="sf-action sf-action--primary primary-action" type="button" data-action="save-compendium-card" aria-label="Gravar carta" title="Gravar carta">Salvar</button></div></footer></section></div>`;
}

export function renderDeleteCompendiumCardModal(dependencies: CardFeatureDependencies): string {
  return `<div data-card-delete-host>${renderCardDeleteDialog(dependencies)}</div>`;
}

function isCardInUse(state: CardFeatureState, cardId: string, saved = state.characters ?? []): boolean {
  const characters = state.character ? [...saved, state.character] : saved;
  return characters.some(({ deck }) => deck.learnedCardIds.includes(cardId) || deck.activeCardIds.includes(cardId));
}

function renderCardDeleteDialog(dependencies: CardFeatureDependencies): string {
  const { state, catalog, escapeHtml } = dependencies;
  const card = state.deletingCompendiumCardId ? catalog.cards.find((entry) => entry.id === state.deletingCompendiumCardId) : undefined;
  if (!card || card.packId !== "local") return "";
  const isInDeck = isCardInUse(state, card.id);
  return `<div class="modal-backdrop" data-modal-backdrop data-card-delete-backdrop><section class="container-modal danger-modal card-delete-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-card-title"><header class="card-delete-heading"><button class="modal-close" type="button" data-action="cancel-delete-compendium-card" aria-label="Cancelar exclusão">×</button>
    <span class="resource-modal-label">Compendium</span><h2 id="delete-card-title">Excluir carta?</h2></header>
    <div class="card-delete-body sf-scroll-region" tabindex="0" role="region" aria-label="Consequências da exclusão"><p>A carta <strong>${escapeHtml(card.name)}</strong> ${isInDeck ? "está vinculada a uma ficha neste dispositivo." : "será removida deste dispositivo."}</p><div class="danger-summary"><strong>!</strong><span>${isInDeck ? "Remova a carta do deck antes de excluí-la." : "Esta ação não pode ser desfeita."}</span></div><p class="form-error" data-card-delete-error role="alert" hidden></p></div>
    <footer class="sf-modal-footer"><div class="sf-modal-actions"><button class="sf-action sf-action--secondary" type="button" data-action="cancel-delete-compendium-card">Cancelar</button>${isInDeck ? "" : '<button class="sf-action sf-action--danger" type="button" data-action="confirm-delete-compendium-card">Excluir carta</button>'}</div></footer>
  </section></div>`;
}

export function renderCardModal(cardId: string | undefined, dependencies: CardFeatureDependencies): string {
  const { catalog, escapeHtml } = dependencies;
  const card = cardId ? catalog.cards.find((entry) => entry.id === cardId) : undefined;
  if (!card) return "";
  const domain = catalog.domains.find((entry) => entry.id === card.domainId);
  const effect = card.effect?.trim();
  const detailHeading = effect ? "Efeito" : "Descrição";
  return `<div class="modal-backdrop" data-modal-backdrop><section class="card-modal" role="dialog" aria-modal="true" aria-labelledby="card-modal-title"><button class="modal-close" data-modal-close aria-label="Fechar carta">x</button><div class="modal-card-art">${renderCardDetailArtwork(card, escapeHtml)}</div><div class="modal-card-body"><div class="modal-card-kicker"><span>${escapeHtml(domain?.name ?? "Sem dominio")}</span><span>Nível ${card.tier}</span></div><h2 id="card-modal-title">${escapeHtml(card.name)}</h2><div class="modal-card-meta"><span>${escapeHtml(card.cardType)}</span><span>${escapeHtml(card.cost ?? "Sem custo")}</span><span>⚡ Recall: ${card.recallCost ?? 0} Stress</span></div><h3>${detailHeading}</h3>${renderCardEffect(card, escapeHtml)}${renderCardAvailabilityControls(card, dependencies)}</div></section></div>`;
}

function renderCardAvailabilityControls(card: CardDefinition, dependencies: CardFeatureDependencies): string {
  const character = dependencies.state.character;
  if (!character?.deck.activeCardIds.includes(card.id)) {
    return character?.deck.learnedCardIds.includes(card.id) && card.sheetModifiers?.some(isEvasionSheetModifier)
      ? '<p class="card-availability-status">Bônus disponível no Loadout.</p>' : "";
  }
  const unavailable = getUnavailableCard(character, card.id);
  if (unavailable) {
    const manualAction = unavailable.reactivation === "manual" ? `<button class="sf-action sf-action--primary" type="button" data-action="reactivate-loadout-card" data-card-id="${dependencies.escapeHtml(card.id)}">Reativar carta</button>` : "";
    return `<aside class="card-availability-status" role="status"><span>Indisponível</span><strong>Reativa ${cardReactivationLabels[unavailable.reactivation]}</strong>${manualAction}</aside>`;
  }
  const choices = ([
    ["rest", "Próximo descanso", "Breve ou longo"],
    ["long-rest", "Próximo descanso longo", "Permanece indisponível no descanso breve"],
    ["session", "Nova sessão", "Reativa ao iniciar a próxima sessão"],
    ["manual", "Reativação manual", "Permanece assim até você reativá-la"]
  ] as const).map(([value, label, description]) => `<button type="button" data-action="deactivate-loadout-card" data-card-id="${dependencies.escapeHtml(card.id)}" data-reactivation="${value}"><strong>${label}</strong><small>${description}</small></button>`).join("");
  return `<details class="card-availability-picker"><summary class="sf-action sf-action--secondary">Desativar carta</summary><div><p>Quando esta carta deve ser reativada?</p><div class="card-availability-options">${choices}</div></div></details>`;
}

export async function saveCompendiumCard(dependencies: CardFeatureDependencies): Promise<void> {
  const { state, catalog, saveCustomDefinition, refreshCatalog, render } = dependencies;
  const value = (selector: string) => document.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(selector)?.value.trim() ?? "";
  const name = value("[data-compendium-card-name]");
  const domainId = value("[data-compendium-card-domain]");
  const tier = Number(value("[data-compendium-card-tier]"));
  const cardType = value("[data-compendium-card-type]") as CardDefinition["cardType"];
  const cost = value("[data-compendium-card-cost]");
  const recallCost = Number(value("[data-compendium-card-recall-cost]"));
  const effect = value("[data-compendium-card-effect]");
  const error = document.querySelector<HTMLElement>("[data-compendium-card-error]");
  const existing = state.editingCompendiumCardId ? catalog.cards.find((entry) => entry.id === state.editingCompendiumCardId) : undefined;
  const gameMarker = readGameMarker("card", existing?.gameMarkers?.[0]?.id);
  const duplicate = catalog.cards.some((card) => card.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR") && card.id !== existing?.id);
  if (!name || !domainId || !Number.isInteger(tier) || tier < 1 || !["acao", "reacao", "passiva"].includes(cardType) || !Number.isInteger(recallCost) || recallCost < 0 || !effect || duplicate) {
    if (error) { error.hidden = false; error.textContent = duplicate ? "Ja existe uma carta com este nome." : "Preencha nome, dominio, nível, tipo, custo de recall e efeito."; }
    return;
  }
  if (existing && existing.packId !== "local") return;
  if (gameMarker instanceof Error) { if (error) { error.hidden = false; error.textContent = gameMarker.message; } return; }
  let image = existing?.image;
  try { image = (await readDefinitionImage("[data-compendium-card-image]")) ?? image; } catch (imageError) { if (error) { error.hidden = false; error.textContent = imageError instanceof Error ? imageError.message : "Nao foi possivel usar a imagem."; } return; }
  await saveCustomDefinition({ id: existing?.id ?? `card.local.${crypto.randomUUID()}`, type: "card", packId: "local", name, summary: effect.length > 140 ? `${effect.slice(0, 137).trimEnd()}...` : effect, domainId, tier, cardType, cost: cost || undefined, recallCost, effect, image, ...(gameMarker ? { gameMarkers: [gameMarker] } : {}) });
  await refreshCatalog();
  state.cardModalOpen = false;
  state.editingCompendiumCardId = undefined;
  state.compendiumDomainFilter = domainId;
  render();
}

export async function savePackCardMarkerOverride(dependencies: CardFeatureDependencies): Promise<void> {
  const { state, catalog, saveCardMarkerOverride, refreshCatalog, render } = dependencies;
  const card = state.editingCompendiumCardId ? catalog.cards.find((entry) => entry.id === state.editingCompendiumCardId) : undefined;
  if (!card || card.packId === "local") return;
  const marker = readGameMarker("pack-card", card.gameMarkers?.[0]?.id);
  const error = document.querySelector<HTMLElement>("[data-compendium-card-error]");
  if (marker instanceof Error) { if (error) { error.hidden = false; error.textContent = marker.message; } return; }
  await saveCardMarkerOverride(card.id, marker ? [marker] : []);
  await refreshCatalog();
  state.cardModalOpen = false;
  state.editingCompendiumCardId = undefined;
  render();
}

export function handleCompendiumCardDelete(target: HTMLElement, root: HTMLElement, getDependencies: () => CardFeatureDependencies, refreshResults: () => void, backdropPointerDown = false): boolean {
  const button = target.closest<HTMLButtonElement>("[data-action]");
  const action = target.matches("[data-card-delete-backdrop]") && backdropPointerDown ? "cancel-delete-compendium-card" : button?.dataset.action;
  if (!["delete-compendium-card", "cancel-delete-compendium-card", "confirm-delete-compendium-card"].includes(action ?? "")) return false;
  const host = root.querySelector<HTMLElement>("[data-card-delete-host]");
  if (!host) return true;
  const deps = getDependencies();
  const state = deps.state;
  const focusSearch = () => root.querySelector<HTMLElement>("[data-compendium-card-search]")?.focus({ preventScroll: true });
  const close = (restoreButton: boolean) => {
    const id = state.deletingCompendiumCardId;
    state.deletingCompendiumCardId = undefined;
    host.replaceChildren();
    if (!root.querySelector("[data-modal-backdrop]")) document.body.classList.remove("has-modal");
    const trigger = restoreButton && id ? root.querySelector<HTMLElement>(`[data-action="delete-compendium-card"][data-card-id="${CSS.escape(id)}"]`) : undefined;
    if (trigger) trigger.focus({ preventScroll: true }); else focusSearch();
  };
  if (action === "delete-compendium-card") {
    const card = deps.catalog.cards.find(({ id, packId }) => id === button?.dataset.cardId && packId === "local");
    if (!card) return true;
    state.deletingCompendiumCardId = card.id;
    host.innerHTML = renderCardDeleteDialog(deps);
    document.body.classList.add("has-modal");
    host.querySelector<HTMLElement>(".sf-modal-actions button")?.focus({ preventScroll: true });
    host.onkeydown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        if (!host.querySelector('[data-action="confirm-delete-compendium-card"]:disabled')) close(true);
      }
      if (event.key === "Tab") {
        const controls = [...host.querySelectorAll<HTMLElement>('button:not(:disabled), [tabindex="0"]')];
        if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1)?.focus(); }
        else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0]?.focus(); }
      }
    };
  } else if (action === "cancel-delete-compendium-card") {
    if (!host.querySelector('[data-action="confirm-delete-compendium-card"]:disabled')) close(true);
  } else if (button && !button.disabled) {
    const card = deps.catalog.cards.find(({ id, packId }) => id === state.deletingCompendiumCardId && packId === "local");
    if (!card) return true;
    host.querySelector<HTMLElement>(".sf-modal-actions button")?.focus({ preventScroll: true });
    button.disabled = true;
    const showError = (message: string) => {
      const error = host.querySelector<HTMLElement>("[data-card-delete-error]");
      if (error) { error.hidden = false; error.textContent = message; error.scrollIntoView({ block: "nearest" }); }
    };
    void (async () => {
      try {
        if (isCardInUse(state, card.id, await deps.listCharacters?.())) {
          showError("Esta carta está vinculada a uma ficha. Remova-a do deck antes de excluir.");
          return;
        }
        await deps.deleteCustomDefinition(card.id);
        await deps.refreshCatalog();
        refreshResults();
        const count = root.querySelector<HTMLElement>(".compendium-index-count");
        const total = getDependencies().catalog.cards.length;
        if (count) count.textContent = `${total} ${total === 1 ? "carta" : "cartas"}`;
        close(false);
      } catch {
        showError("Não foi possível concluir a exclusão. Confira a lista de cartas antes de tentar novamente.");
      } finally { button.disabled = false; }
    })();
  }
  return true;
}

function getFilteredCompendiumCards(dependencies: CardFeatureDependencies): CardDefinition[] {
  const { state, catalog } = dependencies;
  const search = state.compendiumCardSearch.trim().toLowerCase();
  return catalog.cards.filter((card) => {
    const domain = catalog.domains.find((entry) => entry.id === card.domainId);
    const searchableText = [card.name, card.summary, card.effect, card.cardType, card.cost ?? "", domain?.name ?? ""].join(" ").toLowerCase();
    return (state.compendiumDomainFilter === "todos" || card.domainId === state.compendiumDomainFilter) && (state.compendiumTierFilter === "todos" || String(card.tier) === state.compendiumTierFilter) && (!search || searchableText.includes(search));
  });
}

function renderCompendiumCardResult(card: CardDefinition, dependencies: CardFeatureDependencies): string {
  const domain = dependencies.catalog.domains.find((entry) => entry.id === card.domainId);
  const isLocal = card.packId === "local";
  const thumbnail = renderCardThumbnailImage(card, dependencies.escapeHtml);
  return `<article class="compendium-card-result"><button class="compendium-card-result-open" type="button" data-card-modal-id="${card.id}" aria-label="Ver detalhes de ${dependencies.escapeHtml(card.name)}"><span class="compendium-card-result-image ${thumbnail ? "has-image" : ""}" aria-hidden="true">${thumbnail}</span><div class="compendium-card-result-copy"><div class="compendium-card-result-kicker"><span style="--domain-color: ${dependencies.escapeHtml(domain?.color ?? "#c39bff")}">${dependencies.escapeHtml(domain?.name ?? "Sem dominio")}</span><span>Nível ${card.tier}</span></div><h2>${dependencies.escapeHtml(card.name)}</h2><p>${dependencies.escapeHtml(card.summary)}</p></div><div class="compendium-card-result-meta"><span>${dependencies.escapeHtml(card.cardType)}</span><span>${dependencies.escapeHtml(card.cost ?? "Sem custo")}</span><span>⚡ Recall ${card.recallCost ?? 0}</span></div></button><div class="compendium-card-result-actions">${isLocal ? `<button class="sf-action sf-action--secondary sf-action--compact" type="button" data-action="edit-compendium-card" data-card-id="${card.id}">Editar</button><button class="sf-action sf-action--danger sf-action--compact" type="button" data-action="delete-compendium-card" data-card-id="${card.id}">Excluir</button>` : `<span class="readonly-label">Conteudo do pack</span><button class="sf-action sf-action--secondary sf-action--compact" type="button" data-action="edit-pack-card-marker" data-card-id="${card.id}">${card.gameMarkers?.length ? "Editar marcador" : "Complementar marcador"}</button>`}</div></article>`;
}


function readDefinitionImage(selector: string): Promise<string | undefined> {
  return readLocalImage(document.querySelector<HTMLInputElement>(selector)?.files?.[0]);
}
