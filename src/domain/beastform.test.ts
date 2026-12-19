import { describe, expect, it } from "vitest";
import { validatePackBundle } from "../features/packs/packValidation";
import { resolveCharacterSheet } from "../features/player/sheetModifiers";
import { activateBeastform, endBeastform, normalizeBeastform, resolveActiveBeastform } from "./beastform";
import { createCatalog } from "./catalog";
import { demoCharacter } from "./demoCharacter";
import type { BeastformOption, Character, CharacterActiveBeastform, ClassDefinition, Definition, FeatureDefinition } from "./types";

const manifest = { id: "test-pack", name: "Pack de teste", version: "1.0.0", description: "Validação declarativa." };
const primaryClass: ClassDefinition = {
  id: "class.test.shape", type: "class", packId: manifest.id, name: "Druida de teste", summary: "Ficha sintética.",
  startingEvasion: 10, startingHitPoints: 6, domainIds: ["domain.one", "domain.two"], subclassIds: ["subclass.one", "subclass.two"],
  featureIds: ["feature.test.shape", "feature.test.ward"], hopeFeatureId: "feature.test.evolve"
};
type FixedForm = Extract<BeastformOption, { kind: "fixed" }>;
const levelOne: FixedForm = {
  id: "shape.one", name: "Forma inicial", kind: "fixed", tier: 1, summary: "Forma sintética.",
  attributeId: "dex", attributeBonus: 1, evasionBonus: 2, thresholdBonus: 2,
  attack: { attributeId: "for", range: "corpo-a-corpo", damage: "d6+2", damageType: "fisico" },
  advantages: ["Perseguir.", "Explorar."], advantageIds: ["chase", "explore"],
  features: [
    { id: "track", name: "Rastrear", summary: "Texto de consulta.", thresholdBonus: 2 },
    { id: "sneak", name: "Esgueirar", summary: "Texto de consulta." }
  ]
};
const upgradedBase: FixedForm = {
  ...levelOne, id: "shape.two", name: "Forma intermediária", tier: 2,
  advantages: ["Nadar.", "Contornar."], advantageIds: ["swim", "bypass"],
  features: [{ id: "dive", name: "Mergulhar", summary: "Texto de consulta." }]
};
const advancedBase: FixedForm = {
  ...levelOne, id: "shape.three", name: "Forma avançada", tier: 3,
  advantages: ["Decolar.", "Planar."], advantageIds: ["takeoff", "glide"],
  features: [{ id: "scout", name: "Observar", summary: "Texto de consulta." }]
};
const compositions: BeastformOption[] = [
  { id: "shape.legendary", kind: "composite", name: "Fera Lendária", tier: 3, summary: "Aprimoramento.",
    composition: { kind: "upgrade", maxBaseTier: 1, damageBonus: 6, attackAttributeBonus: 1, evasionBonus: 2 } },
  { id: "shape.mythic", kind: "composite", name: "Fera Mítica", tier: 4, summary: "Aprimoramento.",
    composition: { kind: "upgrade", maxBaseTier: 2, damageBonus: 9, attackAttributeBonus: 2, evasionBonus: 3, increaseDamageDie: true } },
  { id: "shape.hybrid-legendary", kind: "composite", name: "Híbrido Lendário", tier: 3, summary: "Híbrido.",
    composition: { kind: "hybrid", maxBaseTier: 2, baseCount: 2, advantageCount: 4, featureCount: 2, extraStress: 1,
      profile: { attributeId: "for", attributeBonus: 2, evasionBonus: 3, attack: { ...levelOne.attack, damage: "d10+8" } } } },
  { id: "shape.hybrid-mythic", kind: "composite", name: "Híbrido Mítico", tier: 4, summary: "Híbrido.",
    composition: { kind: "hybrid", maxBaseTier: 3, baseCount: 3, advantageCount: 5, featureCount: 3, extraStress: 2,
      profile: { attributeId: "for", attributeBonus: 3, evasionBonus: 2, attack: { ...levelOne.attack, damage: "d12+10" } } } }
];
const forms: BeastformOption[] = [
  levelOne,
  upgradedBase,
  advancedBase,
  { ...levelOne, id: "shape.four", name: "Forma suprema", tier: 4 },
  { id: "shape.composite", name: "Forma composta", tier: 1, kind: "composite", summary: "Composição futura." },
  ...compositions
];
const evolve: FeatureDefinition = {
  id: primaryClass.hopeFeatureId, type: "feature", packId: manifest.id, name: "Evolução", summary: "Esperança para evoluir.",
  sourceType: "class", sourceId: primaryClass.id, tier: "hope", hopeCost: 3
};
const shape: FeatureDefinition = {
  id: primaryClass.featureIds[0], type: "feature", packId: manifest.id, name: "Forma Bestial", summary: "Mude de forma.",
  sourceType: "class", sourceId: primaryClass.id, tier: "class", beastform: { forms, evolutionFeatureId: evolve.id }
};
const ward: FeatureDefinition = {
  ...shape, id: "feature.test.ward", name: "Proteção prévia", beastform: undefined,
  activation: { label: "Ativar proteção", costs: [], endsOn: ["scene-end"], modifiers: [{ kind: "defense", fields: ["evasion"], amount: 1 }] }
};
const equippedArmor: Definition = {
  id: "item.test.armor", type: "item", packId: manifest.id, name: "Armadura de teste", summary: "Teste.",
  category: "armadura", weight: 0, combatModifiers: { armor: 2, minor: 4, major: 8 }
};
const catalog = createCatalog([], [primaryClass, evolve, shape, ward, equippedArmor]);

function druid(level = 1): Character {
  const character = structuredClone(demoCharacter);
  character.id = "character.test.shape";
  character.identity = { ...character.identity, level, className: primaryClass.name, primaryClassId: primaryClass.id, primarySubclassId: undefined };
  character.attributes = character.attributes.map((attribute) => ({ ...attribute, value: 1, baseValue: 1 }));
  character.defense = { evasion: 10, armor: 0, minor: 0, major: 0 };
  character.resources = character.resources.map((resource) => {
    if (resource.id === "hp") return { ...resource, value: 5, max: 6 };
    if (resource.id === "hope") return { ...resource, value: 2, max: 6 };
    if (resource.id === "armor-slots") return { ...resource, value: 1, max: 2 };
    return resource;
  });
  character.inventory.entries = [{ id: "inventory.test.armor", definitionId: equippedArmor.id, quantity: 1, equipped: true, armorSlotsMarked: 1 }];
  character.deck = { activeCardIds: [], learnedCardIds: [] };
  return character;
}

const request = { featureId: shape.id, formId: levelOne.id };
const resource = (character: Character, id: string) => character.resources.find((entry) => entry.id === id)!;

const legendaryHybrid: CharacterActiveBeastform = {
  featureId: shape.id, formId: "shape.hybrid-legendary",
  composition: { baseFormIds: [levelOne.id, upgradedBase.id],
    advantageIds: ["shape.one:chase", "shape.one:explore", "shape.two:swim", "shape.two:bypass"],
    featureIds: ["shape.one:track", "shape.two:dive"] }
};
const mythicHybrid: CharacterActiveBeastform = {
  ...legendaryHybrid, formId: "shape.hybrid-mythic",
  composition: { baseFormIds: [levelOne.id, upgradedBase.id, advancedBase.id],
    advantageIds: [...legendaryHybrid.composition!.advantageIds!, "shape.three:takeoff"],
    featureIds: [...legendaryHybrid.composition!.featureIds!, "shape.three:scout"] }
};
const nestedMythicHybrid: CharacterActiveBeastform = {
  featureId: shape.id, formId: "shape.hybrid-mythic",
  composition: {
    baseFormIds: ["shape.legendary", "shape.hybrid-legendary", advancedBase.id],
    advantageIds: ["shape.legendary:chase", "shape.legendary:explore", "shape.hybrid-legendary:swim",
      "shape.hybrid-legendary:bypass", "shape.three:takeoff"],
    featureIds: ["shape.legendary:track", "shape.hybrid-legendary:dive", "shape.three:scout"],
    baseCompositions: {
      "shape.legendary": { baseFormIds: [levelOne.id] },
      "shape.hybrid-legendary": legendaryHybrid.composition!
    }
  }
};

function activate(character: Character, options: CharacterActiveBeastform = request, activeCatalog = catalog): Character {
  const result = activateBeastform(character, activeCatalog, options);
  if (!("character" in result) || !result.character) throw new Error(`Ativação rejeitada: ${result.error}`);
  return result.character;
}

describe("Forma Bestial", () => {
  it.each([[1, 1], [2, 2], [4, 2], [5, 3], [7, 3], [8, 4], [10, 4]] as const)("respeita o limite ao chegar ao nível %i (Tier %i)", (level, tier) => {
    for (const form of forms.filter(({ kind }) => kind === "fixed")) {
      const result = activateBeastform(druid(level), catalog, { featureId: shape.id, formId: form.id });
      if (form.tier <= tier) expect(result).toHaveProperty("character.activeBeastform.formId", form.id);
      else expect(result).toHaveProperty("error");
    }
  });

  it("exige a Feature de classe e impede ativação de forma sem regras de composição ou desconhecida", () => {
    const character = druid();
    const nonDruid = { ...character, identity: { ...character.identity, primaryClassId: undefined } };
    const cases = [
      activateBeastform(nonDruid, catalog, request),
      activateBeastform(character, catalog, { ...request, featureId: "feature.invalid" }),
      activateBeastform(character, catalog, { ...request, formId: "shape.composite" }),
      activateBeastform(character, catalog, { ...request, formId: "shape.unknown" })
    ];
    for (const result of cases) expect(result).toHaveProperty("error");
    expect(resource(character, "stress").value).toBe(0);
    expect(character.activeBeastform).toBeUndefined();
  });

  it("marca Estresse uma vez e bloqueia quando a trilha já está cheia", () => {
    const original = druid();
    const active = activate(original);
    expect(resource(original, "stress").value).toBe(0);
    expect(resource(active, "stress").value).toBe(1);
    expect(resource(active, "hope").value).toBe(2);

    const full = druid();
    resource(full, "stress").value = resource(full, "stress").max;
    expect(activateBeastform(full, catalog, request)).toHaveProperty("error");
    expect(resource(full, "hp").value).toBe(5);
    expect(full.activeBeastform).toBeUndefined();
  });

  it("Evolução gasta três Esperanças e soma +1 ao atributo escolhido", () => {
    const original = druid(5);
    resource(original, "stress").value = resource(original, "stress").max;
    const evolved = activate(original, { ...request, evolvedAttributeId: "dex" });
    expect(resource(evolved, "hope").value).toBe(5);
    expect(resource(evolved, "stress").value).toBe(resource(original, "stress").max);
    expect(evolved.activeBeastform?.evolvedAttributeId).toBe("dex");
    expect(resolveCharacterSheet(evolved, catalog).attributes.find(({ id }) => id === "dex")?.value).toBe(3);
    expect(resource(original, "hope").value).toBe(2);

    const insufficient = druid(5);
    resource(insufficient, "hope").value = 4;
    expect(activateBeastform(insufficient, catalog, { ...request, evolvedAttributeId: "int" })).toHaveProperty("error");
    expect(resource(insufficient, "hope").value).toBe(4);
    expect(activateBeastform(original, createCatalog([], [primaryClass, shape]), { ...request, evolvedAttributeId: "int" })).toHaveProperty("error");
  });

  it("libera a forma obtida pela multiclasse sem conceder Evolução", () => {
    const multiclass = druid(5);
    multiclass.identity.primaryClassId = demoCharacter.identity.primaryClassId;
    multiclass.progression!.multiclass = {
      classId: primaryClass.id, className: primaryClass.name,
      domainId: "domain.one", domainName: "Domínio de teste",
      featureId: shape.id, featureName: shape.name,
      subclassId: "subclass.one", subclassName: "Subclasse de teste",
      foundationFeatureId: "feature.test.base", foundationFeatureName: "Fundação de teste"
    };
    expect(activateBeastform(multiclass, catalog, { ...request, evolvedAttributeId: "int" })).toHaveProperty("error");
    expect(activateBeastform(multiclass, catalog, request)).toHaveProperty("character.activeBeastform.formId", levelOne.id);
  });

  it("bloqueia nova ativação enquanto a ficha já está transformada", () => {
    const active = activate(druid(2));
    expect(activateBeastform(active, catalog, { ...request, formId: "shape.two" })).toHaveProperty("error");
    expect(active.activeBeastform?.formId).toBe(levelOne.id);
    expect(resource(active, "stress").value).toBe(1);
  });

  it("encerra a forma apenas no último PV e impede reativação com a trilha cheia", () => {
    const active = activate(druid());
    expect(normalizeBeastform(active).activeBeastform).toEqual(active.activeBeastform);
    resource(active, "hp").value = 6;
    const normalized = normalizeBeastform(active);
    expect(normalized.activeBeastform).toBeUndefined();
    expect(resource(normalized, "hp").value).toBe(6);
    expect(resource(normalized, "stress").value).toBe(1);
    expect(activateBeastform(normalized, catalog, request)).toHaveProperty("error");
  });

  it("projeta os bônus sem duplicá-los nem mover as marcas de Armadura ao encerrar", () => {
    const protectedDruid = druid();
    protectedDruid.activeFeatureEffects = [{ featureId: ward.id, activatedAt: "2026-08-23T00:00:00.000Z" }];
    const original = resolveCharacterSheet(protectedDruid, catalog);
    expect(original.defense.evasion).toBe(11);
    const active = resolveCharacterSheet(activate(original.character), catalog);
    expect(active.attributes.find(({ id }) => id === "dex")?.value).toBe(2);
    expect(active.character.attributes.find(({ id }) => id === "dex")?.value).toBe(1);
    expect(active.defense.evasion).toBe(original.defense.evasion + 2);
    expect(active.defense.minor).toBe(original.defense.minor + 2);
    expect(active.defense.major).toBe(original.defense.major + 2);
    expect(active.character.defense).toEqual(original.character.defense);
    expect(resolveCharacterSheet(active.character, catalog).defense).toEqual(active.defense);
    expect(resource(active.character, "armor-slots").value).toBe(1);
    const ended = resolveCharacterSheet(endBeastform(active.character), catalog);
    expect(ended.defense).toEqual(original.defense);
    expect(resource(ended.character, "armor-slots").value).toBe(1);
    expect(resource(ended.character, "stress").value).toBe(1);
    expect(ended.character.activeFeatureEffects).toEqual(protectedDruid.activeFeatureEffects);
    expect(ended.character.activeBeastform).toBeUndefined();
  });

  it("preserva a referência se o Pack estiver ausente e recupera a forma ao reinstalar", () => {
    const active = activate(druid());
    const absent = createCatalog([], [equippedArmor]);
    const reload = structuredClone(active);
    expect(resolveActiveBeastform(reload, catalog)).toMatchObject({ available: true, form: { id: levelOne.id } });
    expect(resolveActiveBeastform(reload, absent)).toMatchObject({ available: false });
    const unavailable = resolveCharacterSheet(reload, absent);
    expect(unavailable.defense.evasion).toBe(10);
    expect(unavailable.attributes.find(({ id }) => id === "dex")?.value).toBe(1);
    expect(unavailable.character.activeBeastform).toEqual(active.activeBeastform);
    expect(resolveCharacterSheet(unavailable.character, catalog).defense.evasion).toBe(12);
  });

  it("mantém fichas legadas e remove apenas dados inválidos ou não reconhecidos do estado", () => {
    const legacy = druid();
    expect(normalizeBeastform(legacy)).toBe(legacy);

    const invalid = { ...legacy, activeBeastform: { ...request, evolvedAttributeId: "unknown" } } as unknown as Character;
    expect(normalizeBeastform(invalid)).toEqual(legacy);

    const withUnexpectedField = { ...legacy, activeBeastform: { ...request, unexpected: true } };
    expect(normalizeBeastform(withUnexpectedField)).toEqual({ ...legacy, activeBeastform: request });
  });
});

describe("composição de Forma Bestial", () => {
  it("herda benefícios configurados de duas formas compostas sem herdar perfil ou custo", () => {
    const original = druid(8);
    const active = activate(original, nestedMythicHybrid);
    expect(active.activeBeastform).toEqual(nestedMythicHybrid);
    expect(resource(active, "stress").value).toBe(3);
    expect(resource(active, "hope").value).toBe(resource(original, "hope").value);
    const resolved = resolveActiveBeastform(active, catalog);
    expect(resolved).toMatchObject({ available: true, form: {
      attributeId: "for", attributeBonus: 3, evasionBonus: 2, attack: { ...levelOne.attack, damage: "d12+10" },
      thresholdBonus: 2
    } });
    expect(resolved?.form?.advantages).toEqual(expect.arrayContaining(["Perseguir.", "Explorar.", "Nadar.", "Contornar.", "Decolar."]));
    expect(resolved?.form?.features.map(({ name }) => name)).toEqual(expect.arrayContaining(["Rastrear", "Mergulhar", "Observar"]));
    const evolution = activate(original, { ...nestedMythicHybrid, evolvedAttributeId: "dex" });
    expect(resource(evolution, "stress").value).toBe(2);
    expect(resource(evolution, "hope").value).toBe(5);
  });

  it("rejeita fonte composta incompleta, órfã, duplicada ou que criaria outra camada", () => {
    const original = druid(8);
    const composition = nestedMythicHybrid.composition!;
    const bySource = composition.baseCompositions!;
    const rejected = [
      { ...composition, baseCompositions: { "shape.legendary": bySource["shape.legendary"] } },
      { ...composition, baseCompositions: { ...bySource, "shape.not-selected": { baseFormIds: [levelOne.id] } } },
      { ...composition, baseCompositions: { ...bySource, "shape.legendary": { baseFormIds: ["shape.hybrid-legendary"] } } },
      { ...composition, baseCompositions: { ...bySource, "shape.hybrid-legendary": { ...bySource["shape.hybrid-legendary"], baseFormIds: [levelOne.id, levelOne.id] } } },
      { ...composition, advantageIds: [...composition.advantageIds!.slice(1), "shape.legendary:invented"] },
      { ...composition, featureIds: ["shape.legendary:track", "shape.hybrid-legendary:track", "shape.three:scout"] }
    ];
    for (const invalid of rejected) expect(activateBeastform(original, catalog,
      { ...nestedMythicHybrid, composition: invalid } as CharacterActiveBeastform)).toHaveProperty("error");
    expect(original.activeBeastform).toBeUndefined();
    expect(resource(original, "stress").value).toBe(0);
  });

  it("mantém as referências aninhadas e suspende efeitos se qualquer fonte desaparecer", () => {
    const active = activate(druid(8), nestedMythicHybrid);
    const reloaded = normalizeBeastform(structuredClone(active));
    expect(reloaded.activeBeastform).toEqual(nestedMythicHybrid);
    const withMissingSource = createCatalog([], [primaryClass, evolve, equippedArmor, {
      ...shape, beastform: { ...shape.beastform!, forms: forms.filter(({ id }) => id !== "shape.legendary") }
    }]);
    for (const changedCatalog of [createCatalog([], [equippedArmor]), withMissingSource]) {
      expect(resolveActiveBeastform(reloaded, changedCatalog)).toMatchObject({ available: false, state: nestedMythicHybrid });
      const sheet = resolveCharacterSheet(reloaded, changedCatalog);
      expect(sheet.defense.evasion).toBe(10);
      expect(sheet.character.activeBeastform).toEqual(nestedMythicHybrid);
      expect(resolveCharacterSheet(sheet.character, catalog).defense.evasion).toBe(12);
    }
  });

  it.each([
    { formId: "shape.legendary", level: 5, base: levelOne, damage: "d6+8", attackBonus: 1, evasion: 4 },
    { formId: "shape.mythic", level: 8, base: upgradedBase, damage: "d8+11", attackBonus: 2, evasion: 5 }
  ])("conserva o perfil da base e soma os bônus da $formId", ({ formId, level, base, damage, attackBonus, evasion }) => {
    const selection = { featureId: shape.id, formId, composition: { baseFormIds: [base.id] } };
    const initial = druid(level);
    const active = activate(initial, selection);
    expect(active.activeBeastform).toEqual(selection);
    expect(resource(active, "stress").value).toBe(1);
    expect(resolveActiveBeastform(active, catalog)).toMatchObject({ available: true, form: {
      id: formId, attributeId: base.attributeId, attributeBonus: base.attributeBonus, evasionBonus: evasion,
      attack: { ...base.attack, damage }, advantages: base.advantages, features: base.features
    } });
    const sheet = resolveCharacterSheet(active, catalog);
    expect(sheet.attributes.find(({ id }) => id === "dex")?.value).toBe(2);
    expect(sheet.attributes.find(({ id }) => id === "for")?.value).toBe(1 + attackBonus);
    expect(sheet.defense.evasion).toBe(resolveCharacterSheet(initial, catalog).defense.evasion + evasion);
    expect(activateBeastform(druid(level - 1), catalog, selection)).toHaveProperty("error");
    expect(activateBeastform(initial, catalog, { ...selection, composition: { baseFormIds: [advancedBase.id] } })).toHaveProperty("error");
  });

  it.each([
    { selection: legendaryHybrid, level: 5, damage: "d10+8", stress: 2, attribute: 2, evasion: 3, advantages: 4, features: 2 },
    { selection: mythicHybrid, level: 8, damage: "d12+10", stress: 3, attribute: 3, evasion: 2, advantages: 5, features: 3 }
  ])("ativa $selection.formId com o perfil próprio e as escolhas herdadas", ({ selection, level, damage, stress, attribute, evasion, advantages, features }) => {
    const initial = druid(level);
    const active = activate(initial, selection);
    expect(active.activeBeastform).toEqual(selection);
    expect(resource(active, "stress").value).toBe(stress);
    expect(resource(initial, "stress").value).toBe(0);
    const resolved = resolveActiveBeastform(active, catalog);
    expect(resolved).toMatchObject({ available: true, form: {
      attributeId: "for", attributeBonus: attribute, evasionBonus: evasion, attack: { ...levelOne.attack, damage }
    } });
    expect(resolved?.form?.advantages).toHaveLength(advantages);
    expect(resolved?.form?.features).toHaveLength(features);
    const sheet = resolveCharacterSheet(active, catalog);
    const initialSheet = resolveCharacterSheet(initial, catalog);
    expect(sheet.defense.minor).toBe(initialSheet.defense.minor + 2);
    expect(sheet.defense.major).toBe(initialSheet.defense.major + 2);
    expect(sheet.attributes.find(({ id }) => id === "dex")?.value).toBe(1);
    expect(activateBeastform(druid(level - 1), catalog, selection)).toHaveProperty("error");
  });

  it("não aplica o bônus de uma Feature da base que não foi escolhida", () => {
    const selection = { ...legendaryHybrid, composition: { ...legendaryHybrid.composition!, featureIds: ["shape.one:sneak", "shape.two:dive"] } };
    const original = druid(5);
    const active = activate(original, selection);
    expect(resolveActiveBeastform(active, catalog)?.form?.features.map(({ name }) => name)).toEqual(["Esgueirar", "Mergulhar"]);
    expect(resolveCharacterSheet(active, catalog).defense.minor).toBe(resolveCharacterSheet(original, catalog).defense.minor);
  });

  it("rejeita sobreposições, quantidade incorreta, origem inválida e base composta ou acima do limite", () => {
    const original = druid(8);
    const composition = legendaryHybrid.composition!;
    for (const patch of [
      { baseFormIds: [levelOne.id] },
      { baseFormIds: [levelOne.id, levelOne.id] },
      { baseFormIds: [levelOne.id, advancedBase.id] },
      { baseFormIds: [levelOne.id, "shape.legendary"] },
      { advantageIds: composition.advantageIds!.slice(1) },
      { advantageIds: [...composition.advantageIds!, "shape.two:swim"] },
      { advantageIds: [...composition.advantageIds!.slice(1), composition.advantageIds![1]] },
      { featureIds: ["shape.one:track"] },
      { featureIds: ["shape.one:track", "shape.one:track"] },
      { featureIds: ["shape.one:track", "shape.three:scout"] }
    ]) {
      expect(activateBeastform(original, catalog, { ...legendaryHybrid, composition: { ...composition, ...patch } })).toHaveProperty("error");
    }
    expect(activateBeastform(original, catalog, { ...legendaryHybrid, composition: undefined })).toHaveProperty("error");
    expect(original.activeBeastform).toBeUndefined();
    expect(resource(original, "stress").value).toBe(0);
  });

  it("em Evolução gasta Esperança e apenas o Estresse extra em uma operação", () => {
    const original = druid(8);
    const selection = { ...mythicHybrid, evolvedAttributeId: "for" } as const;
    const active = activate(original, selection);
    expect(resource(active, "hope").value).toBe(5);
    expect(resource(active, "stress").value).toBe(2);
    expect(resolveCharacterSheet(active, catalog).attributes.find(({ id }) => id === "for")?.value).toBe(5);

    const stress = resource(original, "stress");
    stress.value = stress.max - 1;
    expect(activateBeastform(original, catalog, selection)).toHaveProperty("error");
    expect(resource(original, "hope").value).toBe(2);
    expect(stress.value).toBe(stress.max - 1);
    expect(original.activeBeastform).toBeUndefined();
  });

  it("reabre com as escolhas e suspende os bônus se um conteúdo for removido", () => {
    const active = activate(druid(8), mythicHybrid);
    const reload = normalizeBeastform(structuredClone(active));
    expect(reload.activeBeastform).toEqual(mythicHybrid);
    const noPack = createCatalog([], [equippedArmor]);
    const unresolved = resolveCharacterSheet(reload, noPack);
    expect(unresolved.character.activeBeastform).toEqual(mythicHybrid);
    expect(unresolved.defense.evasion).toBe(10);
    expect(resolveCharacterSheet(unresolved.character, catalog).defense.evasion).toBe(12);
    resource(reload, "hp").value = resource(reload, "hp").max;
    expect(normalizeBeastform(reload).activeBeastform).toBeUndefined();
    expect(resource(reload, "stress").value).toBe(3);
  });
});

describe("Pack com Formas Bestiais", () => {
  const validate = (definition: Record<string, unknown> = shape, definitions: Definition[] = [primaryClass, evolve]) =>
    validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [...definitions, definition] });

  it("aceita perfis fixos e compostos, com e sem vínculo de Evolução", () => {
    expect(validate().definitions.find(({ id }) => id === shape.id)).toMatchObject({ beastform: shape.beastform });
    expect(validate({ ...shape, beastform: { forms } }, [primaryClass]).definitions).toHaveLength(2);
    expect(validate({ ...shape, beastform: undefined }).definitions).toHaveLength(3);
  });

  it.each([
    { forms: [] },
    { forms: [levelOne, levelOne] },
    { forms: [{ ...levelOne, tier: 5 }] },
    { forms: [{ ...levelOne, kind: "unknown" }] },
    { forms: [{ ...levelOne, attributeId: "strength" }] },
    { forms: [{ ...levelOne, attributeBonus: 1.5 }] },
    { forms: [{ ...levelOne, thresholdBonus: "2" }] },
    { forms: [{ ...levelOne, attack: { ...levelOne.attack, range: "global" } }] },
    { forms: [{ ...levelOne, attack: { ...levelOne.attack, damageType: "indefinido" } }] },
    { forms: [{ ...levelOne, advantages: [4] }] },
    { forms: [{ ...levelOne, features: [{ name: "Sem descrição" }] }] },
    { forms, evolutionFeatureId: "feature.invalid" }
  ])("rejeita metadados inválidos: %j", (beastform) => {
    expect(() => validate({ ...shape, beastform })).toThrow(/Forma[s]? Bestia/i);
  });

  it("rejeita catálogo de outro tipo de Feature ou sem vínculo de classe", () => {
    expect(() => validate({ ...shape, sourceType: "subclass", tier: "foundation" })).toThrow(/catálogo de Formas Bestiais inválido/i);
    expect(() => validate(shape, [{ ...primaryClass, featureIds: [] }, evolve])).toThrow(/referências inválidas/i);
    expect(() => validate(shape, [primaryClass, { ...evolve, sourceId: "class.other" }])).toThrow(/referências inválidas/i);
  });

  it("valida os perfis de composição e os identificadores dos benefícios da base", () => {
    const upgrade = compositions[0];
    const hybrid = compositions[2];
    if (upgrade.kind !== "composite" || upgrade.composition?.kind !== "upgrade"
      || hybrid.kind !== "composite" || hybrid.composition?.kind !== "hybrid") throw new Error("Fixtures de composição inválidas.");
    const malformed = [
      { ...levelOne, advantageIds: ["chase"] },
      { ...levelOne, advantageIds: ["chase", "chase"] },
      { ...levelOne, features: [...levelOne.features, levelOne.features[0]] },
      { ...upgrade, composition: { ...upgrade.composition, maxBaseTier: 5 } },
      { ...upgrade, composition: { ...upgrade.composition, attackAttributeBonus: 0.5 } },
      { ...hybrid, composition: { ...hybrid.composition, baseCount: 0 } },
      { ...hybrid, composition: { ...hybrid.composition, baseCount: Number.MAX_SAFE_INTEGER } },
      { ...hybrid, composition: { ...hybrid.composition, extraStress: -1 } },
      { ...hybrid, composition: { ...hybrid.composition, profile: { ...hybrid.composition.profile, attributeId: "strength" } } }
    ];
    for (const invalid of malformed) {
      const invalidForms = forms.map((form) => form.id === invalid.id ? invalid : form);
      expect(() => validate({ ...shape, beastform: { ...shape.beastform, forms: invalidForms } })).toThrow(/Forma[s]? Bestia/i);
    }
  });

  it("rejeita catálogo quando o total de benefícios existe mas nenhuma combinação de duas bases pode oferecê-lo", () => {
    const hybrid = compositions[2];
    if (hybrid.kind !== "composite" || hybrid.composition?.kind !== "hybrid") throw new Error("Fixture de híbrido inválida.");
    const restrictedForms = [levelOne, upgradedBase, { ...advancedBase, tier: 2 },
      { ...hybrid, composition: { ...hybrid.composition, advantageCount: 5 } }];
    expect(() => validate({ ...shape, beastform: { ...shape.beastform, forms: restrictedForms } })).toThrow(/Forma[s]? Bestia/i);
  });
});
