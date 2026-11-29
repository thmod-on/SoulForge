import type { Catalog } from "../../domain/catalog";
import type { Character, InventoryCompartment, ItemDefinition } from "../../domain/types";

export type InventoryItemEntry = { entry: Character["inventory"]["entries"][number]; item: ItemDefinition };

export function getInventoryItemEntries(character: Character, catalog: Catalog): InventoryItemEntry[] {
  return character.inventory.entries
    .map((entry) => {
      const definition = catalog.definitions.find((candidate) => candidate.id === entry.definitionId);
      return definition?.type === "item" ? { entry, item: definition } : undefined;
    })
    .filter((entry): entry is InventoryItemEntry => Boolean(entry));
}

export function getInventoryCompartments(character: Character): InventoryCompartment[] {
  return character.inventory.compartments?.length
    ? character.inventory.compartments
    : [
        { id: "equipped", name: "Equipados", source: "character" },
        { id: "backpack", name: "Mochila", capacity: character.inventory.capacity, source: "character" }
      ];
}

export function getEntryCompartmentId(entry: Character["inventory"]["entries"][number]): string {
  return entry.compartmentId ?? (entry.equipped ? "equipped" : "backpack");
}

export function getActiveWeaponRequirement(character: Character, catalog: Catalog) {
  let unresolved = false;
  for (const entry of character.inventory.entries) {
    if (entry.quantity <= 0 || getEntryCompartmentId(entry) !== "equipped") continue;
    const item = catalog.items.find((candidate) => candidate.id === entry.definitionId);
    if (!item) unresolved = true;
    else if (item.weaponProfile || item.category === "arma") {
      return { active: false, reason: `${item.name} em Equipados.` };
    }
  }
  return unresolved
    ? { active: false, reason: "Há um item equipado cuja definição está indisponível." }
    : { active: true, reason: "Nenhuma outra arma ativa." };
}

export function getCompartmentWeight(entries: InventoryItemEntry[], compartmentId: string): number {
  return entries.filter(({ entry }) => getEntryCompartmentId(entry) === compartmentId).reduce((total, { entry, item }) => total + entry.quantity * item.weight, 0);
}

export function canCompartmentAcceptItem(compartment: InventoryCompartment, item: ItemDefinition): boolean {
  if (compartment.id === "backpack" && item.category === "armadura") return false;
  return !compartment.accepts?.length || compartment.accepts.includes(item.category);
}

export function wouldFitCompartment(compartment: InventoryCompartment, entries: InventoryItemEntry[], item: ItemDefinition, quantity: number, currentCompartmentId: string): boolean {
  if (!compartment.capacity || compartment.id === currentCompartmentId) return true;
  return getCompartmentWeight(entries, compartment.id) + item.weight * quantity <= compartment.capacity;
}

export function canAddItemToCompartment(compartment: InventoryCompartment, entries: InventoryItemEntry[], item: ItemDefinition, quantity: number): boolean {
  return canCompartmentAcceptItem(compartment, item) && (!compartment.capacity || getCompartmentWeight(entries, compartment.id) + item.weight * quantity <= compartment.capacity);
}
