import type { Catalog } from "../../domain/catalog";
import { getStanceFeature, hasMarkedLastStanceHitPoint, resolveMartialStance } from "../../domain/martialStance";
import type { Character, CharacterGameMarkerState } from "../../domain/types";
import { getGameMarkerKey } from "../game-markers/gameMarkerSync";
import { getKnownStanceIds, getStanceValues } from "./martialStances";

type Counter = Extract<CharacterGameMarkerState, { kind: "counter" }>;
type Result = { character: Character } | { error: string };
export type StanceCost = "focus" | "stress";

export function getStancePlay(character: Character, catalog: Catalog) {
  const feature = getStanceFeature(character, catalog);
  const play = feature?.martialStancePlay;
  if (!feature || !play) return undefined;
  const key = getGameMarkerKey(feature.id, play.focusMarkerId);
  const focus = character.gameMarkers?.find((marker): marker is Counter => marker.kind === "counter" && marker.key === key);
  const used = character.martialStance?.featureId === feature.id && character.martialStance.focusRecoveryUsed === true;
  const active = resolveMartialStance(character, catalog);
  const mastery = catalog.subclasses.find(({ id }) => id === character.identity.primarySubclassId);
  const canPayStress = Boolean(active?.active && play.stressSwitchFeatureId && mastery?.id === feature.sourceId
    && character.progression?.acquiredSubclassTiers.includes("mastery")
    && mastery.masteryFeatureIds.includes(play.stressSwitchFeatureId)
    && catalog.features.some(({ id }) => id === play.stressSwitchFeatureId));
  return { feature, key, focus, used, active, canPayStress };
}

export function getStancePaymentOptions(character: Character, play: ReturnType<typeof getStancePlay>) {
  const stress = character.resources.find(({ tone }) => tone === "stress");
  return {
    focus: play?.focus && play.focus.value >= 1 ? play.focus : undefined,
    stress: play?.canPayStress && stress && stress.value < stress.max ? stress : undefined
  };
}

export function assumeMartialStance(character: Character, catalog: Catalog, stanceId: string, cost: StanceCost): Result {
  const play = getStancePlay(character, catalog);
  if (!play) return { error: "Atualize o Pack para assumir posturas." };
  if (hasMarkedLastStanceHitPoint(character)) return { error: "A personagem está com o último PV marcado." };
  if (!getKnownStanceIds(getStanceValues(character, play.feature)).has(stanceId) || !play.feature.martialStances?.some(({ id }) => id === stanceId)) {
    return { error: "Escolha uma postura conhecida." };
  }
  if (play.active?.active && play.active.state.stanceId === stanceId) return { error: "Essa postura já está ativa." };
  const state = { featureId: play.feature.id, stanceId, ...(play.used ? { focusRecoveryUsed: true as const } : {}) };
  const { focus, stress } = getStancePaymentOptions(character, play);
  if (cost === "stress") {
    if (!stress) return { error: "A troca não pode ser paga com Estresse." };
    return { character: { ...character, martialStance: state, resources: character.resources.map((entry) => entry === stress ? { ...entry, value: entry.value + 1 } : entry) } };
  }
  if (!focus) return { error: "É necessário ter pelo menos 1 Foco." };
  return { character: { ...character, martialStance: state, gameMarkers: character.gameMarkers?.map((marker) => marker === focus ? { ...focus, value: focus.value - 1 } : marker) } };
}

export function recoverMartialFocus(character: Character, catalog: Catalog, value: number, instinct: number): Result {
  const play = getStancePlay(character, catalog);
  if (!play?.focus) return { error: "O marcador de Foco está indisponível." };
  if (play.used) return { error: "A recuperação volta a ficar disponível após um descanso." };
  const minimum = instinct > 0 ? 1 : 0;
  if (!Number.isInteger(value) || value < minimum || value > 6) return { error: `Informe um resultado inteiro entre ${minimum} e 6.` };
  const focus = play.focus;
  const state = character.martialStance?.featureId === play.feature.id ? character.martialStance : { featureId: play.feature.id };
  return { character: {
    ...character,
    martialStance: { ...state, focusRecoveryUsed: true },
    gameMarkers: character.gameMarkers?.map((marker) => marker === focus ? { ...focus, value } : marker)
  } };
}
