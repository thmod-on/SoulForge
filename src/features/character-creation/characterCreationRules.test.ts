import { describe, expect, it } from "vitest";
import { createCatalog } from "../../domain/catalog";
import type { AncestryDefinition, CardDefinition, ClassDefinition, CommunityDefinition, FeatureDefinition, SubclassDefinition } from "../../domain/types";
import { buildCharacterFromDraft, getStartingDomainCardCount } from "./characterCreationRules";

const packId = "pack.test";
const ancestry: AncestryDefinition = { id: "ancestry.test", type: "ancestry", packId, name: "Humano", summary: "", topFeatureId: "feature.ancestry.top", bottomFeatureId: "feature.ancestry.bottom" };
const topFeature: FeatureDefinition = { id: "feature.ancestry.top", type: "feature", packId, name: "Adaptável", summary: "", sourceType: "ancestry", sourceId: ancestry.id, tier: "top" };
const bottomFeature: FeatureDefinition = { id: "feature.ancestry.bottom", type: "feature", packId, name: "Persistente", summary: "", sourceType: "ancestry", sourceId: ancestry.id, tier: "bottom", sheetModifiers: [{ kind: "resource-max", resourceId: "stress", amount: 1 }] };
const community: CommunityDefinition = { id: "community.test", type: "community", packId, name: "Vila", summary: "", adjectives: [], featureId: "feature.community" };
const communityFeature: FeatureDefinition = { id: "feature.community", type: "feature", packId, name: "Entre vizinhos", summary: "", sourceType: "community", sourceId: community.id, tier: "community" };
const characterClass: ClassDefinition = { id: "class.test", type: "class", packId, name: "Guardião", summary: "", domainIds: ["domain.one", "domain.two"], startingEvasion: 10, startingHitPoints: 6, featureIds: ["feature.class.choice"], hopeFeatureId: "feature.hope", subclassIds: ["subclass.test", "subclass.other"] };
const subclass: SubclassDefinition = { id: "subclass.test", type: "subclass", packId, name: "Defensor", summary: "", classId: characterClass.id, foundationFeatureIds: [], specializationFeatureIds: [], masteryFeatureIds: [] };
const hopeFeature: FeatureDefinition = { id: "feature.hope", type: "feature", packId, name: "Esperança", summary: "", sourceType: "class", sourceId: characterClass.id, tier: "hope" };
const classChoiceFeature: FeatureDefinition = { id: "feature.class.choice", type: "feature", packId, name: "Escolha", summary: "", sourceType: "class", sourceId: characterClass.id, tier: "class", characterFields: [{ id: "name", kind: "text", label: "Nome", required: true }] };
const cards: CardDefinition[] = ["one", "two"].map((id) => ({ id: `card.${id}`, type: "card", packId, name: id, summary: "", domainId: "domain.one", tier: 1, cardType: "acao", effect: "" }));
const catalog = createCatalog([], [ancestry, topFeature, bottomFeature, community, communityFeature, characterClass, subclass, hopeFeature, classChoiceFeature, ...cards]);

describe("criação de personagem", () => {
  it("salva duas posturas distintas com a ficha nova e calcula a Evasão inicial", () => {
    const stance: FeatureDefinition = { id: "feature.test.stances", type: "feature", packId, name: "Posturas", summary: "", sourceType: "subclass", sourceId: subclass.id, tier: "foundation", martialStances: [
      { id: "first", name: "Primeira", tier: 1, description: "Descrição." },
      { id: "second", name: "Segunda", tier: 1, description: "Descrição." }
    ] };
    const weapon: FeatureDefinition = { ...classChoiceFeature, sheetModifiers: [{ kind: "defense", field: "evasion", amount: 1, condition: { kind: "no-active-weapons" } }] };
    const localCatalog = createCatalog([], [...catalog.definitions.filter(({ id }) => id !== subclass.id && id !== weapon.id), { ...subclass, foundationFeatureIds: [stance.id] }, stance, weapon]);
    const build = (second: string) => buildCharacterFromDraft({
      name: "Ficha nova", community: "", communityId: community.id, classId: characterClass.id, subclassId: subclass.id,
      ancestryIds: [ancestry.id], topFeatureId: topFeature.id, bottomFeatureId: bottomFeature.id,
      cardIds: cards.map(({ id }) => id), attributeValues: { dex: 2, for: 1, cha: 1, wil: 0, con: 0, int: -1 },
      experiences: [{ name: "A", description: "" }, { name: "B", description: "" }],
      definitionSelections: { [weapon.id]: { name: "Escolha" }, [stance.id]: { "stance.initial.1": "first", "stance.initial.2": second } }
    }, localCatalog);

    expect(build("first")).toBeInstanceOf(Error);
    const created = build("second");
    expect(created).toMatchObject({ defense: { evasion: 11 }, baseDefense: { evasion: 10 }, definitionSelections: expect.arrayContaining([{ sourceDefinitionId: stance.id, values: { "stance.initial.1": "first", "stance.initial.2": "second" } }]) });
  });

  it("inicia os recursos-base sem marcas, inclusive após aplicar bônus de ancestralidade", () => {
    const created = buildCharacterFromDraft({
      name: "Nova ficha", community: "", communityId: community.id, classId: characterClass.id, subclassId: subclass.id,
      ancestryIds: [ancestry.id], topFeatureId: topFeature.id, bottomFeatureId: bottomFeature.id,
      cardIds: cards.map((card) => card.id), attributeValues: { dex: 2, for: 1, cha: 1, wil: 0, con: 0, int: -1 }, experiences: [{ name: "Exploradora", description: "" }, { name: "Diplomata", description: "" }], definitionSelections: { [classChoiceFeature.id]: { name: "A Sentinela" } }
    }, catalog);

    expect(created).not.toBeInstanceOf(Error);
    if (created instanceof Error) return;
    expect(created.resources.find((resource) => resource.id === "hp")).toMatchObject({ value: 0, max: 6 });
    expect(created.resources.find((resource) => resource.id === "stress")).toMatchObject({ value: 0, max: 7 });
    expect(created.resources.find((resource) => resource.id === "hope")).toMatchObject({ value: 0, max: 6 });
    expect(created.definitionSelections).toEqual([{ sourceDefinitionId: classChoiceFeature.id, values: { name: "A Sentinela" } }]);
  });

  it("persiste comunidade local ou importada exclusivamente pelo ID e concede sua Feature", () => {
    const localFeature: FeatureDefinition = { ...communityFeature, id: "feature.community.local", packId: "local", sourceId: "community.local", name: "Entre locais" };
    const localCommunity: CommunityDefinition = { ...community, id: "community.local", packId: "local", name: "Vila local", featureId: localFeature.id };
    const localCatalog = createCatalog([], [ancestry, topFeature, bottomFeature, localCommunity, localFeature, characterClass, subclass, hopeFeature, classChoiceFeature, ...cards]);
    const build = (communityId: string) => buildCharacterFromDraft({
      name: "Nova ficha", community: "Vigília de Tristelo", communityId, classId: characterClass.id, subclassId: subclass.id,
      ancestryIds: [ancestry.id], topFeatureId: topFeature.id, bottomFeatureId: bottomFeature.id,
      cardIds: cards.map((card) => card.id), attributeValues: { dex: 2, for: 1, cha: 1, wil: 0, con: 0, int: -1 }, experiences: [{ name: "Exploradora", description: "" }, { name: "Diplomata", description: "" }], definitionSelections: { [classChoiceFeature.id]: { name: "A Sentinela" } }
    }, communityId === localCommunity.id ? localCatalog : catalog);

    const imported = build(community.id);
    const local = build(localCommunity.id);

    expect(imported).not.toBeInstanceOf(Error);
    expect(local).not.toBeInstanceOf(Error);
    if (imported instanceof Error || local instanceof Error) return;
    expect(imported.identity).toMatchObject({ primaryCommunityId: community.id, community: "Vigília de Tristelo" });
    expect(imported.skills).toContainEqual(expect.objectContaining({ id: communityFeature.id, source: "community" }));
    expect(local.identity).toMatchObject({ primaryCommunityId: localCommunity.id, community: "Vigília de Tristelo" });
    expect(local.skills).toContainEqual(expect.objectContaining({ id: localFeature.id, source: "community" }));
  });

  it("concede uma terceira carta inicial somente quando a Feature a declara", () => {
    const preparedFeature: FeatureDefinition = { id: "feature.subclass.prepared", type: "feature", packId, name: "Preparado", summary: "Carta adicional.", sourceType: "subclass", sourceId: "subclass.knowledge", tier: "foundation", startingDomainCardBonus: 1 };
    const knowledgeSubclass: SubclassDefinition = { ...subclass, id: "subclass.knowledge", foundationFeatureIds: [preparedFeature.id] };
    const extraCard: CardDefinition = { id: "card.three", type: "card", packId, name: "three", summary: "", domainId: "domain.one", tier: 1, cardType: "acao", effect: "" };
    const knowledgeCatalog = createCatalog([], [ancestry, topFeature, bottomFeature, community, communityFeature, characterClass, knowledgeSubclass, hopeFeature, classChoiceFeature, preparedFeature, ...cards, extraCard]);
    const draft = {
      name: "Maga preparada", community: "", communityId: community.id, classId: characterClass.id, subclassId: knowledgeSubclass.id,
      ancestryIds: [ancestry.id], topFeatureId: topFeature.id, bottomFeatureId: bottomFeature.id,
      cardIds: [...cards.map((card) => card.id), extraCard.id], attributeValues: { dex: 2, for: 1, cha: 1, wil: 0, con: 0, int: -1 }, experiences: [{ name: "Exploradora", description: "" }, { name: "Diplomata", description: "" }], definitionSelections: { [classChoiceFeature.id]: { name: "A Sentinela" } }
    };

    expect(getStartingDomainCardCount(subclass, catalog)).toBe(2);
    expect(getStartingDomainCardCount(knowledgeSubclass, knowledgeCatalog)).toBe(3);
    expect(buildCharacterFromDraft(draft, knowledgeCatalog)).not.toBeInstanceOf(Error);
    expect(buildCharacterFromDraft({ ...draft, cardIds: cards.map((card) => card.id) }, knowledgeCatalog)).toBeInstanceOf(Error);
  });
});
