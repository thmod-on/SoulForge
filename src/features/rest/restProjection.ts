import type { Catalog } from "../../domain/catalog";
import { isRestRecoveryValid } from "../../domain/restRecovery";
import { resetMartialFocusRecovery } from "../../domain/martialStance";
import type { Character } from "../../domain/types";
import { getCharacterCommunityFeature } from "../communities/communityRules";
import { endFeatureEffectsForCondition } from "../feature-effects/featureEffects";
import { applyGameMarkerEvent } from "../game-markers/gameMarkerSync";
import { reactivateCardsForEvent } from "../player/cardAvailability";
import { applyDefinitionRestMoveChoice, isDefinitionRestMoveChoiceComplete } from "../transformations/transformationChoices";
import { applyRestLoadout } from "./restLoadout";
import { applyRestMoves, type RestKind, type RestMoveChoice } from "./restRules";

/** A ordem preserva o ciclo de descanso: eventos genéricos antes do evento específico. */
export function getRestResetEvents(kind: RestKind): ["any-rest", "short-rest" | "long-rest"] {
  return ["any-rest", kind === "short" ? "short-rest" : "long-rest"];
}

type RestRecoveryPreview = {
  sourceName: string;
  amount?: number;
  pending?: "roll" | "choice";
};

export function projectRest(character: Character, kind: RestKind, choices: RestMoveChoice[], activeCardIds: string[], catalog: Catalog): { character: Character; recovery?: RestRecoveryPreview } {
  let updated = applyRestLoadout(resetMartialFocusRecovery(character), activeCardIds);
  updated = applyRestMoves(updated, kind, choices);
  for (const choice of choices) if (choice.id === "definition-action") updated = applyDefinitionRestMoveChoice(updated, choice);
  updated = reactivateCardsForEvent(updated, kind === "long" ? "long-rest" : "rest");
  for (const event of getRestResetEvents(kind)) {
    updated = endFeatureEffectsForCondition(updated, catalog, event);
    updated = applyGameMarkerEvent(updated, catalog, event);
  }

  const feature = getCharacterCommunityFeature(updated, catalog);
  if (!feature || !isRestRecoveryValid(feature.restRecovery)) return { character: updated };
  const recovery = feature.restRecovery;
  const hp = updated.resources.find((resource) => resource.tone === recovery.resourceId);
  const amount = Math.max(0, Math.min(hp?.value ?? 0, recovery.amount));
  if (hp && amount > 0) {
    updated = { ...updated, resources: updated.resources.map((entry) => entry === hp ? { ...entry, value: entry.value - amount } : entry) };
  }
  return { character: updated, recovery: { sourceName: feature.name, amount } };
}

export function getRestRecoveryPreview(character: Character, kind: RestKind, choices: RestMoveChoice[], activeCardIds: string[], catalog: Catalog): RestRecoveryPreview | undefined {
  const feature = getCharacterCommunityFeature(character, catalog);
  if (!feature || !isRestRecoveryValid(feature.restRecovery)) return undefined;
  if (kind === "short" && choices.some((choice) => choice.id === "tend-wounds" && (!choice.roll || choice.roll < 1 || choice.roll > 4 || !Number.isInteger(choice.roll)))) {
    return { sourceName: feature.name, pending: "roll" };
  }
  if (choices.some((choice) => choice.id === "definition-action" && !isDefinitionRestMoveChoiceComplete(choice, catalog.transformations.find((entry) => entry.id === choice.sourceDefinitionId)))) {
    return { sourceName: feature.name, pending: "choice" };
  }
  return projectRest(character, kind, choices, activeCardIds, catalog).recovery;
}
