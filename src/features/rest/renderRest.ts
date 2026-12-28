import { patchSurface } from "../../app/patchSurface";
import type { Catalog } from "../../domain/catalog";
import type { Character } from "../../domain/types";
import { getActiveDefinitionRestAction, getDefinitionChoiceOptions } from "../transformations/transformationChoices";
import { getRestMoveLimit, getRestMoves, requiresRestRoll, restMoveDescription, restMoveLabels, type DefinitionRestMoveChoice, type RestKind, type RestMoveChoice } from "./restRules";
import { canContinueRestLoadout, getRestLoadoutDraft, getRestVaultCardIds, type RestLoadoutStage } from "./restLoadout";
import { getUnavailableCard } from "../player/cardAvailability";
import { renderCardEffect } from "../cards/renderCardEffect";
import { renderCardDetailArtwork, renderCardThumbnailImage } from "../cards/renderCardArtwork";
import type { RestActionState } from "./restActions";
import { getRestRecoveryPreview } from "./restProjection";

export type RestRenderDependencies = { escapeHtml: (value: string) => string; catalog: Catalog };

function restRecoveryPreviewText(character: Character, kind: RestKind, choices: RestMoveChoice[], activeCardIds: string[], catalog: Catalog): string {
  const preview = getRestRecoveryPreview(character, kind, choices, activeCardIds, catalog);
  if (!preview) return "";
  if (preview.pending === "roll") return `${preview.sourceName} · aguardando o resultado do d4 de Tratar ferimentos.`;
  if (preview.pending === "choice") return `${preview.sourceName} · complete as escolhas do movimento para calcular a recuperação.`;
  const amount = preview.amount ?? 0;
  return `${preview.sourceName} · ${amount} ${amount === 1 ? "PV adicional" : "PV adicionais"} ao concluir.`;
}

export function updateRestRollFeedback(input: HTMLInputElement, state: Pick<RestActionState, "character" | "restDialogKind" | "restChoices" | "restLoadoutDraftIds" | "restError">, catalog: Catalog): void {
  const modal = input.closest(".rest-modal");
  if (!modal) return;
  const choice = state.restChoices[Number(input.dataset.restRollIndex)];
  const result = input.closest(".rest-choice")?.querySelector("[data-rest-roll-result]");
  if (result && choice && choice.id !== "definition-action") result.textContent = restRollResultText(choice.roll);
  if (!state.restError) modal.querySelector("[data-rest-error]")?.remove();

  const node = modal.querySelector("[data-rest-recovery-preview]");
  const { character, restDialogKind: kind } = state;
  if (!node || !character || !kind) return;
  const preview = restRecoveryPreviewText(character, kind, state.restChoices, state.restLoadoutDraftIds ?? getRestLoadoutDraft(character), catalog);
  if (node.textContent !== preview) node.textContent = preview;
}

function restRollResultText(roll: number | undefined): string {
  return `Resultado: ${roll ?? "a definir"}`;
}

const restScrollPositions = new WeakMap<HTMLElement, Partial<Record<RestLoadoutStage, number>>>();

export function renderRestModalInPlace(root: HTMLElement, character: Character | undefined, kind: RestKind | undefined, choices: RestMoveChoice[], error: string | undefined, deps: RestRenderDependencies, stage: RestLoadoutStage = "moves", activeCardIds?: string[], kindChangePending = false): boolean {
  const dialog = root.querySelector<HTMLElement>(".rest-modal");
  const body = dialog?.querySelector<HTMLElement>(".rest-modal-body");
  if (!dialog || !body) return false;
  const previousStage = dialog.classList.contains("rest-modal--loadout") ? "loadout" : "moves";
  const positions = restScrollPositions.get(dialog) ?? {};
  positions[previousStage] = body.scrollTop;
  restScrollPositions.set(dialog, positions);

  const previousError = body.querySelector("[data-rest-error]")?.textContent;
  const markup = renderRestModal(character, kind, choices, error, deps, stage, activeCardIds, kindChangePending);
  if (!patchSurface(root, ".rest-modal", markup)) return false;
  body.scrollTop = error && error !== previousError ? body.scrollHeight : positions[stage] ?? 0;
  if (previousStage !== stage) dialog.querySelector<HTMLElement>("#rest-modal-title")?.focus({ preventScroll: true });
  return true;
}

function renderRestDialog(title: string, count: string, body: string, action: string, back = ""): string {
  return `<div class="modal-backdrop" data-modal-backdrop><section class="rest-modal${count ? " rest-modal--loadout" : ""}" role="dialog" aria-modal="true" aria-labelledby="rest-modal-title">
    <header class="rest-modal-heading"><h2 id="rest-modal-title" tabindex="-1">${title}</h2>${count}<button class="modal-close" type="button" data-modal-close aria-label="Fechar descanso">×</button></header>
    <div class="rest-modal-body sf-scroll-region" tabindex="0" role="region" aria-label="Opções do descanso">${body}</div>
    <footer class="sf-modal-footer">${back}<div class="sf-modal-actions"><button class="sf-action sf-action--secondary" type="button" data-modal-close>Cancelar</button>${action}</div></footer>
  </section></div>`;
}

export function renderRestModal(character: Character | undefined, kind: RestKind | undefined, choices: RestMoveChoice[], error: string | undefined, deps: RestRenderDependencies, stage: RestLoadoutStage = "moves", activeCardIds = character ? getRestLoadoutDraft(character) : [], kindChangePending = false): string {
  if (!character || !kind) return "";
  if (stage === "loadout") return renderRestLoadoutModal(character, kind, error, deps, activeCardIds, kindChangePending);
  const selected = choices.length;
  const limit = getRestMoveLimit(character, deps.catalog);
  const options = getRestMoves(kind).map((move) => {
    const count = choices.filter((choice) => choice.id === move).length;
    return `<button type="button" class="rest-move-option ${count ? "is-selected" : ""}" data-action="choose-rest-move" data-rest-move="${move}" ${selected >= limit && !count ? "disabled" : ""}><strong>${restMoveLabels[move]}</strong><span>${restMoveDescription(kind, move)}</span>${count ? `<small>${count} ${count === 1 ? "escolha" : "escolhas"}</small>` : ""}</button>`;
  }).join("");
  const contextual = renderDefinitionActionOption(character, choices, selected, limit, deps);
  const selectedMoves = choices.map((choice, index) => renderSelectedMove(kind, choice, index, deps)).join("");
  const limitLabel = limit === 1 ? "um movimento" : `${limit} movimentos`;
  const recoveryPreview = restRecoveryPreviewText(character, kind, choices, activeCardIds, deps.catalog);
  const body = `${renderRestNavigation(kind, "moves", getRestVaultCardIds(character, getRestLoadoutDraft(character)).length > 0, kindChangePending)}<p class="rest-guidance">Escolha ${limitLabel}.</p>
    <div class="rest-move-options">${options}${contextual}</div>
    <section class="rest-selections">
    <div class="section-heading"><h3>Movimentos escolhidos</h3><span>${selected}/${limit}</span></div>${selectedMoves || `<p>Escolha até ${limitLabel} de descanso.</p>`}</section>${recoveryPreview ? `<p class="rest-guidance" role="status" data-rest-recovery-preview>${deps.escapeHtml(recoveryPreview)}</p>` : ""}${error ? `<p class="form-error" data-rest-error role="alert">${deps.escapeHtml(error)}</p>` : ""}`;
  const action = `<button class="sf-action sf-action--primary" type="button" data-action="confirm-rest" ${selected !== limit || kindChangePending ? "disabled" : ""}>Concluir descanso</button>`;
  const back = getRestVaultCardIds(character, getRestLoadoutDraft(character)).length
    ? '<button class="sf-action sf-action--secondary sf-modal-back" type="button" data-action="back-rest-loadout">Voltar ao Loadout</button>'
    : "";
  return renderRestDialog("Descanso", "", body, action, back);
}

function renderRestLoadoutModal(character: Character, kind: RestKind, error: string | undefined, deps: RestRenderDependencies, activeCardIds: string[], kindChangePending: boolean): string {
  const cards = new Map(deps.catalog.cards.map((card) => [card.id, card]));
  const cardName = (cardId: string) => cards.get(cardId)?.name ?? "Carta indisponível";
  const art = (cardId: string) => { const card = cards.get(cardId); return card ? renderCardThumbnailImage(card, deps.escapeHtml) || '<span aria-hidden="true">✦</span>' : '<span aria-hidden="true">✦</span>'; };
  const dragHandle = '<span class="rest-card-drag-handle" data-rest-drag-handle aria-hidden="true">⠿</span>';
  const slots = Array.from({ length: 5 }, (_, index) => {
    const cardId = activeCardIds[index];
    if (!cardId) return `<li class="rest-loadout-slot rest-loadout-slot--empty" data-rest-loadout-slot data-rest-loadout-slot-index="${index}" data-rest-loadout-slot-empty="true"><span>${index + 1}</span><small>Espaço livre</small></li>`;
    const name = deps.escapeHtml(cardName(cardId));
    const unavailable = getUnavailableCard(character, cardId);
    return `<li class="rest-loadout-slot" data-rest-loadout-slot data-rest-loadout-slot-index="${index}"><article class="rest-loadout-mini-card ${unavailable ? "is-unavailable" : ""}" data-rest-loadout-drag-card data-rest-loadout-source="loadout" data-card-id="${deps.escapeHtml(cardId)}" draggable="false"><button type="button" class="rest-loadout-mini-preview" data-action="view-rest-loadout-card" data-card-id="${deps.escapeHtml(cardId)}" aria-label="Ver detalhes de ${name}"><span class="rest-loadout-mini-art">${art(cardId)}</span><strong>${name}</strong>${unavailable ? '<em>Indisponível</em>' : ""}</button>${dragHandle}<div class="rest-loadout-card-actions" data-rest-loadout-fallback><button type="button" class="icon-action" data-action="rest-loadout-move" data-card-id="${deps.escapeHtml(cardId)}" data-direction="-1" aria-label="Mover ${name} para a esquerda" ${index === 0 ? "disabled" : ""}>←</button><button type="button" class="icon-action" data-action="rest-loadout-move" data-card-id="${deps.escapeHtml(cardId)}" data-direction="1" aria-label="Mover ${name} para a direita" ${index === activeCardIds.length - 1 ? "disabled" : ""}>→</button><button type="button" class="icon-action rest-loadout-remove" data-action="rest-loadout-remove" data-card-id="${deps.escapeHtml(cardId)}" aria-label="Mover ${name} ao Vault">×</button></div></article></li>`;
  }).join("");
  const vaultIds = getRestVaultCardIds(character, activeCardIds);
  const vault = vaultIds.map((cardId) => { const name = deps.escapeHtml(cardName(cardId)); return `<li class="rest-vault-mini-card" data-rest-loadout-drag-card data-rest-loadout-source="vault" data-card-id="${deps.escapeHtml(cardId)}" draggable="false"><button type="button" class="rest-loadout-mini-preview" data-action="view-rest-loadout-card" data-card-id="${deps.escapeHtml(cardId)}" aria-label="Ver detalhes de ${name}"><span class="rest-loadout-mini-art">${art(cardId)}</span><strong>${name}</strong></button>${dragHandle}<button type="button" class="rest-vault-add" data-action="rest-loadout-add" data-card-id="${deps.escapeHtml(cardId)}" ${activeCardIds.length >= 5 ? "disabled" : ""}>Adicionar</button></li>`; }).join("");
  const body = `${renderRestNavigation(kind, "loadout", true, kindChangePending)}<p class="rest-guidance rest-loadout-guidance">Arraste as cartas entre o Vault e o Loadout. No toque, use a alça da carta ou o botão Adicionar. Toque na imagem para ler o efeito.</p>
    <section class="rest-loadout-section">
    <div class="section-heading"><h3>Loadout</h3><span>Cartas ativas</span></div>
    <ol class="rest-loadout-slots">${slots}</ol></section>
    <section class="rest-loadout-section" data-rest-vault-dropzone>
    <div class="section-heading"><h3>Vault</h3><span>${vaultIds.length} ${vaultIds.length === 1 ? "carta disponível" : "cartas disponíveis"}</span></div>
    <ul class="rest-vault-grid">${vault || "<li>Nenhuma carta disponível no Vault.</li>"}</ul></section>${error ? `<p class="form-error" data-rest-error role="alert">${deps.escapeHtml(error)}</p>` : ""}`;
  const action = `<button class="sf-action sf-action--primary" type="button" data-action="continue-rest-moves" ${canContinueRestLoadout(character, activeCardIds) ? "" : "disabled"}>Continuar para movimentos</button>`;
  return renderRestDialog("Organizar Loadout", `<span class="rest-loadout-count">${activeCardIds.length}/5</span>`, body, action);
}

function renderRestNavigation(kind: RestKind, stage: RestLoadoutStage, hasLoadoutStep: boolean, pending: boolean): string {
  const step = hasLoadoutStep ? stage === "loadout" ? "1 de 2 · Loadout" : "2 de 2 · Movimentos" : "1 de 1 · Movimentos";
  return `<p class="rest-step-label" aria-current="step">${step}</p>
    <div class="rest-kind-switch" role="group" aria-label="Tipo de descanso">
      <button class="sf-tab ${kind === "short" ? "is-active" : ""}" type="button" data-action="set-rest-kind" data-rest-kind="short" aria-pressed="${kind === "short"}">Breve</button>
      <button class="sf-tab ${kind === "long" ? "is-active" : ""}" type="button" data-action="set-rest-kind" data-rest-kind="long" aria-pressed="${kind === "long"}">Longo</button>
    </div>${pending ? `<div role="status" class="rest-guidance"><p>Trabalhar em projeto só está disponível no descanso longo. Trocar para breve remove somente essa escolha.</p><div class="sf-modal-actions"><button type="button" class="sf-action sf-action--secondary" data-action="cancel-rest-kind-change">Manter longo</button><button type="button" class="sf-action sf-action--primary" data-action="confirm-rest-kind-change">Mudar para breve</button></div></div>` : ""}`;
}

export function renderRestLoadoutCardDetailModal(cardId: string | undefined, deps: RestRenderDependencies): string {
  const card = cardId ? deps.catalog.cards.find((entry) => entry.id === cardId) : undefined;
  if (!card) return "";
  const domain = deps.catalog.domains.find((entry) => entry.id === card.domainId);
  return `<div class="modal-backdrop rest-loadout-detail-backdrop" data-rest-loadout-detail-backdrop><section class="card-modal rest-loadout-card-detail-modal" role="dialog" aria-modal="true" aria-labelledby="rest-loadout-card-detail-title"><button class="modal-close" type="button" data-action="close-rest-loadout-card-detail" aria-label="Voltar ao Loadout">×</button><div class="modal-card-art">${renderCardDetailArtwork(card, deps.escapeHtml)}</div><div class="modal-card-body" tabindex="0" role="region" aria-label="Efeito da carta"><div class="modal-card-kicker"><span>${deps.escapeHtml(domain?.name ?? "Sem domínio")}</span><span>Nível ${card.tier}</span></div><h2 id="rest-loadout-card-detail-title">${deps.escapeHtml(card.name)}</h2><div class="modal-card-meta"><span>${deps.escapeHtml(card.cardType)}</span><span>${deps.escapeHtml(card.cost ?? "Sem custo")}</span><span>⚡ Recall: ${card.recallCost ?? 0} Estresse</span></div><h3>Efeito</h3>${renderCardEffect(card, deps.escapeHtml)}</div></section></div>`;
}

const restCardTriggers = new WeakMap<HTMLElement, HTMLElement>();

export function syncRestCardDetail(root: HTMLElement, cardId: string | undefined, deps: RestRenderDependencies, trigger?: HTMLElement): void {
  const rest = root.querySelector<HTMLElement>(".rest-modal");
  if (!rest) return;
  if (!cardId) {
    root.querySelector("[data-rest-loadout-detail-backdrop]")?.remove();
    rest.inert = false;
    const previousTrigger = restCardTriggers.get(rest);
    (previousTrigger?.isConnected ? previousTrigger : rest.querySelector<HTMLElement>("#rest-modal-title"))?.focus({ preventScroll: true });
    return;
  }
  const markup = renderRestLoadoutCardDetailModal(cardId, deps);
  if (!markup) return;
  if (trigger) restCardTriggers.set(rest, trigger);
  rest.inert = true;
  rest.parentElement?.insertAdjacentHTML("afterend", markup);
  root.querySelector<HTMLElement>('.rest-loadout-card-detail-modal .modal-close')?.focus({ preventScroll: true });
}

export function handleRestDialogKeydown(event: KeyboardEvent, root: HTMLElement): boolean {
  if (event.key !== "Tab" && event.key !== "Escape") return false;
  const dialog = root.querySelector<HTMLElement>(".rest-loadout-card-detail-modal") ?? root.querySelector<HTMLElement>(".rest-modal");
  if (!dialog) return false;
  if (event.key === "Escape") {
    event.preventDefault();
    dialog.querySelector<HTMLButtonElement>(".modal-close")?.click();
    return true;
  }
  const controls = [...dialog.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex=\"0\"]")];
  const first = controls[0], last = controls.at(-1);
  const active = document.activeElement;
  if (!dialog.contains(active) || (event.shiftKey ? active === first || active?.id === "rest-modal-title" : active === last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
  return true;
}

function renderDefinitionActionOption(character: Character, choices: RestMoveChoice[], selected: number, limit: number, deps: RestRenderDependencies): string {
  const active = getActiveDefinitionRestAction(character, deps.catalog);
  const chosen = choices.some((choice) => choice.id === "definition-action" && choice.sourceDefinitionId === active?.source.id && choice.actionId === active.action.id);
  const transformation = deps.catalog.transformations.find((entry) => entry.id === character.identity.transformationId);
  const missingPack = Boolean(character.identity.transformationId && !transformation);
  const sourcePack = transformation ? deps.catalog.packs.find((pack) => pack.id === transformation.packId) : undefined;
  const unavailableMessage = missingPack ? "A transformação ativa está indisponível. Importe novamente o Pack para mudar de forma." : transformation ? `A transformação ativa não oferece esta ação. Verifique se o Pack${sourcePack ? ` “${sourcePack.name}”` : ""} está atualizado.` : "Disponível quando uma transformação permitir mudar de forma.";
  const unavailable = !active || chosen || selected >= limit;
  const status = chosen ? "Movimento escolhido" : !active ? unavailableMessage : selected >= limit ? "Remova um movimento para escolher este." : "Ocupa um movimento de descanso.";
  return `<button type="button" class="rest-move-option rest-move-option--contextual ${chosen ? "is-selected" : ""} ${!active ? "is-unavailable" : ""}" data-action="choose-definition-rest-action" ${active ? `data-source-definition-id="${deps.escapeHtml(active.source.id)}" data-definition-rest-action-id="${deps.escapeHtml(active.action.id)}"` : ""} aria-disabled="${unavailable}"><strong>${deps.escapeHtml(active?.action.label ?? "Mudar de forma")}</strong><span>${deps.escapeHtml(active?.action.description ?? "Escolha uma ancestralidade e uma de suas Features durante o descanso.")}</span><small>${deps.escapeHtml(status)}</small></button>`;
}

function renderSelectedMove(kind: RestKind, choice: RestMoveChoice, index: number, deps: RestRenderDependencies): string {
  if (choice.id === "definition-action") return renderSelectedDefinitionAction(choice, index, deps);
  return `<article class="rest-choice"><div><strong>${index + 1}. ${restMoveLabels[choice.id]}</strong><span ${requiresRestRoll(kind, choice.id) ? "data-rest-roll-result" : ""}>${requiresRestRoll(kind, choice.id) ? restRollResultText(choice.roll) : restMoveDescription(kind, choice.id)}</span></div>${requiresRestRoll(kind, choice.id) ? `<div class="rest-roll-controls"><button type="button" data-action="roll-rest-d4" data-rest-choice-index="${index}">Rolar d4</button><label><span>Resultado</span><input data-rest-roll-index="${index}" type="number" min="1" max="4" value="${choice.roll ?? ""}" /></label></div>` : ""}<button type="button" class="icon-action" data-action="remove-rest-move" data-rest-choice-index="${index}" aria-label="Remover escolha">×</button></article>`;
}

function renderSelectedDefinitionAction(choice: DefinitionRestMoveChoice, index: number, deps: RestRenderDependencies): string {
  const source = deps.catalog.transformations.find((entry) => entry.id === choice.sourceDefinitionId);
  const action = source?.restActions?.find((entry) => entry.id === choice.actionId);
  if (!source || !action) return `<article class="rest-choice"><div><strong>${index + 1}. Ação indisponível</strong><span>A Definition que oferecia este movimento não está instalada.</span></div><button type="button" class="icon-action" data-action="remove-rest-move" data-rest-choice-index="${index}" aria-label="Remover escolha">×</button></article>`;
  const fields = action.choiceIds.map((choiceId) => {
    const definition = source.choices?.find((entry) => entry.id === choiceId);
    if (!definition) return "";
    const options = getDefinitionChoiceOptions(definition, choice.values, deps.catalog);
    const selectedOption = options.find((entry) => entry.id === choice.values[definition.id]);
    return `<label class="form-field"><span>${deps.escapeHtml(definition.label)}</span><select data-rest-definition-choice-index="${index}" data-definition-choice-id="${deps.escapeHtml(definition.id)}">${options.map((entry) => `<option value="${deps.escapeHtml(entry.id)}" ${entry.id === choice.values[definition.id] ? "selected" : ""}>${deps.escapeHtml(entry.label)}</option>`).join("")}</select><small>${deps.escapeHtml(selectedOption?.description ?? "Nenhuma opção compatível está disponível no Compendium.")}</small></label>`;
  }).join("");
  return `<article class="rest-choice rest-choice--definition"><div><strong>${index + 1}. ${deps.escapeHtml(action.label)}</strong><span>${deps.escapeHtml(action.description)}</span></div><div class="rest-definition-choice-fields">${fields}</div><button type="button" class="icon-action" data-action="remove-rest-move" data-rest-choice-index="${index}" aria-label="Remover escolha">×</button></article>`;
}
