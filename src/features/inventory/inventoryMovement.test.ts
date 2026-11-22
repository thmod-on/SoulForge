// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCatalog } from "../../domain/catalog";
import { demoCharacter } from "../../domain/demoCharacter";
import type { Character, ClassDefinition, FeatureDefinition, ItemDefinition } from "../../domain/types";
import { renderActiveFeatureEffectsContent } from "../feature-effects/renderActiveFeatureEffects";
import { getConditionalSheetModifierEffects, synchronizeCharacterSheetModifiers } from "../player/sheetModifiers";
import { bindInventoryDragEvents, consumeInventoryDragClickSuppression } from "./bindInventoryDrag";
import { getGrantedWeapons } from "./grantedWeapons";
import { addItemToContainer, deleteInventoryItem, mergeInventoryStacks, moveItemToCompartment, splitInventoryItem, type InventoryActionDependencies } from "./inventoryActions";
import * as inventory from "./inventoryModel";
import { describeEquipmentChanges, projectInventoryMove, readInventoryMove, updateInventoryMovePreview } from "./inventoryMovement";
import { renderGrantedWeaponModalView } from "./renderGrantedWeapon";

const condition = { kind: "no-active-weapons" } as const;
const feature: FeatureDefinition = {
  id: "feature.test.weapon", type: "feature", name: "Arma concedida", packId: "test", summary: "", sourceType: "class", sourceId: "class.test", tier: "class",
  characterFields: [{ id: "trait", kind: "select", label: "Atributo", required: true, options: [{ value: "for", label: "Força" }, { value: "dex", label: "Agilidade" }] }],
  grantedWeapon: { name: "Golpe de teste", category: "primaria", range: "corpo-a-corpo", damageType: "fisico", attackTraitFieldId: "trait", damageDicePerProficiency: [8, 6], condition },
  sheetModifiers: [{ kind: "defense", field: "evasion", amount: 1, condition }]
};
const characterClass: ClassDefinition = { id: "class.test", type: "class", packId: "test", name: "Classe de teste", summary: "", startingEvasion: 10, startingHitPoints: 6, domainIds: ["a", "b"], featureIds: [feature.id], hopeFeatureId: "", subclassIds: ["a", "b"] };
const weapon: ItemDefinition = { id: "weapon", type: "item", packId: "test", name: "Espada", summary: "", category: "arma", weight: 2 };
const shield: ItemDefinition = { ...weapon, id: "shield", name: "Escudo", category: "equipamento", weaponProfile: { category: "secundaria", attackTrait: "for", range: "corpo-a-corpo", damage: "d4", damageType: "fisico", burden: 1 } };
const armor: ItemDefinition = { ...weapon, id: "armor", name: "Armadura", category: "armadura" };
const catalog = createCatalog([], [characterClass, feature, weapon, shield, armor]);
const withoutClass = createCatalog([], [weapon, shield, armor]);

function character(entries: Character["inventory"]["entries"]): Character {
  return {
    ...structuredClone(demoCharacter),
    identity: { ...demoCharacter.identity, primaryClassId: characterClass.id },
    defense: { ...demoCharacter.defense, evasion: 10 },
    baseDefense: { ...demoCharacter.defense, evasion: 10 },
    proficiency: 2,
    definitionSelections: [{ sourceDefinitionId: feature.id, values: { trait: "for" } }],
    inventory: { capacity: 10, entries, compartments: [
      { id: "equipped", name: "Equipados", source: "character" },
      { id: "backpack", name: "Mochila", source: "character", capacity: 10 },
      { id: "box", name: "Caixa", source: "custom", capacity: 3, accepts: ["arma"] }
    ] }
  };
}

function weaponStack(quantity: number, compartmentId = "equipped") {
  return { id: "stack", definitionId: weapon.id, quantity, compartmentId };
}

function actions(base: Character): InventoryActionDependencies {
  return {
    state: { character: base, addItemCatalogFilter: "todos", addItemCatalogTierFilter: "todos", addItemCatalogSearch: "", addContainerOpen: false },
    catalog,
    ...inventory,
    getItemEntries: (current) => inventory.getInventoryItemEntries(current, catalog),
    findItem: (id) => catalog.items.find((item) => item.id === id),
    saveCharacter: vi.fn(async () => {}),
    render: vi.fn()
  };
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("arma concedida e movimentos de inventário", () => {
  it("mantém Evasão, dano, atributo e estado coerentes ao equipar e guardar a última arma", () => {
    const base = character([weaponStack(1, "backpack"), { definitionId: armor.id, quantity: 1, equipped: true }]);
    const active = synchronizeCharacterSheetModifiers(base, catalog);
    expect(active.defense.evasion).toBe(11);
    const [grant] = getGrantedWeapons(active, catalog);
    expect(grant).toMatchObject({ damage: "2d8 + 2d6", attackTrait: { id: "for" } });
    expect(renderGrantedWeaponModalView(active, grant, String)).toContain("Editar atributo");
    expect(renderGrantedWeaponModalView(active, getGrantedWeapons({ ...active, definitionSelections: [] }, catalog)[0], String)).toContain("Escolher atributo");
    const equipped = projectInventoryMove(active, catalog, { entryId: "stack", destinationId: "equipped", quantity: "all" });
    if (!equipped.ok) throw Error(equipped.error);
    expect(describeEquipmentChanges(active, equipped.character, catalog)).toContain("−1 Evasão");
    expect(getGrantedWeapons(equipped.character, catalog)).toEqual([]);
    expect(synchronizeCharacterSheetModifiers(equipped.character, catalog).defense.evasion).toBe(10);
    const effects = getConditionalSheetModifierEffects(equipped.character, catalog);
    expect(renderActiveFeatureEffectsContent(equipped.character, [], effects, String)).toContain("Espada em Equipados");
    const removed = projectInventoryMove(equipped.character, catalog, { entryId: "stack", destinationId: "box", quantity: 1 });
    if (!removed.ok) throw Error(removed.error);
    const restored = synchronizeCharacterSheetModifiers(removed.character, catalog);
    expect(describeEquipmentChanges(equipped.character, restored, catalog)).toContain("+1 Evasão");
    expect(getGrantedWeapons(restored, catalog)[0]?.attackTrait?.id).toBe("for");
    expect(synchronizeCharacterSheetModifiers(restored, catalog).defense.evasion).toBe(11);
    expect(restored.baseDefense?.evasion).toBe(10);
    expect(synchronizeCharacterSheetModifiers(restored, withoutClass).defense.evasion).toBe(10);
    expect(getGrantedWeapons(restored, withoutClass)).toEqual([]);
  });

  it("reconhece escudo secundário, equipamento legado e item equipado indisponível", () => {
    for (const definitionId of [shield.id, weapon.id, "missing"]) {
      const base = character([{ definitionId, quantity: 1, equipped: true }]);
      expect(getGrantedWeapons(base, catalog)).toEqual([]);
      expect(getConditionalSheetModifierEffects(base, catalog)[0]).toMatchObject({ active: false, reason: expect.any(String) });
    }
    expect(getConditionalSheetModifierEffects(character([{ definitionId: "missing", quantity: 1, equipped: true }]), catalog)[0]?.reason).toContain("indisponível");
  });

  it("valida quantidade, capacidade e categoria a partir da mesma projeção do botão e do arraste", () => {
    const base = character([weaponStack(2), { id: "secondary", definitionId: shield.id, quantity: 1, compartmentId: "equipped" }]);
    expect(projectInventoryMove(base, catalog, { entryId: "stack", destinationId: "box", quantity: "all" })).toMatchObject({ ok: false, error: expect.stringContaining("espaço") });
    expect(projectInventoryMove(base, catalog, { entryId: "secondary", destinationId: "box", quantity: 1 })).toMatchObject({ ok: false, error: expect.stringContaining("tipo") });
    expect(projectInventoryMove(base, catalog, { entryId: "stack", destinationId: "equipped", quantity: 1 }).ok).toBe(false);
    document.body.innerHTML = '<section class="item-modal"><input type="number" value="1" data-item-managed-quantity><select data-item-move-destination><option value="box" selected>Caixa</option></select><button data-action="move-item" data-inventory-entry-id="stack">Mover</button><p data-inventory-move-preview></p></section>';
    const button = document.querySelector<HTMLButtonElement>("button")!;
    const amount = document.querySelector<HTMLInputElement>("input")!;
    expect(readInventoryMove(button)).toEqual({ entryId: "stack", destinationId: "box", quantity: 1 });
    updateInventoryMovePreview(amount, base, catalog);
    expect(button.disabled).toBe(false);
    expect(document.querySelector("[data-inventory-move-preview]")?.textContent).toContain("Ao mover para Caixa");
    amount.value = "2";
    updateInventoryMovePreview(amount, base, catalog);
    expect(button.disabled).toBe(true);
  });

  it("publica somente após salvar e conserva o inventário quando a gravação falha", async () => {
    const base = character([weaponStack(1, "backpack")]);
    const deps = actions(base);
    let done!: () => void;
    deps.saveCharacter = vi.fn(() => new Promise<void>((resolve) => { done = resolve; }));
    const move = { entryId: "stack", destinationId: "equipped", quantity: "all" } as const;
    const pending = moveItemToCompartment(move, deps);
    expect(deps.state.character).toBe(base);
    await moveItemToCompartment(move, deps);
    expect(deps.saveCharacter).toHaveBeenCalledTimes(1);
    done();
    await pending;
    expect(deps.state.character?.inventory.entries[0]?.compartmentId).toBe("equipped");
    expect(deps.state.inventoryFeedback?.message).toContain("−1 Evasão");
    const saved = deps.state.character;
    deps.saveCharacter = vi.fn(async () => { throw Error("disco"); });
    await moveItemToCompartment({ ...move, destinationId: "backpack" }, deps);
    expect(deps.state.character).toBe(saved);
    expect(deps.state.inventoryFeedback).toMatchObject({ error: true });
  });

  it("reavalia adição, separação, união e descarte sem criar pilha para o golpe", async () => {
    const deps = actions(character([]));
    deps.state.addItemToCompartmentId = "equipped";
    deps.state.addingDefinitionItemId = shield.id;
    document.body.innerHTML = '<input type="number" value="2" data-add-item-quantity><input type="number" value="1" data-item-managed-quantity>';
    await addItemToContainer(deps);
    const first = deps.state.character!.inventory.entries[0]!;
    expect(deps.state.inventoryFeedback?.message).toContain("inativo");
    await splitInventoryItem(first.id, deps);
    const second = deps.state.character!.inventory.entries[1]!;
    await mergeInventoryStacks(second.id, first.id, deps);
    expect(deps.state.character!.inventory.entries).toHaveLength(1);
    await deleteInventoryItem(first.id, deps);
    expect(deps.state.character!.inventory.entries).toEqual([]);
    expect(getGrantedWeapons(deps.state.character!, catalog)).toHaveLength(1);
    expect(deps.state.inventoryFeedback?.message).toContain("+1 Evasão");
  });

  it("antecipa o impacto no arraste de toque e consulta o alvo de novo na soltura", () => {
    const base = character([weaponStack(1, "backpack")]);
    document.body.innerHTML = '<section class="inventory-compartment" data-compartment-id="equipped"><button data-compartment-id="equipped">Adicionar</button><p data-inventory-drop-preview hidden></p></section><button data-inventory-entry-id="stack" data-item-compartment-id="backpack"><strong>Espada</strong></button>';
    const tile = document.querySelector<HTMLElement>("[data-inventory-entry-id]")!;
    const add = document.querySelector<HTMLElement>(".inventory-compartment button")!;
    const hit = vi.fn((x: number) => x >= 20 ? [add] : []);
    Object.defineProperty(document, "elementsFromPoint", { value: hit, configurable: true });
    const moveItemToCompartment = vi.fn(async () => {});
    bindInventoryDragEvents({ getCatalog: () => catalog, getCharacter: () => base, moveItemToCompartment, mergeInventoryStacks: vi.fn(async () => {}) });
    const pointer = (type: string, clientX: number, target: EventTarget = document) =>
      target.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, bubbles: true, clientX }));
    pointer("pointerdown", 0, tile);
    pointer("pointermove", 25);
    expect(document.querySelector("[data-inventory-drop-preview]")?.textContent).toContain("−1 Evasão");
    pointer("pointerup", 0);
    expect(moveItemToCompartment).not.toHaveBeenCalled();
    expect(consumeInventoryDragClickSuppression(new MouseEvent("click", { detail: 1 }))).toBe(true);
    pointer("pointerdown", 0, tile);
    pointer("pointermove", 25);
    pointer("pointercancel", 25);
    expect(document.querySelector("[data-inventory-drop-preview]")?.hasAttribute("hidden")).toBe(true);
    pointer("pointerdown", 0, tile);
    pointer("pointerup", 0);
    expect(consumeInventoryDragClickSuppression(new MouseEvent("click", { detail: 1 }))).toBe(false);
    pointer("pointerdown", 0, tile);
    pointer("pointermove", 25);
    pointer("pointerup", 25);
    expect(hit).toHaveBeenLastCalledWith(25, 0);
    expect(moveItemToCompartment).toHaveBeenCalledWith({ entryId: "stack", destinationId: "equipped", quantity: "all" });
  });
});
