import type { Catalog } from "../../domain/catalog";
import type { Character, CharacterMulticlass, FeatureCharacterFieldDefinition, FeatureDefinition, MartialStance } from "../../domain/types";
import { getCharacterTier } from "../feature-effects/featureEffects";

export type StanceSlot = { id: string; label: string; tier: MartialStance["tier"] };
export const stanceAcquisitionField = "stance.acquired-level";
const initialSlots: StanceSlot[] = [
  { id: "stance.initial.1", label: "Primeira postura", tier: 1 },
  { id: "stance.initial.2", label: "Segunda postura", tier: 1 }
];

export function getInitialStanceFields(feature: FeatureDefinition): FeatureCharacterFieldDefinition[] {
  const options = feature.martialStances?.filter(({ tier }) => tier === 1).map(({ id, name }) => ({ value: id, label: name }));
  return options?.length ? initialSlots.map(({ id, label }) => ({ id, label, kind: "select", required: true, options })) : [];
}

export function getStanceFeature(character: Character, catalog: Catalog, incoming?: CharacterMulticlass): FeatureDefinition | undefined {
  const subclass = catalog.subclasses.find(({ id, classId }) => id === character.identity.primarySubclassId && classId === character.identity.primaryClassId);
  const primary = character.progression?.acquiredSubclassTiers.includes("foundation") === false ? [] : subclass?.foundationFeatureIds ?? [];
  const secondary = incoming ?? character.progression?.multiclass;
  const ids = [...primary, secondary?.foundationFeatureId];
  return ids.flatMap((id) => catalog.features.filter((feature) => feature.id === id && feature.martialStances?.length))[0];
}

export function getStanceValues(character: Character, feature: FeatureDefinition): Record<string, string> {
  return character.definitionSelections?.find(({ sourceDefinitionId }) => sourceDefinitionId === feature.id)?.values ?? {};
}

export function getKnownStanceIds(values: Record<string, string>, excluding: StanceSlot[] = []): Set<string> {
  return new Set(Object.entries(values)
    .filter(([key]) => /^stance\.(initial\.[12]|level\.\d+)$/.test(key) && !excluding.some(({ id }) => id === key))
    .map(([, value]) => value));
}

export function getStanceAcquisitionLevel(character: Character, feature: FeatureDefinition): number | undefined {
  if (feature.sourceId === character.identity.primarySubclassId) return 1;
  const progression = character.progression;
  const historyLevel = progression?.advancementSelections.find(({ kind }) => kind === "multiclass")?.level
    ?? progression?.history.find(({ advances }) => advances?.some(({ kind }) => kind === "multiclass"))?.level;
  const level = historyLevel ?? Number(getStanceValues(character, feature)[stanceAcquisitionField]);
  return Number.isInteger(level) && level >= 2 && level <= character.identity.level ? level : undefined;
}

function levelSlot(level: number): StanceSlot {
  return { id: `stance.level.${level}`, label: `Postura do nível ${level}`, tier: getCharacterTier(level) };
}

export function getStanceHistorySlots(acquiredAt: number, level: number): StanceSlot[] {
  return [...initialSlots, ...Array.from({ length: Math.max(0, level - acquiredAt) }, (_, index) => levelSlot(acquiredAt + index + 1))];
}

export function getProgressionStanceSlots(character: Character, catalog: Catalog, multiclass?: CharacterMulticlass) {
  const feature = getStanceFeature(character, catalog, multiclass);
  if (!feature) return undefined;
  const existing = getStanceFeature(character, catalog);
  return { feature, slots: existing ? [levelSlot(character.identity.level + 1)] : initialSlots, initial: !existing };
}

export function hasPendingStanceHistory(character: Character, feature: FeatureDefinition): boolean {
  const acquiredAt = getStanceAcquisitionLevel(character, feature);
  if (acquiredAt === undefined) return true;
  const values = getStanceValues(character, feature);
  return getStanceHistorySlots(acquiredAt, character.identity.level).some(({ id }) => !values[id]);
}

export function validateStanceSlots(feature: FeatureDefinition, slots: StanceSlot[], requested: Record<string, string>, known: Record<string, string> = {}): string | undefined {
  const ids = getKnownStanceIds(known, slots);
  for (const { id, label, tier } of slots) {
    const chosen = feature.martialStances?.find((stance) => stance.id === requested[id] && stance.tier <= tier);
    if (!chosen) return `Escolha uma opção válida para “${label}”.`;
    if (ids.has(chosen.id)) return "Escolha posturas diferentes das que a personagem já conhece.";
    ids.add(chosen.id);
  }
}

export function validateInitialStances(feature: FeatureDefinition, values: Record<string, string>): string | undefined {
  return feature.martialStances?.length ? validateStanceSlots(feature, initialSlots, values) : undefined;
}

export function storeStanceChoices(character: Character, feature: FeatureDefinition, values: Record<string, string>): Character {
  const selections = character.definitionSelections ?? [];
  return { ...character, definitionSelections: [
    ...selections.filter(({ sourceDefinitionId }) => sourceDefinitionId !== feature.id),
    { sourceDefinitionId: feature.id, values: { ...getStanceValues(character, feature), ...values } }
  ] };
}
