import type { Catalog } from "../../domain/catalog";
import type { Character } from "../../domain/types";
import { applyGameMarkerEvent } from "../game-markers/gameMarkerSync";
import { endFeatureEffectsForCondition } from "../feature-effects/featureEffects";
import { reactivateCardsForEvent } from "../player/cardAvailability";
import { applyDefinitionRestMoveChoice, createDefinitionRestMoveChoice, getActiveDefinitionRestAction, isDefinitionRestMoveChoiceComplete, updateDefinitionRestMoveChoice } from "../transformations/transformationChoices";
import { applyRestMoves, getRestMoveLimit, requiresRestRoll, type RestKind, type RestMoveChoice, type RestMoveId } from "./restRules";
import { addRestLoadoutCard, applyRestLoadout, canContinueRestLoadout, getRestLoadoutDraft, getRestVaultCardIds, moveRestLoadoutCard, removeRestLoadoutCard, type RestLoadoutStage } from "./restLoadout";

export type RestActionState = { character?: Character; restDialogKind?: RestKind; restLoadoutStage?: RestLoadoutStage; restLoadoutDraftIds?: string[]; restLoadoutDetailCardId?: string; restChoices: RestMoveChoice[]; restError?: string; restKindChangePending?: boolean; restSaving?: boolean };
export type RestActionDependencies = { catalog: Catalog; saveCharacter: (character: Character) => Promise<void>; render: () => void };

/** A ordem preserva o antigo ciclo: regras genéricas primeiro, depois o descanso específico. */
export function getRestResetEvents(kind: RestKind): ["any-rest", "short-rest" | "long-rest"] {
  return ["any-rest", kind === "short" ? "short-rest" : "long-rest"];
}

export function handleRestAction(target: HTMLElement, state: RestActionState, dependencies: RestActionDependencies): boolean {
  if (target.closest('[data-action="open-rest"]')) { openRestDialog("short", state, dependencies); return true; }
  if (target.closest('[data-action="rest-short"]')) { openRestDialog("short", state, dependencies); return true; }
  if (target.closest('[data-action="rest-long"]')) { openRestDialog("long", state, dependencies); return true; }
  const kind = target.closest<HTMLElement>('[data-action="set-rest-kind"]');
  if (kind && state.restDialogKind) {
    const next = kind.dataset.restKind;
    if (next === "short" && state.restChoices.some(({ id }) => id === "work-project")) state.restKindChangePending = true;
    else if (next === "short" || next === "long") { state.restDialogKind = next; state.restKindChangePending = false; state.restError = undefined; }
    dependencies.render();
    return true;
  }
  const confirmKind = target.closest('[data-action="confirm-rest-kind-change"]');
  if (confirmKind || target.closest('[data-action="cancel-rest-kind-change"]')) {
    if (confirmKind && state.restKindChangePending) {
      state.restChoices = state.restChoices.filter(({ id }) => id !== "work-project");
      state.restDialogKind = "short";
      state.restError = undefined;
    }
    state.restKindChangePending = false;
    dependencies.render();
    return true;
  }
  if (target.closest('[data-action="back-rest-loadout"]')) {
    if (state.character && getRestVaultCardIds(state.character, getRestLoadoutDraft(state.character)).length) state.restLoadoutStage = "loadout";
    dependencies.render();
    return true;
  }
  const addLoadoutCard = target.closest<HTMLElement>('[data-action="rest-loadout-add"]');
  if (addLoadoutCard && state.character && state.restLoadoutStage === "loadout") { state.restLoadoutDraftIds = addRestLoadoutCard(state.restLoadoutDraftIds ?? getRestLoadoutDraft(state.character), addLoadoutCard.dataset.cardId ?? ""); dependencies.render(); return true; }
  const removeLoadoutCard = target.closest<HTMLElement>('[data-action="rest-loadout-remove"]');
  if (removeLoadoutCard && state.character && state.restLoadoutStage === "loadout") { state.restLoadoutDraftIds = removeRestLoadoutCard(state.restLoadoutDraftIds ?? getRestLoadoutDraft(state.character), removeLoadoutCard.dataset.cardId ?? ""); dependencies.render(); return true; }
  const moveLoadoutCard = target.closest<HTMLElement>('[data-action="rest-loadout-move"]');
  if (moveLoadoutCard && state.character && state.restLoadoutStage === "loadout") { state.restLoadoutDraftIds = moveRestLoadoutCard(state.restLoadoutDraftIds ?? getRestLoadoutDraft(state.character), moveLoadoutCard.dataset.cardId ?? "", Number(moveLoadoutCard.dataset.direction) as -1 | 1); dependencies.render(); return true; }
  if (target.closest('[data-action="continue-rest-moves"]')) {
    if (state.character && canContinueRestLoadout(state.character, state.restLoadoutDraftIds ?? getRestLoadoutDraft(state.character))) { state.restLoadoutStage = "moves"; state.restError = undefined; dependencies.render(); }
    return true;
  }
  const move = target.closest<HTMLElement>('[data-action="choose-rest-move"]');
  if (move) { if (state.character && state.restChoices.length < getRestMoveLimit(state.character, dependencies.catalog)) { state.restChoices = [...state.restChoices, { id: move.dataset.restMove as RestMoveId }]; state.restError = undefined; dependencies.render(); } return true; }
  const definitionAction = target.closest<HTMLElement>('[data-action="choose-definition-rest-action"]');
  if (definitionAction) {
    if (definitionAction.getAttribute("aria-disabled") === "true" || !state.character || state.restChoices.length >= getRestMoveLimit(state.character, dependencies.catalog)) return true;
    const active = getActiveDefinitionRestAction(state.character, dependencies.catalog);
    if (!active || active.source.id !== definitionAction.dataset.sourceDefinitionId || active.action.id !== definitionAction.dataset.definitionRestActionId) return true;
    state.restChoices = [...state.restChoices, createDefinitionRestMoveChoice(state.character, dependencies.catalog, active)];
    state.restError = undefined;
    dependencies.render();
    return true;
  }
  const remove = target.closest<HTMLElement>('[data-action="remove-rest-move"]');
  if (remove) { state.restChoices = state.restChoices.filter((_, index) => index !== Number(remove.dataset.restChoiceIndex)); state.restError = undefined; dependencies.render(); return true; }
  const roll = target.closest<HTMLElement>('[data-action="roll-rest-d4"]');
  if (roll) { setRestRoll(Number(roll.dataset.restChoiceIndex), crypto.getRandomValues(new Uint32Array(1))[0] % 4 + 1, state, dependencies); return true; }
  if (target.closest('[data-action="confirm-rest"]')) { void confirmRest(state, dependencies); return true; }
  return false;
}

export function handleRestRollInput(target: HTMLInputElement, state: RestActionState): boolean {
  if (!target.matches("[data-rest-roll-index]")) return false;
  const roll = Number(target.value);
  if (!Number.isInteger(roll) || roll < 1 || roll > 4) return true;
  state.restChoices = state.restChoices.map((choice, index) => index === Number(target.dataset.restRollIndex) ? { ...choice, roll } : choice);
  state.restError = undefined;
  return true;
}

export function handleRestDefinitionChoiceInput(target: HTMLSelectElement, state: RestActionState, catalog: Catalog): boolean {
  if (!target.matches("[data-rest-definition-choice-index]")) return false;
  const index = Number(target.dataset.restDefinitionChoiceIndex);
  const choiceId = target.dataset.definitionChoiceId;
  const choice = state.restChoices[index];
  if (!choiceId || choice?.id !== "definition-action") return true;
  const source = catalog.transformations.find((entry) => entry.id === choice.sourceDefinitionId);
  if (!source) return true;
  state.restChoices = state.restChoices.map((entry, entryIndex) => entryIndex === index && entry.id === "definition-action" ? updateDefinitionRestMoveChoice(entry, choiceId, target.value, source, catalog) : entry);
  state.restError = undefined;
  return true;
}

function openRestDialog(kind: RestKind, state: RestActionState, dependencies: RestActionDependencies): void {
  const character = state.character;
  state.restKindChangePending = false;
  state.restDialogKind = kind; state.restLoadoutDetailCardId = undefined; state.restChoices = []; state.restError = undefined;
  const draft = character ? getRestLoadoutDraft(character) : undefined;
  state.restLoadoutDraftIds = draft;
  state.restLoadoutStage = character && draft && getRestVaultCardIds(character, draft).length ? "loadout" : "moves";
  dependencies.render();
}
function setRestRoll(index: number, roll: number, state: RestActionState, dependencies: RestActionDependencies): void { if (!Number.isInteger(roll) || roll < 1 || roll > 4) return; state.restChoices = state.restChoices.map((choice, choiceIndex) => choiceIndex === index ? { ...choice, roll } : choice); state.restError = undefined; dependencies.render(); }
async function confirmRest(state: RestActionState, dependencies: RestActionDependencies): Promise<void> {
  const character = state.character, kind = state.restDialogKind;
  if (!character || !kind || state.restSaving || state.restKindChangePending || state.restChoices.length !== getRestMoveLimit(character, dependencies.catalog)) return;
  if (state.restChoices.some((choice) => choice.id !== "definition-action" && requiresRestRoll(kind, choice.id) && !choice.roll)) { state.restError = "Role ou informe o resultado de cada d4 antes de concluir."; dependencies.render(); return; }
  if (state.restChoices.some((choice) => choice.id === "definition-action" && !isDefinitionRestMoveChoiceComplete(choice, dependencies.catalog.transformations.find((entry) => entry.id === choice.sourceDefinitionId)))) { state.restError = "Complete as escolhas do movimento de descanso antes de concluir."; dependencies.render(); return; }
  const activeCardIds = state.restLoadoutDraftIds ?? getRestLoadoutDraft(character);
  if (!canContinueRestLoadout(character, activeCardIds)) { state.restError = "O Loadout temporário não é válido."; dependencies.render(); return; }
  let updated = applyRestLoadout(character, activeCardIds);
  updated = applyRestMoves(updated, kind, state.restChoices);
  for (const choice of state.restChoices) if (choice.id === "definition-action") updated = applyDefinitionRestMoveChoice(updated, choice);
  updated = reactivateCardsForEvent(updated, kind === "long" ? "long-rest" : "rest");
  for (const event of getRestResetEvents(kind)) {
    updated = endFeatureEffectsForCondition(updated, dependencies.catalog, event);
    updated = applyGameMarkerEvent(updated, dependencies.catalog, event);
  }
  state.restSaving = true;
  try {
    await dependencies.saveCharacter(updated);
    if (state.character?.id === character.id) {
      state.character = updated; state.restDialogKind = undefined; state.restLoadoutStage = undefined; state.restLoadoutDraftIds = undefined; state.restLoadoutDetailCardId = undefined; state.restChoices = []; state.restError = undefined;
    }
  } catch {
    state.restError = "Não foi possível salvar o descanso. Suas escolhas continuam disponíveis.";
  } finally {
    state.restSaving = false;
    dependencies.render();
  }
}
