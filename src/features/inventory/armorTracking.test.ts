// @vitest-environment happy-dom
import { describe, expect, it, vi, afterEach } from "vitest";
import { createCatalog } from "../../domain/catalog";
import { demoCharacter } from "../../domain/demoCharacter";
import type { Character, InventoryEntry, ItemDefinition } from "../../domain/types";
import { parseCharacterImport } from "../character-transfer/characterTransfer";
import { buildBackupBundle, parseBackupBundle, snapshotFromBackup } from "../local-backup/localBackup";
import { resolveCharacterSheet } from "../player/sheetModifiers";
import { applyRestMoves } from "../rest/restRules";
import { getArmorMarks, reconcileArmorInventory, setArmorMarks } from "./armorTracking";
import { getArmorResource } from "./combatModifiers";
import { describeEquipmentChanges, projectInventoryMove } from "./inventoryMovement";
import { addItemToContainer, cancelArmorReplacement, handleArmorReplacementAction, mergeInventoryStacks, moveItemToCompartment, type InventoryActionDependencies } from "./inventoryActions";
import * as inventory from "./inventoryModel";

const armor: ItemDefinition = { type: "item", id: "fixture.armor", packId: "local", name: "Armadura de teste", summary: "Peça individual para teste.", category: "armadura", weight: 3, combatModifiers: { armor: 5 } };
const shield: ItemDefinition = { ...armor, id: "fixture.shield", category: "arma", name: "Escudo de teste", weight: 1, combatModifiers: { armor: 2 } };
const heavy: ItemDefinition = { ...armor, id: "fixture.heavy", name: "Placas pesadas", weight: 5, combatModifiers: { armor: 11 } };
const catalog = createCatalog([], [armor, shield, heavy]);

function fixture(entries: InventoryEntry[], value = 3): Character {
  const base = structuredClone(demoCharacter);
  return {
    ...base, defense: { evasion: 10, armor: 0, minor: 0, major: 0 },
    resources: [{ id: "armor-slots", label: "Armadura", max: 5, value, tone: "focus" }],
    inventory: { capacity: 10, entries, compartments: [
      { id: "equipped", name: "Equipados" }, { id: "backpack", name: "Mochila", capacity: 10 },
      { id: "horse", name: "Cavalo", capacity: 3 }, { id: "bag", name: "Bolsa", capacity: 8 }
    ] }
  };
}

function piece(id: string, compartmentId = "equipped", item = armor): InventoryEntry {
  return { id, definitionId: item.id, compartmentId, quantity: 1 };
}

function move(character: Character, entryId: string, destinationId: string, quantity: 1 | "all" = 1) {
  const projected = projectInventoryMove(character, catalog, { entryId, destinationId, quantity });
  if (!projected.ok) throw new Error(projected.error);
  return resolveCharacterSheet(projected.character, catalog).character;
}

function actions(character: Character): InventoryActionDependencies {
  return {
    ...inventory, catalog, state: { character, addItemCatalogFilter: "todos", addItemCatalogTierFilter: "todos", addItemCatalogSearch: "", addContainerOpen: false },
    findItem: (id) => catalog.items.find((item) => item.id === id),
    getItemEntries: (current) => inventory.getInventoryItemEntries(current, catalog),
    saveCharacter: vi.fn(async (next) => { Object.assign(next, resolveCharacterSheet(next, catalog).character); }),
    render: vi.fn()
  };
}

afterEach(() => { document.body.replaceChildren(); });

describe("marcas por peça de armadura", () => {
  it("migra marcas uma vez e separa uma pilha legada em peças estáveis no mesmo local", () => {
    const base = fixture([piece("a"), { definitionId: armor.id, compartmentId: "backpack", quantity: 2 }]);
    const migrated = resolveCharacterSheet(base, catalog).character;
    expect(migrated.inventory.entries.map(({ id, armorSlotsMarked, quantity, compartmentId }) => [id, armorSlotsMarked, quantity, compartmentId]))
      .toEqual([["a", 3, 1, "equipped"], ["armor.1.0", 0, 1, "backpack"], ["armor.1.1", 0, 1, "backpack"]]);
    expect(reconcileArmorInventory(migrated, catalog)).toBe(migrated);
    expect(reconcileArmorInventory(base, catalog).inventory.entries).toEqual(migrated.inventory.entries);
  });

  it("adia a migração sem Pack, restaura ao reinstalar e limpa as marcas antigas sem peça identificável", () => {
    const base = fixture([piece("a")]);
    const missing = createCatalog([], []);
    const deferred = resolveCharacterSheet(base, missing);
    expect(deferred.armorPending).toBe(true);
    expect(deferred.character.inventory.armorTracking).toBeUndefined();
    expect(getArmorResource(deferred.character)).toMatchObject({ value: 3, max: 5 });
    const restored = resolveCharacterSheet(deferred.character, catalog).character;
    expect(restored.inventory.entries[0].armorSlotsMarked).toBe(3);
    expect(resolveCharacterSheet(restored, missing).character.inventory.entries[0].armorSlotsMarked).toBe(3);
    expect(getArmorMarks(resolveCharacterSheet(fixture([piece("shield", "equipped", shield)]), catalog).character)).toBe(0);
  });

  it("troca A → B → A em um contêiner cheio e repara só a peça ativa", () => {
    const original = resolveCharacterSheet(fixture([piece("a"), piece("b", "horse"), piece("shield", "equipped", shield)]), catalog).character;
    const swapped = setArmorMarks(move(original, "b", "equipped", "all"), 4);
    expect(getArmorResource(swapped)).toMatchObject({ value: 4, max: 7 });
    expect(describeEquipmentChanges(original, swapped, catalog)).toContain("vai para Cavalo");
    const restored = move(swapped, "a", "equipped");
    expect(getArmorMarks(restored)).toBe(3);
    expect(applyRestMoves(restored, "short", [{ id: "repair-armor", roll: 1 }]).inventory.entries[0].armorSlotsMarked).toBe(1);
    const repaired = applyRestMoves(restored, "long", [{ id: "repair-armor" }]);
    expect(getArmorMarks(repaired)).toBe(0);
    expect(repaired.inventory.entries.find(({ id }) => id === "b")?.armorSlotsMarked).toBe(4);
    expect(getArmorMarks(move(repaired, "b", "equipped"))).toBe(4);
  });

  it("pede destino para a peça anterior quando a origem é a Mochila ou não cabe, e respeita o teto de 12", () => {
    const base = resolveCharacterSheet(fixture([piece("a", "equipped", heavy), piece("b", "horse"), piece("legacy", "backpack"), piece("shield", "equipped", shield)]), catalog).character;
    expect(getArmorResource(base)?.max).toBe(12);
    for (const entryId of ["b", "legacy"]) {
      const result = projectInventoryMove(base, catalog, { entryId, destinationId: "equipped", quantity: 1 });
      expect(result).toMatchObject({ ok: false, replacement: { destinations: [{ id: "bag" }] } });
    }
    expect(projectInventoryMove(base, catalog, { entryId: "a", destinationId: "backpack", quantity: 1 })).toMatchObject({ ok: false });
    const removed = setArmorMarks(move(base, "a", "bag"), 2);
    expect(getArmorMarks(removed)).toBe(2);
    expect(removed.inventory.entries[0].armorSlotsMarked).toBe(3);
    expect(getArmorMarks(move(removed, "a", "equipped"))).toBe(3);
  });

  it("adiciona uma nova armadura, pede destino e preserva as duas peças em cancelamento ou falha", async () => {
    const base = resolveCharacterSheet(fixture([piece("a")]), catalog).character;
    const deps = actions(base);
    deps.state.addItemToCompartmentId = "equipped";
    deps.state.addingDefinitionItemId = armor.id;
    document.body.innerHTML = '<input data-add-item-quantity value="1">';
    await addItemToContainer(deps);
    expect(deps.state.armorReplacement?.track).toBe("0/5");
    expect(deps.saveCharacter).not.toHaveBeenCalled();
    expect(cancelArmorReplacement(deps)).toBe(true);
    expect(deps.state.character).toBe(base);
    await addItemToContainer(deps);
    document.body.innerHTML = '<section class="armor-replacement-modal"><select data-armor-replacement-destination><option value="horse" selected>Cavalo</option></select><button data-action="confirm-armor-replacement"></button></section>';
    const button = document.querySelector("button")!;
    const save = deps.saveCharacter;
    deps.saveCharacter = vi.fn(async () => { throw new Error("disco"); });
    handleArmorReplacementAction(button, deps);
    await vi.waitFor(() => expect(deps.state.inventoryFeedback?.error).toBe(true));
    expect(deps.state.character).toBe(base);
    deps.saveCharacter = save;
    handleArmorReplacementAction(button, deps);
    await vi.waitFor(() => expect(deps.state.armorReplacement).toBeUndefined());
    const [stored, added] = deps.state.character!.inventory.entries;
    expect(stored).toMatchObject({ id: "a", compartmentId: "horse", armorSlotsMarked: 3 });
    expect(added).toMatchObject({ quantity: 1, compartmentId: "equipped", armorSlotsMarked: 0 });
    expect(added.id).not.toBe(stored.id);

    await moveItemToCompartment({ entryId: added.id!, destinationId: "horse", quantity: "all" }, deps);
    expect(deps.state.character!.inventory.entries.find(({ id }) => id === added.id)?.compartmentId).toBe("equipped");
    await mergeInventoryStacks(added.id, stored.id, deps);
    expect(deps.state.character!.inventory.entries).toHaveLength(2);
  });

  it("mantém o desgaste no JSON compartilhável e no backup mesmo quando a trilha é antiga", () => {
    const saved = setArmorMarks(resolveCharacterSheet(fixture([piece("a"), piece("b", "horse")]), catalog).character, 2);
    const snapshot = { characters: [saved], definitions: [armor], installedPacks: [], overrides: [] };
    const imported = parseCharacterImport(JSON.stringify(saved), new Set());
    const backup = snapshotFromBackup(parseBackupBundle(JSON.stringify(buildBackupBundle(snapshot, "0.47.1")))).characters[0];
    for (const copy of [imported, backup]) {
      expect(copy.inventory).toEqual(saved.inventory);
      const staleTrack = { ...copy, resources: copy.resources.map((resource) => ({ ...resource, value: 0 })) };
      expect(getArmorResource(resolveCharacterSheet(staleTrack, catalog).character)?.value).toBe(2);
    }
  });

  it("impede a união de armaduras iguais e conserva a capacidade inteira da trilha", async () => {
    const base = resolveCharacterSheet(fixture([piece("a", "bag"), piece("b", "bag")]), catalog).character;
    const deps = actions(base);
    await mergeInventoryStacks("a", "b", deps);
    expect(deps.saveCharacter).not.toHaveBeenCalled();
    expect(deps.state.character?.inventory.entries).toHaveLength(2);
    const fractional = { ...armor, combatModifiers: { armor: 4.5 } };
    const prepared = resolveCharacterSheet(fixture([piece("a")]), createCatalog([], [fractional]));
    expect(prepared.defense.armor).toBe(4);
    expect(getArmorResource(prepared.character)?.max).toBe(4);
  });
});
