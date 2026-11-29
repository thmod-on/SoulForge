import type { Catalog } from "../../domain/catalog";
import type { Character } from "../../domain/types";
import { getEntryCompartmentId, getInventoryItemEntries } from "./inventoryModel";
import { describeEquipmentChanges, inventoryEntryId, projectInventoryMove, type InventoryDestination } from "./inventoryMovement";

type DragState = {
  entryId?: string;
  pointerId?: number;
  startX: number;
  startY: number;
  dragging: boolean;
  ghost?: HTMLDivElement;
  currentDropTargetId?: string;
  currentStackTargetId?: string;
  suppressNextClick: boolean;
};

const dragState: DragState = { startX: 0, startY: 0, dragging: false, suppressNextClick: false };

export type InventoryDragDependencies = {
  getCharacter: () => Character | undefined;
  getCatalog: () => Catalog;
  moveItemToCompartment: (move: InventoryDestination) => Promise<void>;
  mergeInventoryStacks: (sourceEntryId: string | undefined, targetEntryId: string | undefined) => Promise<void>;
};

export function consumeInventoryDragClickSuppression(event: MouseEvent): boolean {
  if (!dragState.suppressNextClick || event.detail === 0) return false;
  dragState.suppressNextClick = false;
  return true;
}

export function bindInventoryDragEvents(dependencies: InventoryDragDependencies): void {
  document.addEventListener("pointerdown", (event) => {
    if (dragState.pointerId !== undefined) return;
    dragState.suppressNextClick = false;
    if (!(event.target instanceof HTMLElement) || event.button !== 0 || !event.isPrimary) return;
    const tile = event.target.closest<HTMLElement>("[data-inventory-entry-id]");
    if (!tile || !tile.dataset.itemCompartmentId || !tile.dataset.inventoryEntryId) return;
    dragState.entryId = tile.dataset.inventoryEntryId;
    dragState.pointerId = event.pointerId;
    dragState.startX = event.clientX;
    dragState.startY = event.clientY;
    dragState.dragging = false;
    dragState.currentDropTargetId = undefined;
  });

  document.addEventListener("pointermove", (event) => {
    if (!dragState.entryId || dragState.pointerId !== event.pointerId) return;
    if (!dragState.dragging && Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY) < 8) return;
    event.preventDefault();
    if (!dragState.dragging) {
      const tile = document.querySelector<HTMLElement>(`[data-inventory-entry-id="${CSS.escape(dragState.entryId)}"]`);
      if (tile) createDragGhost(tile, event.clientX, event.clientY);
      dragState.dragging = true;
      dragState.suppressNextClick = true;
    }
    updateDragGhost(event.clientX, event.clientY);
    updateDropTarget(event.clientX, event.clientY, dependencies);
  });

  document.addEventListener("pointerup", (event) => {
    if (!dragState.entryId || dragState.pointerId !== event.pointerId) return;
    if (!dragState.dragging) {
      endItemDrag();
      return;
    }
    event.preventDefault();
    updateDropTarget(event.clientX, event.clientY, dependencies);
    void finishItemDrag(dependencies);
  });

  document.addEventListener("pointercancel", (event) => {
    if (dragState.pointerId === event.pointerId) endItemDrag();
  });
  window.addEventListener("blur", endItemDrag);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && dragState.pointerId !== undefined) endItemDrag();
  });
}

function clearDropTargetStyles(): void {
  document.querySelectorAll("[data-inventory-drop-preview]:not([hidden])").forEach((element) => { element.textContent = ""; element.setAttribute("hidden", ""); });
  document.querySelectorAll(".inventory-compartment").forEach((element) => element.classList.remove("is-drop-target", "is-drop-invalid"));
  document.querySelectorAll("[data-inventory-entry-id]").forEach((element) => element.classList.remove("is-stack-target"));
}

function endItemDrag(): void {
  dragState.ghost?.remove();
  dragState.ghost = undefined;
  dragState.entryId = undefined;
  dragState.pointerId = undefined;
  dragState.currentDropTargetId = undefined;
  dragState.currentStackTargetId = undefined;
  dragState.dragging = false;
  clearDropTargetStyles();
}

function updateDragGhost(clientX: number, clientY: number): void {
  if (dragState.ghost) dragState.ghost.style.transform = `translate(${clientX + 12}px, ${clientY + 12}px)`;
}

function createDragGhost(tile: HTMLElement, clientX: number, clientY: number): void {
  const ghost = document.createElement("div");
  ghost.className = "drag-ghost";
  ghost.textContent = tile.querySelector("strong")?.textContent ?? "Item";
  document.body.append(ghost);
  dragState.ghost = ghost;
  updateDragGhost(clientX, clientY);
}

function updateDropTarget(clientX: number, clientY: number, dependencies: InventoryDragDependencies): void {
  clearDropTargetStyles();
  const stackTarget = getStackTarget(clientX, clientY, dependencies);
  dragState.currentStackTargetId = stackTarget?.dataset.inventoryEntryId;
  if (stackTarget) {
    stackTarget.classList.add("is-stack-target");
    dragState.currentDropTargetId = undefined;
    return;
  }
  const target = document.elementsFromPoint(clientX, clientY).map((element) => element.closest<HTMLElement>(".inventory-compartment[data-compartment-id]")).find(Boolean);
  const targetId = target?.dataset.compartmentId;
  dragState.currentDropTargetId = undefined;
  if (!target || !targetId) return;
  const character = dependencies.getCharacter();
  if (!character || !dragState.entryId) return;
  const catalog = dependencies.getCatalog();
  const result = projectInventoryMove(character, catalog, { entryId: dragState.entryId, destinationId: targetId, quantity: "all" });
  const canDrop = result.ok || Boolean(result.replacement);
  if (canDrop) dragState.currentDropTargetId = targetId;
  target.classList.add(canDrop ? "is-drop-target" : "is-drop-invalid");
  const preview = target.querySelector<HTMLElement>("[data-inventory-drop-preview]");
  if (preview) {
    const changes = result.ok ? describeEquipmentChanges(character, result.character, catalog) : "";
    preview.textContent = result.ok ? changes ? `Ao soltar: ${changes}` : `Soltar em ${result.targetName}` : result.error;
    preview.hidden = false;
  }
}

function getStackTarget(clientX: number, clientY: number, dependencies: InventoryDragDependencies): HTMLElement | undefined {
  const character = dependencies.getCharacter();
  if (!character || !dragState.entryId) return undefined;
  const target = document.elementsFromPoint(clientX, clientY).find((element): element is HTMLElement => element instanceof HTMLElement && Boolean(element.closest("[data-inventory-entry-id]")))?.closest<HTMLElement>("[data-inventory-entry-id]");
  const targetEntryId = target?.dataset.inventoryEntryId;
  if (!target || !targetEntryId || targetEntryId === dragState.entryId) return undefined;
  const entries = getInventoryItemEntries(character, dependencies.getCatalog());
  const source = entries.find(({ entry }) => inventoryEntryId(entry) === dragState.entryId);
  const destination = entries.find(({ entry }) => inventoryEntryId(entry) === targetEntryId);
  return source && destination && source.item.category !== "armadura" && source.entry.armorSlotsMarked === undefined &&
    destination.entry.armorSlotsMarked === undefined && source.entry.definitionId === destination.entry.definitionId &&
    getEntryCompartmentId(source.entry) === getEntryCompartmentId(destination.entry) ? target : undefined;
}

async function finishItemDrag(dependencies: InventoryDragDependencies): Promise<void> {
  const destinationId = dragState.currentDropTargetId;
  const stackTargetId = dragState.currentStackTargetId;
  const entryId = dragState.entryId;
  endItemDrag();
  if (!entryId) return;
  if (stackTargetId) await dependencies.mergeInventoryStacks(entryId, stackTargetId);
  else if (destinationId) await dependencies.moveItemToCompartment({ entryId, destinationId, quantity: "all" });
}
