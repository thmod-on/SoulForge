import { expect, it } from "vitest";
import { createCatalog } from "../../domain/catalog";
import { demoCharacter } from "../../domain/demoCharacter";
import type { CardDefinition, Character, ClassDefinition, FeatureDefinition, SubclassDefinition } from "../../domain/types";
import { getCreationCharacterFieldSources, validateCharacterFieldValues } from "../feature-fields/featureFields";
import { applyProgression, type ProgressionActionState } from "../progression/progressionActions";
import { getProgressionStanceSlots, getStanceAcquisitionLevel, getStanceHistorySlots, getStanceValues, storeStanceChoices, validateStanceSlots } from "./martialStances";

const feature: FeatureDefinition = {
  id: "feature.stances", type: "feature", packId: "test", sourceId: "subclass.stances", sourceType: "subclass", tier: "foundation", name: "Posturas", summary: "",
  martialStances: [
    { id: "one", name: "Uma", tier: 1, description: "Descrição." }, { id: "two", name: "Duas", tier: 1, description: "Descrição." },
    { id: "three", name: "Três", tier: 2, description: "Descrição." }, { id: "four", name: "Quatro", tier: 3, description: "Descrição." }
  ]
};
const baseClass: ClassDefinition = { id: "class.test", name: "Classe", type: "class", packId: "test", summary: "", domainIds: ["domain.test", "domain.other"], startingEvasion: 10, startingHitPoints: 6, featureIds: [], hopeFeatureId: "", subclassIds: [feature.sourceId, "other"] };
const subclass: SubclassDefinition = { id: feature.sourceId, name: "Subclasse", type: "subclass", packId: "test", summary: "", classId: baseClass.id, foundationFeatureIds: [feature.id], specializationFeatureIds: [], masteryFeatureIds: [] };
const card: CardDefinition = { id: "card.test", name: "Carta", type: "card", packId: "test", summary: "", domainId: "domain.test", tier: 1, cardType: "acao", effect: "" };
const catalog = createCatalog([], [feature, baseClass, subclass, card]);
const primary: Character = { ...demoCharacter, identity: { ...demoCharacter.identity, level: 1, primaryClassId: baseClass.id, primarySubclassId: subclass.id }, progression: undefined, deck: { activeCardIds: [], learnedCardIds: [] } };
const initial = { "stance.initial.1": "one", "stance.initial.2": "two" };

it("exige duas posturas iniciais distintas e de Tier 1 na etapa de classe", () => {
  const [source] = getCreationCharacterFieldSources(baseClass, subclass, catalog);
  expect(source.feature.characterFields?.map(({ id }) => id)).toEqual(Object.keys(initial));
  expect(validateCharacterFieldValues(source.feature, initial)).toBeUndefined();
  expect(validateCharacterFieldValues(source.feature, { ...initial, "stance.initial.2": "one" })).toMatch(/diferentes/);
  expect(validateCharacterFieldValues(source.feature, { ...initial, "stance.initial.2": "three" })).toMatch(/válida/);
});

it("salva a escolha de nível junto com a progressão e preserva as posturas iniciais", async () => {
  const state: ProgressionActionState = {
    character: storeStanceChoices(primary, feature, initial), progressionStep: "review", progressionCardId: card.id,
    progressionTierExperience: { name: "Veterano", description: "" },
    progressionDraft: [{ kind: "hp", tier: 2, label: "PV" }, { kind: "stress", tier: 2, label: "Estresse" }]
  };
  let saved: Character | undefined;
  const deps = { state, catalog, saveCharacter: async (character: Character) => { saved = character; } };
  expect(await applyProgression(deps)).toBeUndefined();
  expect(saved).toBeUndefined();
  state.progressionStanceChoices = { "stance.level.2": "four" };
  expect(await applyProgression(deps)).toBeUndefined();
  state.progressionStanceChoices = { "stance.level.2": "three" };
  expect(await applyProgression(deps)).toBe(saved);
  expect(getStanceValues(saved!, feature)).toEqual({ ...initial, "stance.level.2": "three" });
  expect(saved?.progression?.history.at(-1)?.choices).toContain("Posturas: Três");
});

it("usa o histórico de aquisição da Fundação e limita cada vaga retroativa pelo Tier da época", () => {
  const multiclass = { classId: baseClass.id, subclassId: subclass.id, foundationFeatureId: feature.id } as NonNullable<NonNullable<Character["progression"]>["multiclass"]>;
  const legacy: Character = {
    ...primary, identity: { ...primary.identity, primaryClassId: undefined, primarySubclassId: undefined, level: 8 },
    progression: { acquiredSubclassTiers: ["foundation"], attributeMarks: {}, multiclass, advancementSelections: [{ kind: "multiclass", level: 5, tier: 3 }], history: [] }
  };
  expect(getStanceAcquisitionLevel(legacy, feature)).toBe(5);
  expect(getStanceHistorySlots(5, 8).map(({ tier }) => tier)).toEqual([1, 1, 3, 3, 4]);
  const incoming = getProgressionStanceSlots({ ...legacy, progression: undefined }, catalog, multiclass);
  expect(incoming?.slots.map(({ tier }) => tier)).toEqual([1, 1]);
  expect(validateStanceSlots(feature, [{ id: "stance.level.6", label: "Postura", tier: 3 }], { "stance.level.6": "one" }, initial)).toMatch(/diferentes/);
});
