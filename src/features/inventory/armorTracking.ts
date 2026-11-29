import type { Catalog } from "../../domain/catalog";
import type { Character, InventoryEntry } from "../../domain/types";
import { getArmorResource, limitArmor } from "./combatModifiers";
import { getEntryCompartmentId } from "./inventoryModel";

const itemIndexes = new WeakMap<Catalog["items"], Map<string, Catalog["items"][number]>>();

function indexItems(catalog: Pick<Catalog, "items">) {
  let items = itemIndexes.get(catalog.items);
  if (!items) {
    items = new Map(catalog.items.map((item) => [item.id, item]));
    itemIndexes.set(catalog.items, items);
  }
  return items;
}

export function getEquippedArmorEntries(character: Character, catalog?: Pick<Catalog, "items">): InventoryEntry[] {
  return character.inventory.entries.filter((entry) => entry.quantity > 0 && getEntryCompartmentId(entry) === "equipped" &&
    (entry.armorSlotsMarked !== undefined || (catalog && indexItems(catalog).get(entry.definitionId)?.category === "armadura")));
}

export function reconcileArmorInventory(character: Character, catalog: Pick<Catalog, "items">): Character {
  const { inventory } = character;
  const items = indexItems(catalog);
  const tracking = inventory.armorTracking;
  const pending = !tracking && inventory.entries.some((entry) => entry.quantity > 0 &&
    getEntryCompartmentId(entry) === "equipped" && !items.has(entry.definitionId));
  const equipped = getEquippedArmorEntries(character, catalog);
  const migratedEntry = !tracking && !pending && equipped.length === 1 && equipped[0].quantity === 1 ? equipped[0] : undefined;
  const legacyMarks = getArmorResource(character)?.value ?? 0;
  const usedIds = new Set(inventory.entries.map(({ id }) => id));
  const assignedIds = new Set(inventory.entries.flatMap((entry) => entry.id && entry.armorSlotsMarked === undefined &&
    items.get(entry.definitionId)?.category !== "armadura" ? [entry.id] : []));
  let changed = false;
  const entries = inventory.entries.flatMap((entry, index) => {
    const definition = items.get(entry.definitionId);
    if (definition?.category !== "armadura" && entry.armorSlotsMarked === undefined) return [entry];
    if (!Number.isSafeInteger(entry.quantity) || entry.quantity < 1) return [entry];
    const marks = cleanMarks(entry === migratedEntry ? legacyMarks : entry.armorSlotsMarked);
    if (entry.quantity === 1 && entry.id && !assignedIds.has(entry.id) && entry.armorSlotsMarked === marks) {
      assignedIds.add(entry.id);
      return [entry];
    }
    changed = true;
    return Array.from({ length: entry.quantity }, (_, unit): InventoryEntry => {
      let id = unit === 0 && entry.id && !assignedIds.has(entry.id) ? entry.id : undefined;
      if (!id) {
        const prefix = `armor.${index}.${unit}`;
        id = prefix;
        for (let suffix = 1; usedIds.has(id); suffix++) id = `${prefix}.${suffix}`;
      }
      usedIds.add(id);
      assignedIds.add(id);
      return { ...entry, id, quantity: 1, armorSlotsMarked: unit === 0 ? marks : 0 };
    });
  });
  const unarmoredSlotsMarked = cleanMarks(tracking?.unarmoredSlotsMarked);
  const nextTracking = pending ? undefined : tracking?.unarmoredSlotsMarked === unarmoredSlotsMarked
    ? tracking : { unarmoredSlotsMarked };
  if (!changed && nextTracking === tracking) return character;
  return { ...character, inventory: { ...inventory, entries, armorTracking: nextTracking } };
}

export function getArmorMarks(character: Character): number {
  if (!character.inventory.armorTracking) return getArmorResource(character)?.value ?? 0;
  const equipped = getEquippedArmorEntries(character);
  if (equipped.length > 1) return getArmorResource(character)?.value ?? 0;
  return equipped[0]?.armorSlotsMarked ?? character.inventory.armorTracking.unarmoredSlotsMarked;
}

export function setArmorMarks(character: Character, marked: number): Character {
  const value = cleanMarks(marked);
  const resource = getArmorResource(character);
  const tracking = character.inventory.armorTracking;
  const equipped = tracking ? getEquippedArmorEntries(character) : [];
  if (equipped.length > 1) return character;
  const piece = equipped[0];
  let inventory = character.inventory;
  if (piece && piece.armorSlotsMarked !== value) {
    inventory = { ...inventory, entries: inventory.entries.map((entry) => entry === piece ? { ...entry, armorSlotsMarked: value } : entry) };
  } else if (!piece && tracking && tracking.unarmoredSlotsMarked !== value) {
    inventory = { ...inventory, armorTracking: { unarmoredSlotsMarked: value } };
  }
  const resources = resource && resource.value !== value
    ? character.resources.map((entry) => entry === resource ? { ...entry, value } : entry) : character.resources;
  return inventory === character.inventory && resources === character.resources ? character : { ...character, inventory, resources };
}

function cleanMarks(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) ? limitArmor(value) : 0;
}
