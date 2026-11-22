import type { Catalog } from "../../domain/catalog";
import type { Character } from "../../domain/types";
import { getConditionalSheetModifierEffects } from "../player/sheetModifiers";
import { canCompartmentAcceptItem, getEntryCompartmentId, getInventoryCompartments, getInventoryItemEntries, wouldFitCompartment } from "./inventoryModel";

export function inventoryEntryId(entry: Character["inventory"]["entries"][number]): string {
  return entry.id ?? entry.definitionId;
}

export type InventoryDestination = { entryId: string; destinationId: string; quantity: number | "all" };

export function projectInventoryMove(character: Character, catalog: Catalog, move: InventoryDestination) {
  const entries = getInventoryItemEntries(character, catalog);
  const source = entries.find(({ entry }) => inventoryEntryId(entry) === move.entryId);
  const target = getInventoryCompartments(character).find(({ id }) => id === move.destinationId);
  if (!source || !target) return { ok: false, error: "Item ou destino indisponível." } as const;
  const current = getEntryCompartmentId(source.entry);
  if (current === target.id) return { ok: false, error: "O item já está neste compartimento." } as const;
  const quantity = move.quantity === "all" ? source.entry.quantity : move.quantity;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > source.entry.quantity) return { ok: false, error: "Informe uma quantidade válida." } as const;
  if (!canCompartmentAcceptItem(target, source.item)) return { ok: false, error: "Este compartimento não aceita o tipo do item." } as const;
  if (!wouldFitCompartment(target, entries, source.item, quantity, current)) return { ok: false, error: "Não há espaço para essa quantidade." } as const;

  const split = quantity < source.entry.quantity;
  const moved = { ...source.entry, id: split ? undefined : source.entry.id, quantity, compartmentId: target.id, equipped: target.id === "equipped" };
  const updatedEntries = character.inventory.entries.flatMap((entry) => entry !== source.entry ? [entry]
    : split ? [{ ...entry, quantity: entry.quantity - quantity }, moved] : [moved]);
  return { ok: true, character: { ...character, inventory: { ...character.inventory, entries: updatedEntries } }, source: source.entry, split, targetName: target.name } as const;
}

export function describeEquipmentChanges(before: Character, after: Character, catalog: Catalog): string {
  const key = (effect: ReturnType<typeof getConditionalSheetModifierEffects>[number]) => `${effect.source.id}:${JSON.stringify(effect.condition)}`;
  const previous = new Map(getConditionalSheetModifierEffects(before, catalog).map((effect) => [key(effect), effect.active]));
  return getConditionalSheetModifierEffects(after, catalog)
    .filter((effect) => previous.has(key(effect)) && previous.get(key(effect)) !== effect.active)
    .map((effect) => {
      const name = (effect.source.type === "feature" && effect.source.grantedWeapon?.name) || effect.source.name;
      const evasion = effect.modifiers.reduce((sum, modifier) => modifier.kind === "defense" && modifier.field === "evasion" ? sum + modifier.amount : sum, 0);
      const delta = effect.active ? evasion : -evasion;
      return `${name} fica ${effect.active ? "ativo" : "inativo"}${delta ? ` · ${delta > 0 ? "+" : "−"}${Math.abs(delta)} Evasão` : ""}`;
    }).join(". ");
}

export function readInventoryMove(button: HTMLElement): InventoryDestination | undefined {
  const form = button.closest(".item-modal");
  const entryId = button.dataset.inventoryEntryId;
  const destinationId = form?.querySelector<HTMLSelectElement>("[data-item-move-destination]")?.value;
  const amount = form?.querySelector<HTMLInputElement>("[data-item-managed-quantity]");
  if (entryId && destinationId) return { entryId, destinationId, quantity: amount ? amount.valueAsNumber : "all" };
}

export function updateInventoryMovePreview(target: HTMLElement, character: Character | undefined, catalog: Catalog): void {
  if (!character || !target.matches("[data-item-move-destination], [data-item-managed-quantity]")) return;
  const form = target.closest(".item-modal");
  const button = form?.querySelector<HTMLButtonElement>('[data-action="move-item"]');
  const status = form?.querySelector<HTMLElement>("[data-inventory-move-preview]");
  if (!button || !status) return;
  const move = readInventoryMove(button);
  const projection = move && projectInventoryMove(character, catalog, move);
  button.disabled = !projection?.ok;
  status.textContent = !projection ? "" : !projection.ok ? projection.error
    : `Ao mover para ${projection.targetName}: ${describeEquipmentChanges(character, projection.character, catalog) || "nenhum efeito muda."}`;
}
