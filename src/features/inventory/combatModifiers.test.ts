import { describe, expect, it } from "vitest";
import { getEffectiveCombat, getArmorResource } from "./combatModifiers";
import type { Character, FeatureDefinition, ItemDefinition } from "../../domain/types";
import { createCatalog } from "../../domain/catalog";
import { resolveCharacterSheet } from "../player/sheetModifiers";
import { applyItemPersonalOverride } from "../items/itemPersonalOverrides";
import { applyRestMoves } from "../rest/restRules";
import { projectInventoryMove } from "./inventoryMovement";

const character: Character = {
  id: "character.test",
  identity: { name: "Teste", ancestry: "Humano", className: "Guardião", community: "Teste", level: 1, xp: 0, nextLevelXp: 10, quote: "" },
  attributes: [],
  defense: { evasion: 10, armor: 0, minor: 5, major: 10 },
  proficiency: 1,
  resources: [], skills: [], experiences: [], notes: [], deck: { activeCardIds: [], learnedCardIds: [] },
  inventory: { capacity: 10, compartments: [], entries: [{ definitionId: "item.armor", quantity: 1, compartmentId: "equipped" }, { definitionId: "item.ring", quantity: 1, compartmentId: "backpack" }] }
};

const armor: ItemDefinition = { id: "item.armor", type: "item", packId: "test", name: "Armadura", summary: "", category: "armadura", weight: 1, combatModifiers: { armor: 2, minor: 1, major: 2, evasion: -1 } };
const shield: ItemDefinition = { id: "item.shield", type: "item", packId: "test", name: "Escudo", summary: "", category: "equipamento", weight: 1, combatModifiers: { armor: 1 } };

describe("getEffectiveCombat", () => {
  it("aplica somente modificadores de itens equipados", () => {
    expect(getEffectiveCombat(character, (id) => id === armor.id ? armor : undefined).defense).toEqual({ evasion: 9, armor: 2, minor: 7, major: 13 });
  });

  it("combina limiares fixos, nível e atributo de Conjuração", () => {
    const robes: ItemDefinition = { id: "item.robes", type: "item", packId: "test", name: "Vestes", summary: "", category: "armadura", weight: 0, combatModifiers: { armor: 5, minor: 10, major: 31 }, derivedDefenseModifiers: [{ field: "minor", source: { kind: "spellcast-attribute" } }, { field: "major", source: { kind: "spellcast-attribute" } }] };
    const subclass = { id: "subclass.test", type: "subclass" as const, packId: "test", name: "Mago", summary: "", classId: "class.test", foundationFeatureIds: [], specializationFeatureIds: [], masteryFeatureIds: [], spellcastAttributeId: "int" as const };
    const levelFive: Character = { ...character, identity: { ...character.identity, level: 5, primarySubclassId: subclass.id }, attributes: [{ id: "int", label: "CON", value: 2 }], defense: { evasion: 10, armor: 0, minor: 0, major: 0 }, inventory: { ...character.inventory, entries: [{ definitionId: robes.id, quantity: 1, compartmentId: "equipped" }] } };
    expect(getEffectiveCombat(levelFive, (id) => id === robes.id ? robes : undefined, {}, createCatalog([], [subclass])).defense).toEqual({ evasion: 10, armor: 5, minor: 17, major: 38 });
  });

  it("não aplica parcela derivada de item guardado na mochila", () => {
    const charm: ItemDefinition = { id: "item.charm", type: "item", packId: "test", name: "Amuleto", summary: "", category: "equipamento", weight: 0, derivedDefenseModifiers: [{ field: "evasion", source: { kind: "character-level" } }] };
    const stored = { ...character, inventory: { ...character.inventory, entries: [{ definitionId: charm.id, quantity: 1, compartmentId: "backpack" }] } };
    expect(getEffectiveCombat(stored, () => charm).defense).toEqual({ evasion: 10, armor: 0, minor: 1, major: 2 });
  });

  it("usa nível e o dobro do nível nos limiares quando não há Armadura", () => {
    const levelFourCharacter = { ...character, identity: { ...character.identity, level: 4 }, inventory: { ...character.inventory, entries: [] } };
    expect(getEffectiveCombat(levelFourCharacter, () => undefined).defense).toEqual({ evasion: 10, armor: 0, minor: 4, major: 8 });
  });

  it("sincroniza os slots de Armadura com todos os itens equipados que concedem Armadura", () => {
    const characterWithArmorResource: Character = {
      ...character,
      resources: [{ id: "armor-slots", label: "Armadura", value: 0, max: 6, tone: "focus" }],
      inventory: { ...character.inventory, entries: [...character.inventory.entries, { definitionId: "item.shield", quantity: 1, compartmentId: "equipped" }] }
    };
    const { character: synchronized } = resolveCharacterSheet(characterWithArmorResource, createCatalog([], [armor, shield]));

    expect(synchronized.resources[0]).toMatchObject({ value: 0, max: 3 });
  });
});

const granminster: ItemDefinition = {
  ...armor,
  name: "Traje de Granminster",
  combatModifiers: { armor: 2 },
  derivedDefenseModifiers: [{ field: "armor", source: { kind: "attribute", attributeId: "con" } }]
};

function wearer(presence: number, marks = 0): Character {
  return {
    ...character,
    attributes: [{ id: "con", label: "PRE", value: presence, baseValue: presence }],
    resources: [{ id: "armor-slots", label: "Armadura", value: marks, max: 5, baseMax: 5, tone: "focus" }]
  };
}

describe("projeção da trilha de Armadura", () => {
  it.each([[-4, 0], [-1, 1], [0, 2], [2, 4], [20, 12]])("combina Presença %i com a armadura fixa", (presence, expected) => {
    const result = resolveCharacterSheet(wearer(presence), createCatalog([], [granminster]));
    expect(result.defense.armor).toBe(expected);
    expect(getArmorResource(result.character)).toMatchObject({ max: expected, baseMax: expected });
  });

  it("resolve atributos passivos antes dos derivados e limita depois das parcelas temporárias", () => {
    const prepared = wearer(2, 5);
    const feature: FeatureDefinition = {
      id: "feature.extra", type: "feature", packId: "test", name: "Proteção", summary: "", sourceType: "ancestry", sourceId: "ancestry.test", tier: "top",
      sheetModifiers: [
        { kind: "attribute", attributeId: "con", amount: 1 },
        { kind: "defense", field: "armor", amount: 1 },
        { kind: "resource-max", resourceId: "armor-slots", amount: 3 }
      ],
      activation: {
        label: "Proteger", costs: [], endsOn: [],
        modifiers: [{ kind: "defense", fields: ["armor"], amount: 5 }]
      }
    };
    const catalog = createCatalog([], [granminster, feature]);
    const base = { ...prepared, identity: { ...prepared.identity, ancestryFeatureIds: { top: feature.id } } };
    const passive = resolveCharacterSheet(base, catalog);
    expect(passive.defense.armor).toBe(6);
    expect(getArmorResource(passive.character)).toMatchObject({ max: 9, baseMax: 6, value: 5 });
    const active = resolveCharacterSheet({
      ...passive.character, activeFeatureEffects: [{ featureId: feature.id, activatedAt: "2026-11-28" }]
    }, catalog);
    expect(active.defense.armor).toBe(11);
    expect(getArmorResource(active.character)).toMatchObject({ max: 12, baseMax: 11, value: 5 });
    expect(resolveCharacterSheet(active.character, catalog).character).toBe(active.character);
  });

  it.each([1, "all"] as const)("recalcula no movimento de quantidade %s e mantém somente as marcas que cabem", (quantity) => {
    const catalog = createCatalog([], [granminster, shield]);
    const base = wearer(2, 5);
    const equipped = resolveCharacterSheet({
      ...base, inventory: { ...base.inventory, entries: [...base.inventory.entries, { definitionId: shield.id, quantity: 1, equipped: true }] }
    }, catalog);
    expect(getArmorResource(equipped.character)).toMatchObject({ value: 5, max: 5 });
    const moved = projectInventoryMove(equipped.character, catalog, { entryId: shield.id, destinationId: "backpack", quantity });
    if (!moved.ok) throw new Error(moved.error);
    const smaller = resolveCharacterSheet(moved.character, catalog);
    expect(getArmorResource(smaller.character)).toMatchObject({ value: 4, max: 4 });
    const returned = projectInventoryMove(smaller.character, catalog, { entryId: shield.id, destinationId: "equipped", quantity });
    if (!returned.ok) throw new Error(returned.error);
    const larger = resolveCharacterSheet(returned.character, catalog);
    expect(getArmorResource(larger.character)).toMatchObject({ value: 4, max: 5 });
    expect(getArmorResource(applyRestMoves(larger.character, "short", [{ id: "repair-armor", roll: 1 }]))?.value).toBe(2);
    expect(getArmorResource(applyRestMoves(larger.character, "long", [{ id: "repair-armor" }]))?.value).toBe(0);
  });

  it("não remove marcas ao perder acesso ao Pack e recalcula ao reinstalar ou ajustar o item", () => {
    const known = resolveCharacterSheet(wearer(3, 5), createCatalog([], [granminster]));
    const pending = resolveCharacterSheet(known.character, createCatalog([], []));
    expect(pending.character).toBe(known.character);
    expect(pending.armorPending).toBe(true);
    expect(pending.defense.armor).toBe(5);
    expect(getArmorResource(pending.character)?.value).toBe(5);

    const updated = { ...granminster, combatModifiers: { armor: 3 } };
    const restored = resolveCharacterSheet(pending.character, createCatalog([], [updated]));
    expect(restored.armorPending).toBe(false);
    expect(getArmorResource(restored.character)).toMatchObject({ value: 5, max: 6 });

    const adjusted = applyItemPersonalOverride(updated, {
      id: "item-personal", kind: "item-personal", definitionId: updated.id, updatedAt: "2026-11-28", sourcePackVersion: "1.0.0",
      changes: { combatModifiers: { armor: 1 } }, baseline: {}
    });
    const result = resolveCharacterSheet(restored.character, createCatalog([], [adjusted]));
    expect(getArmorResource(result.character)).toMatchObject({ value: 4, max: 4 });
  });
});
