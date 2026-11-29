import type { Catalog } from "../../domain/catalog";
import type { Character, InventoryCompartment, InventoryEntry, ItemDefinition } from "../../domain/types";
import { getEquippedArmorEntries } from "./armorTracking";
import { canCompartmentAcceptItem, getEntryCompartmentId, getInventoryCompartments, getInventoryItemEntries, wouldFitCompartment } from "./inventoryModel";

export type ArmorReplacement = {
  activeEntryId: string;
  activeName: string;
  incomingName: string;
  destinations: InventoryCompartment[];
};

export type ArmorPlacement = { ok: true; character: Character }
  | { ok: false; error: string; replacement?: ArmorReplacement };

export function projectArmorPlacement(
  character: Character,
  catalog: Catalog,
  item: ItemDefinition,
  incoming: InventoryEntry[],
  target: InventoryCompartment,
  source?: InventoryEntry,
  replacementDestinationId?: string,
  expectedActiveEntryId?: string
): ArmorPlacement {
  const fail = (error: string, replacement?: ArmorReplacement): ArmorPlacement => ({ ok: false, error, replacement });
  if (!canCompartmentAcceptItem(target, item)) {
    return fail(target.id === "backpack" ? "Guarde a armadura em um compartimento separado da Mochila."
      : "Este compartimento não aceita armaduras.");
  }
  if (target.id === "equipped" && incoming.length !== 1) return fail("Equipe uma armadura por vez.");
  const knownItems = getInventoryItemEntries(character, catalog);
  const inventoryEntries = character.inventory.entries;
  const knownEntries = new Set(knownItems.map(({ entry }) => entry));
  const unknownEntries = inventoryEntries.filter((entry) => entry.quantity > 0 && !knownEntries.has(entry));
  if (target.id === "equipped" && unknownEntries.some((entry) => getEntryCompartmentId(entry) === "equipped")) {
    return fail("Uma definição em Equipados está indisponível. Reinstale o Pack antes de equipar outra armadura.");
  }
  const activePieces = target.id === "equipped" ? getEquippedArmorEntries(character, catalog) : [];
  if (activePieces.length > 1) return fail("Mova as armaduras excedentes de Equipados para guardar uma nova peça.");
  const active = activePieces[0];
  const activeEntryId = active ? active.id ?? active.definitionId : undefined;
  if (expectedActiveEntryId && expectedActiveEntryId !== activeEntryId) {
    return fail("A armadura ativa mudou. Inicie a troca novamente.");
  }
  const remaining = knownItems.filter(({ entry }) => entry !== source && entry !== active);
  const fits = (compartment: InventoryCompartment, definition: ItemDefinition, quantity: number) =>
    (!compartment.capacity || !unknownEntries.some((entry) => getEntryCompartmentId(entry) === compartment.id)) &&
    wouldFitCompartment(compartment, remaining, definition, quantity, "");
  if (!fits(target, item, incoming.length)) return fail("Não há espaço conhecido para essa quantidade.");

  const activeItem = knownItems.find(({ entry }) => entry === active)?.item;
  let replacementDestination: InventoryCompartment | undefined;
  if (active && activeItem && activeEntryId) {
    const destinations = getInventoryCompartments(character).filter((container) =>
      container.id !== "equipped" && canCompartmentAcceptItem(container, activeItem)
      && fits(container, activeItem, active.quantity));
    if (!destinations.length) return fail("Crie ou libere um compartimento para guardar a armadura ativa.");
    if (replacementDestinationId) {
      replacementDestination = destinations.find(({ id }) => id === replacementDestinationId);
      if (!replacementDestination) return fail("Esse destino deixou de aceitar a armadura anterior. Escolha outro.");
    } else if (source) {
      replacementDestination = destinations.find(({ id }) => id === getEntryCompartmentId(source));
    }
    if (!replacementDestination) {
      return fail("Escolha onde guardar a armadura ativa.", { activeEntryId, activeName: activeItem.name, incomingName: item.name, destinations });
    }
  }

  const placed = incoming.map((entry) => ({ ...entry, compartmentId: target.id, equipped: target.id === "equipped" }));
  const entries = inventoryEntries.flatMap((entry) => {
    if (entry === source) return placed;
    if (entry === active && replacementDestination) return [{ ...entry, compartmentId: replacementDestination.id, equipped: false }];
    return [entry];
  });
  if (!source) entries.push(...placed);
  return { ok: true, character: { ...character, inventory: { ...character.inventory, entries } } };
}
