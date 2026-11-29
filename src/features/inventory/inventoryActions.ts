import type { Character, InventoryCompartment, ItemDefinition } from "../../domain/types";
import type { Catalog } from "../../domain/catalog";
import { describeEquipmentChanges, projectInventoryMove, type InventoryDestination } from "./inventoryMovement";
import { projectArmorPlacement, type ArmorReplacement } from "./armorPlacement";
import { getArmorResource } from "./combatModifiers";
import { resolveCharacterSheet } from "../player/sheetModifiers";

type InventoryItemEntry = { entry: Character["inventory"]["entries"][number]; item: ItemDefinition };

export type InventoryActionState = {
  armorReplacement?: {
    characterId: string;
    details: ArmorReplacement;
    request: { move: InventoryDestination } | { definitionId: string; compartmentId: string };
    track?: string;
    error?: string;
  };
  inventorySaving?: boolean;
  inventoryFeedback?: { characterId: string; message: string; error?: boolean };
  character?: Character;
  selectedItemId?: string;
  addItemToCompartmentId?: string;
  addingDefinitionItemId?: string;
  addItemCatalogFilter: "todos" | ItemDefinition["category"];
  addItemCatalogTierFilter: string;
  addItemCatalogSearch: string;
  addItemPreviewDefinitionId?: string;
  addItemError?: string;
  addContainerOpen: boolean;
  deleteContainerId?: string;
  deletingItemId?: string;
  deletingItemQuantity?: number;
};

export type InventoryActionDependencies = {
  state: InventoryActionState;
  catalog: Catalog;
  getItemEntries: (character: Character) => InventoryItemEntry[];
  getInventoryCompartments: (character: Character) => InventoryCompartment[];
  getEntryCompartmentId: (entry: InventoryItemEntry["entry"]) => string;
  canAddItemToCompartment: (compartment: InventoryCompartment, entries: InventoryItemEntry[], item: ItemDefinition, quantity: number) => boolean;
  findItem: (definitionId: string) => ItemDefinition | undefined;
  saveCharacter: (character: Character, onSyncError: () => void) => Promise<void>;
  render: (options?: { preserveMainScroll?: boolean }) => void;
};

function getEntryId(entry: Character["inventory"]["entries"][number]): string {
  return entry.id ?? entry.definitionId;
}

function getManagedQuantity(entry: Character["inventory"]["entries"][number]): number {
  const value = Number(document.querySelector<HTMLInputElement>("[data-item-managed-quantity]")?.value ?? entry.quantity);
  return Number.isInteger(value) ? Math.max(1, Math.min(entry.quantity, value)) : entry.quantity;
}

function withEntryIds(entries: Character["inventory"]["entries"]): Character["inventory"]["entries"] {
  return entries.map((entry) => entry.id ? entry : { ...entry, id: crypto.randomUUID() });
}

function showInventorySaveError(message: string, render: InventoryActionDependencies["render"]): void {
  const modal = document.querySelector<HTMLElement>(".item-modal, .container-modal");
  if (!modal) {
    render({ preserveMainScroll: true });
    return;
  }
  let status = modal.querySelector<HTMLElement>("[data-inventory-save-error]");
  if (!status) {
    status = document.createElement("p");
    status.className = "form-error";
    status.dataset.inventorySaveError = "";
    status.setAttribute("role", "alert");
    (modal.querySelector(".item-modal-body") ?? modal).prepend(status);
  }
  status.textContent = message;
  status.scrollIntoView?.({ block: "nearest" });
}

async function commitInventoryChange(
  current: Character,
  next: Character,
  dependencies: InventoryActionDependencies,
  onSaved: () => void
): Promise<void> {
  const { state, render, saveCharacter, catalog } = dependencies;
  if (state.inventorySaving) return;
  state.inventorySaving = true;
  let syncWarning = "";
  try {
    await saveCharacter(next, () => { syncWarning = "Movimento salvo neste dispositivo. Não foi possível enfileirar a sincronização."; });
  } catch {
    if (state.character?.id === current.id) {
      state.inventoryFeedback = { characterId: current.id, error: true, message: "Não foi possível salvar a alteração no inventário." };
      showInventorySaveError(state.inventoryFeedback.message, render);
    }
    return;
  } finally {
    state.inventorySaving = false;
  }
  if (state.character?.id !== current.id) return;
  const changes = describeEquipmentChanges(current, next, catalog);
  state.inventoryFeedback = { characterId: current.id, message: [changes, syncWarning].filter(Boolean).join(" ") };
  state.character = next;
  onSaved();
  render({ preserveMainScroll: true });
  const status = document.querySelector<HTMLElement>("[data-inventory-feedback]");
  const message = state.inventoryFeedback.message;
  if (status && message) requestAnimationFrame(() => {
    if (status.isConnected) status.textContent = message;
  });
}

export async function moveItemToCompartment(move: InventoryDestination, dependencies: InventoryActionDependencies): Promise<void> {
  const { state, catalog } = dependencies;
  const character = state.character;
  if (!character || state.inventorySaving) return;
  const projection = projectInventoryMove(character, catalog, move);
  if (!projection.ok) {
    if (showArmorReplacement(dependencies, character, projection, { move }, (destinationId) =>
      projectInventoryMove(character, catalog, { ...move, replacementDestinationId: destinationId }))) return;
    const status = document.querySelector<HTMLElement>("[data-inventory-move-preview]");
    if (status) status.textContent = projection.error;
    return;
  }
  const next = projection.character;
  const entries = withEntryIds(next.inventory.entries);
  const index = character.inventory.entries.indexOf(projection.source);
  await commitInventoryChange(character, { ...next, inventory: { ...next.inventory, entries } }, dependencies, () => {
    state.armorReplacement = undefined;
    state.selectedItemId = projection.split ? getEntryId(entries[index]) : undefined;
  });
}

export async function splitInventoryItem(entryId: string | undefined, dependencies: InventoryActionDependencies): Promise<void> {
  const { state, getItemEntries, getEntryCompartmentId } = dependencies;
  const character = state.character;
  if (!character || !entryId) return;
  const selected = getItemEntries(character).find(({ entry }) => getEntryId(entry) === entryId);
  if (!selected || selected.item.category === "armadura" || selected.entry.armorSlotsMarked !== undefined || selected.entry.quantity < 2) return;
  const quantity = getManagedQuantity(selected.entry);
  if (quantity >= selected.entry.quantity) return;
  const normalizedEntries = withEntryIds(character.inventory.entries);
  const sourceIndex = character.inventory.entries.findIndex((entry) => getEntryId(entry) === entryId);
  const sourceEntry = normalizedEntries[sourceIndex];
  if (!sourceEntry) return;
  const updatedCharacter: Character = { ...character, inventory: { ...character.inventory, entries: normalizedEntries.flatMap((entry, index) => index !== sourceIndex ? [entry] : [{ ...entry, quantity: entry.quantity - quantity }, { ...entry, id: crypto.randomUUID(), quantity, compartmentId: getEntryCompartmentId(entry), equipped: entry.equipped }]) } };
  await commitInventoryChange(character, updatedCharacter, dependencies, () => {
    state.selectedItemId = undefined;
  });
}

export async function mergeInventoryStacks(sourceEntryId: string | undefined, targetEntryId: string | undefined, dependencies: InventoryActionDependencies): Promise<void> {
  const { state, getEntryCompartmentId } = dependencies;
  const character = state.character;
  if (!character || !sourceEntryId || !targetEntryId || sourceEntryId === targetEntryId) return;
  const normalizedEntries = withEntryIds(character.inventory.entries);
  const sourceIndex = character.inventory.entries.findIndex((entry) => getEntryId(entry) === sourceEntryId);
  const targetIndex = character.inventory.entries.findIndex((entry) => getEntryId(entry) === targetEntryId);
  const source = normalizedEntries[sourceIndex];
  const target = normalizedEntries[targetIndex];
  if (!source || !target || source.armorSlotsMarked !== undefined || target.armorSlotsMarked !== undefined ||
    dependencies.findItem(source.definitionId)?.category === "armadura" ||
    source.definitionId !== target.definitionId || getEntryCompartmentId(source) !== getEntryCompartmentId(target)) return;
  const updatedEntries = normalizedEntries.flatMap((entry, index) => index === sourceIndex ? [] : index === targetIndex ? [{ ...entry, quantity: entry.quantity + source.quantity }] : [entry]);
  const updatedCharacter: Character = { ...character, inventory: { ...character.inventory, entries: updatedEntries } };
  await commitInventoryChange(character, updatedCharacter, dependencies, () => {
    // Combinar uma pilha é uma ação de arrastar, não uma seleção do card.
    state.selectedItemId = undefined;
  });
}

export async function addItemToContainer(dependencies: InventoryActionDependencies): Promise<void> {
  const { state, getItemEntries, getInventoryCompartments, getEntryCompartmentId, canAddItemToCompartment, findItem, render } = dependencies;
  const character = state.character;
  const compartmentId = state.addItemToCompartmentId;
  const definitionId = state.addingDefinitionItemId;
  const quantity = Number(document.querySelector<HTMLInputElement>("[data-add-item-quantity]")?.value ?? 0);
  if (!character || !compartmentId || !definitionId || !Number.isInteger(quantity) || quantity < 1) {
    state.addItemError = "Informe uma quantidade inteira maior que zero.";
    render();
    return;
  }
  const definition = findItem(definitionId);
  const compartment = getInventoryCompartments(character).find((entry) => entry.id === compartmentId);
  if (definition?.category === "armadura" && compartment && quantity === 1) {
    await addArmor(dependencies, character, definition, compartment);
    return;
  }
  const entries = getItemEntries(character);
  if (!definition || !compartment || definition.category === "armadura" || !canAddItemToCompartment(compartment, entries, definition, quantity)) {
    state.addItemError = "Este item nao cabe no container com a quantidade informada.";
    render();
    return;
  }
  const existingEntry = character.inventory.entries.find((entry) => entry.definitionId === definition.id && getEntryCompartmentId(entry) === compartmentId);
  const updatedEntries = existingEntry ? character.inventory.entries.map((entry) => entry === existingEntry ? { ...entry, quantity: entry.quantity + quantity } : entry) : [...character.inventory.entries, { id: crypto.randomUUID(), definitionId: definition.id, quantity, compartmentId, equipped: compartmentId === "equipped" }];
  const updatedCharacter: Character = { ...character, inventory: { ...character.inventory, entries: updatedEntries } };
  await commitInventoryChange(character, updatedCharacter, dependencies, () => clearAddItem(state));
}

function clearAddItem(state: InventoryActionState): void {
  state.addItemToCompartmentId = undefined;
  state.addingDefinitionItemId = undefined;
  state.addItemCatalogFilter = "todos";
  state.addItemCatalogTierFilter = "todos";
  state.addItemCatalogSearch = "";
  state.addItemPreviewDefinitionId = undefined;
  state.addItemError = undefined;
}

async function addArmor(dependencies: InventoryActionDependencies, character: Character, item: ItemDefinition,
  compartment: InventoryCompartment, destinationId?: string, expectedActiveEntryId?: string
): Promise<void> {
  const { state, catalog, render } = dependencies;
  const incoming = [{ id: crypto.randomUUID(), definitionId: item.id, quantity: 1, armorSlotsMarked: 0 }];
  const placement = projectArmorPlacement(character, catalog, item, incoming, compartment, undefined, destinationId, expectedActiveEntryId);
  if (!placement.ok) {
    if (showArmorReplacement(dependencies, character, placement, { definitionId: item.id, compartmentId: compartment.id }, (id) =>
      projectArmorPlacement(character, catalog, item, incoming, compartment, undefined, id))) return;
    state.addItemError = placement.error;
    render({ preserveMainScroll: true });
    return;
  }
  await commitInventoryChange(character, placement.character, dependencies, () => {
    clearAddItem(state);
    state.armorReplacement = undefined;
  });
}

function showArmorReplacement(
  { state, catalog, render }: InventoryActionDependencies,
  character: Character,
  failure: { error: string; replacement?: ArmorReplacement },
  request: NonNullable<InventoryActionState["armorReplacement"]>["request"],
  preview: (id: string) => { ok: true; character: Character } | { ok: false }
): boolean {
  if (!failure.replacement) {
    if (!state.armorReplacement) return false;
    state.armorReplacement = { ...state.armorReplacement, error: failure.error };
  } else {
    const details = failure.replacement;
    const next = preview(details.destinations[0].id);
    const track = next.ok ? getArmorResource(resolveCharacterSheet(next.character, catalog).character) : undefined;
    state.armorReplacement = { characterId: character.id, request, details, track: track && `${track.value}/${track.max}` };
  }
  render({ preserveMainScroll: true });
  document.querySelector<HTMLElement>("[data-armor-replacement-destination]")?.focus({ preventScroll: true });
  return true;
}

export function cancelArmorReplacement(dependencies: InventoryActionDependencies): boolean {
  if (!dependencies.state.armorReplacement) return false;
  if (dependencies.state.inventorySaving) return true;
  dependencies.state.armorReplacement = undefined;
  dependencies.render({ preserveMainScroll: true });
  return true;
}

export function handleArmorReplacementAction(target: HTMLElement, dependencies: InventoryActionDependencies): boolean {
  if (target.closest('[data-action="cancel-armor-replacement"]')) return cancelArmorReplacement(dependencies);
  if (!target.closest('[data-action="confirm-armor-replacement"]')) return false;
  const { state, findItem, getInventoryCompartments, render } = dependencies;
  const pending = state.armorReplacement;
  const character = state.character;
  const destinationId = target.closest(".armor-replacement-modal")?.querySelector<HTMLSelectElement>("[data-armor-replacement-destination]")?.value;
  if (!pending || !character || character.id !== pending.characterId || state.inventorySaving) return true;
  if (!destinationId) {
    state.armorReplacement = { ...pending, error: "Escolha um compartimento para a armadura anterior." };
    render({ preserveMainScroll: true });
    return true;
  }
  const { request, details: { activeEntryId } } = pending;
  if ("move" in request) {
    void moveItemToCompartment({ ...request.move, replacementDestinationId: destinationId, expectedActiveEntryId: activeEntryId }, dependencies);
  } else {
    const item = findItem(request.definitionId);
    const compartment = getInventoryCompartments(character).find(({ id }) => id === request.compartmentId);
    if (item?.category === "armadura" && compartment) void addArmor(dependencies, character, item, compartment, destinationId, activeEntryId);
    else {
      state.armorReplacement = { ...pending, error: "O item ou compartimento deixou de estar disponível." };
      render({ preserveMainScroll: true });
    }
  }
  return true;
}

export async function createInventoryContainer(dependencies: InventoryActionDependencies): Promise<void> {
  const { state, getInventoryCompartments } = dependencies;
  const character = state.character;
  if (!character) return;
  const nameInput = document.querySelector<HTMLInputElement>("[data-container-name]");
  const capacityInput = document.querySelector<HTMLInputElement>("[data-container-capacity]");
  const acceptInputs = Array.from(document.querySelectorAll<HTMLInputElement>("[data-container-accepts]:checked"));
  const name = nameInput?.value.trim();
  const capacity = Number(capacityInput?.value);
  if (!name || !Number.isFinite(capacity) || capacity <= 0) {
    const error = document.querySelector<HTMLElement>("[data-container-error]");
    error?.removeAttribute("hidden");
    if (error) error.textContent = "Informe um nome e uma capacidade maior que zero.";
    nameInput?.classList.toggle("is-invalid", !name);
    capacityInput?.classList.toggle("is-invalid", !Number.isFinite(capacity) || capacity <= 0);
    (!name ? nameInput : capacityInput)?.focus();
    return;
  }
  const accepts = acceptInputs.map((input) => input.value as ItemDefinition["category"]);
  const updatedCharacter: Character = { ...character, inventory: { ...character.inventory, compartments: [...getInventoryCompartments(character), { id: `container.${crypto.randomUUID()}`, name, capacity, accepts: accepts.length ? accepts : undefined, source: "custom" }] } };
  await commitInventoryChange(character, updatedCharacter, dependencies, () => {
    state.addContainerOpen = false;
  });
}

export async function deleteInventoryContainer(compartmentId: string | undefined, dependencies: InventoryActionDependencies): Promise<void> {
  const { state, getInventoryCompartments, getEntryCompartmentId } = dependencies;
  const character = state.character;
  if (!character || !compartmentId) return;
  const compartments = getInventoryCompartments(character);
  const compartment = compartments.find((entry) => entry.id === compartmentId);
  if (!compartment || compartment.source === "character") return;
  const selectedEntryWasInDeletedCompartment = character.inventory.entries.some((entry) => getEntryId(entry) === state.selectedItemId && getEntryCompartmentId(entry) === compartmentId);
  const updatedCharacter: Character = { ...character, inventory: { ...character.inventory, compartments: compartments.filter((entry) => entry.id !== compartmentId), entries: character.inventory.entries.filter((entry) => getEntryCompartmentId(entry) !== compartmentId) } };
  await commitInventoryChange(character, updatedCharacter, dependencies, () => {
    state.deleteContainerId = undefined;
    if (selectedEntryWasInDeletedCompartment) state.selectedItemId = undefined;
  });
}

export function prepareDeleteInventoryItem(entryId: string | undefined, dependencies: InventoryActionDependencies): void {
  const { state, getItemEntries } = dependencies;
  const character = state.character;
  if (!character || !entryId) return;
  const selected = getItemEntries(character).find(({ entry }) => getEntryId(entry) === entryId);
  if (!selected) return;
  state.deletingItemId = entryId;
  state.deletingItemQuantity = getManagedQuantity(selected.entry);
  state.selectedItemId = undefined;
}

export async function deleteInventoryItem(entryId: string | undefined, dependencies: InventoryActionDependencies): Promise<void> {
  const { state } = dependencies;
  const character = state.character;
  if (!character || !entryId) return;
  const normalizedEntries = withEntryIds(character.inventory.entries);
  const entryIndex = character.inventory.entries.findIndex((candidate) => getEntryId(candidate) === entryId);
  const entry = normalizedEntries[entryIndex];
  if (!entry) return;
  const quantity = Math.max(1, Math.min(entry.quantity, state.deletingItemQuantity ?? entry.quantity));
  const updatedEntries = quantity === entry.quantity
    ? normalizedEntries.filter((_, index) => index !== entryIndex)
    : normalizedEntries.map((candidate, index) => index === entryIndex ? { ...candidate, quantity: candidate.quantity - quantity } : candidate);
  const updatedCharacter: Character = { ...character, inventory: { ...character.inventory, entries: updatedEntries } };
  await commitInventoryChange(character, updatedCharacter, dependencies, () => {
    state.selectedItemId = undefined;
    state.deletingItemId = undefined;
    state.deletingItemQuantity = undefined;
  });
}
