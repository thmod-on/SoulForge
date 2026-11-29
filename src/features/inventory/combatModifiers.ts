import type { Catalog } from "../../domain/catalog";
import type { Character, Defense, ItemDefinition } from "../../domain/types";
import { sumDerivedDefense } from "../items/derivedDefense";
import { getEntryCompartmentId } from "./inventoryModel";

export function getArmorResource(character: Pick<Character, "resources">) {
  return character.resources.find(({ id }) => id === "armor-slots") ??
    character.resources.find(({ id }) => id === "armor");
}

export function limitArmor(value: number): number {
  return Math.floor(Math.min(12, Math.max(0, value)));
}

/** Calcula os valores exibidos na ficha sem alterar a defesa-base persistida. */
export function getEffectiveCombat(character: Character, findItem: (id: string) => ItemDefinition | undefined, activeFeatureModifiers: Partial<Defense> = {}, catalog?: Pick<Catalog, "subclasses">): { defense: Defense; armorPending: boolean } {
  const equippedItems = character.inventory.entries
    .filter((entry) => entry.quantity > 0 && getEntryCompartmentId(entry) === "equipped")
    .map((entry) => ({ item: findItem(entry.definitionId), quantity: entry.quantity, tracked: entry.armorSlotsMarked !== undefined }));
  const armorPieces = equippedItems.filter(({ item, tracked }) => tracked || item?.category === "armadura");
  const unavailableItem = equippedItems.some(({ item }) => !item);
  const armorPending = armorPieces.length > 1 || unavailableItem;
  const contributingItems = armorPieces.length > 1 ? equippedItems.filter((entry) => !armorPieces.includes(entry)) : equippedItems;
  const hasArmor = armorPieces.length === 1 || contributingItems.some(({ item, quantity }) => (item?.combatModifiers?.armor ?? 0) * quantity > 0);
  // Sem Armadura, os limiares básicos são nível e o dobro do nível. Com
  // Armadura, preservamos a base da ficha, o nível e os bônus equipados.
  const baseDefense: Defense = {
    ...character.defense,
    minor: hasArmor ? character.defense.minor + character.identity.level : character.identity.level,
    major: hasArmor ? character.defense.major + character.identity.level : character.identity.level * 2
  };
  const defenseWithItems = contributingItems
    .reduce<Defense>((defense, { item, quantity }) => {
      const modifiers = item?.combatModifiers;
      const derived = sumDerivedDefense(item?.derivedDefenseModifiers, character, catalog).defense;
      return item
        ? {
            evasion: defense.evasion + ((modifiers?.evasion ?? 0) + (derived.evasion ?? 0)) * quantity,
            armor: defense.armor + ((modifiers?.armor ?? 0) + (derived.armor ?? 0)) * quantity,
            minor: defense.minor + ((modifiers?.minor ?? 0) + (derived.minor ?? 0)) * quantity,
            major: defense.major + ((modifiers?.major ?? 0) + (derived.major ?? 0)) * quantity
          }
        : defense;
    }, baseDefense);
  const armorResource = unavailableItem ? getArmorResource(character) : undefined;
  const armor = armorResource?.baseMax ?? armorResource?.max ?? limitArmor(defenseWithItems.armor + (activeFeatureModifiers.armor ?? 0));
  return { armorPending, defense: {
    evasion: defenseWithItems.evasion + (activeFeatureModifiers.evasion ?? 0),
    armor,
    minor: defenseWithItems.minor + (activeFeatureModifiers.minor ?? 0),
    major: defenseWithItems.major + (activeFeatureModifiers.major ?? 0)
  } };
}
