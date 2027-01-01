import type { Catalog } from "./catalog";
import type { Character, CharacterMulticlass, MartialStanceEnd } from "./types";

export function getStanceFeature(character: Character, catalog: Catalog, incoming?: CharacterMulticlass) {
  const subclass = catalog.subclasses.find(({ id, classId }) => id === character.identity.primarySubclassId && classId === character.identity.primaryClassId);
  const primary = character.progression?.acquiredSubclassTiers.includes("foundation") === false ? [] : subclass?.foundationFeatureIds ?? [];
  const secondary = incoming ?? character.progression?.multiclass;
  return [...primary, secondary?.foundationFeatureId]
    .flatMap((id) => catalog.features.filter((feature) => feature.id === id && feature.martialStances?.length))[0];
}

export function isLearnedStanceSlot(key: string): boolean {
  return /^stance\.(initial\.[12]|level\.\d+)$/.test(key);
}

export function hasMarkedLastStanceHitPoint(character: Character): boolean {
  return Array.isArray(character.resources) && character.resources.some((resource) => resource?.tone === "hp" && resource.max > 0 && resource.value >= resource.max);
}

export function endMartialStance(character: Character, reason: MartialStanceEnd): Character {
  const state = character.martialStance;
  return state?.stanceId && !state.endedBy ? { ...character, martialStance: { ...state, endedBy: reason } } : character;
}

export function normalizeMartialStance(character: Character): Character {
  if (!("martialStance" in character)) return character;
  const state = character.martialStance;
  const { martialStance: _state, ...rest } = character;
  if (!state || typeof state !== "object" || typeof state.featureId !== "string" || !state.featureId.trim()) return rest;
  const stanceId = typeof state.stanceId === "string" && state.stanceId.trim() ? state.stanceId : undefined;
  const endedBy = stanceId && ["scene-end", "severe-damage", "last-hp"].includes(state.endedBy ?? "") ? state.endedBy : undefined;
  const normalized = {
    featureId: state.featureId,
    ...(stanceId ? { stanceId } : {}),
    ...(endedBy ? { endedBy } : {}),
    ...(state.focusRecoveryUsed === true ? { focusRecoveryUsed: true as const } : {})
  };
  if (!normalized.stanceId && !normalized.focusRecoveryUsed) return rest;
  const clean = JSON.stringify(state) === JSON.stringify(normalized) ? character : { ...character, martialStance: normalized };
  return hasMarkedLastStanceHitPoint(clean) ? endMartialStance(clean, "last-hp") : clean;
}

export function resolveMartialStance(character: Character, catalog: Catalog) {
  const state = normalizeMartialStance(character).martialStance;
  if (!state?.stanceId) return undefined;
  const feature = getStanceFeature(character, catalog);
  const choices = character.definitionSelections?.find((selection) => selection.sourceDefinitionId === state.featureId)?.values ?? {};
  const known = Object.entries(choices).some(([key, id]) => isLearnedStanceSlot(key) && id === state.stanceId);
  const stance = known && feature?.id === state.featureId && feature.martialStancePlay
    ? feature.martialStances?.find(({ id }) => id === state.stanceId) : undefined;
  return { state, stance, active: Boolean(stance && !state.endedBy) };
}

export function resetMartialFocusRecovery(character: Character): Character {
  character = normalizeMartialStance(character);
  if (!character.martialStance?.focusRecoveryUsed) return character;
  const { focusRecoveryUsed: _used, ...state } = character.martialStance;
  return normalizeMartialStance({ ...character, martialStance: state });
}
