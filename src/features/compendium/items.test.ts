// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { createCatalog } from "../../domain/catalog";
import type { ItemDefinition } from "../../domain/types";
import { defaultAdditionalItemFilters, handleCompendiumItemFilterAction, handleCompendiumItemFilterChange, renderCompendiumItemFormModal, renderCompendiumItemsManager, type ItemFeatureDependencies, type ItemFeatureState } from "./items";
import { renderCompendiumInPlace, shouldRefreshCompendiumSearch } from "./renderInPlace";

const item: ItemDefinition = { id: "item.test", packId: "local", type: "item", name: "Armadura Fortificada Completa (Full Fortified Armor)", summary: "Proteção", category: "armadura", tier: 4, weight: 0 };
function itemState(): ItemFeatureState {
  return { compendiumItemSearch: "", compendiumItemFilter: "todos", compendiumItemTierFilter: "todos", compendiumItemAdditionalFilters: { ...defaultAdditionalItemFilters }, itemDefinitionModalOpen: false };
}
function render(items: ItemDefinition[], state = itemState()) {
  return renderCompendiumItemsManager({
    state,
    catalog: createCatalog([], items),
    itemFilterLabels: { todos: "Tudo", arma: "Armas", armadura: "Armaduras", consumivel: "Consumíveis", equipamento: "Equipamentos", loot: "Loot" },
    escapeHtml: (value: string) => value,
    renderEmptyInline: (value: string) => value,
    getPackDisplayName: (packId: string) => packId === "core" ? "Core · Itens" : packId
  } as ItemFeatureDependencies);
}

describe("Compendium item previews", () => {
  it("renders fixed and derived mechanics in the custom item editor", () => {
    const configured: ItemDefinition = { ...item, combatModifiers: { minor: 10, major: 31 }, derivedDefenseModifiers: [{ field: "minor", source: { kind: "spellcast-attribute" } }], weaponProfile: { category: "primaria", attackTrait: "int", range: "longe", damage: "d8", damageType: "magico", burden: 1 }, armorProfile: { armor: 5, minorThreshold: 10, majorThreshold: 31 } };
    const html = renderCompendiumItemFormModal({ state: { ...itemState(), itemDefinitionModalOpen: true, editingCompendiumItemId: configured.id }, catalog: createCatalog([], [configured]), itemFilterLabels: { todos: "Tudo", arma: "Armas", armadura: "Armaduras", consumivel: "Consumíveis", equipamento: "Equipamentos", loot: "Loot" }, escapeHtml: (value) => value } as ItemFeatureDependencies);
    expect(html).toContain("Valores derivados");
    expect(html).toContain('data-item-derived-source');
    expect(html).toContain('value="spellcast-attribute" selected');
    expect(html).toContain('data-compendium-item-modifier-minor type="number" step="1" value="10"');
  });
  it("reuses the shared card and retains local actions outside its button", () => {
    const html = render([item]);
    expect(html).toContain("inventory-art-card");
    expect(html).toContain("inventory-card-symbol");
    expect(html).toContain(item.name);
    expect(html).toContain('data-compendium-item-preview-id="item.test"');
    expect(html).toContain('data-action="edit-compendium-item"');
    expect(html).toContain('data-action="delete-compendium-item"');
    expect(html).toContain('</button><div class="compendium-card-result-actions">');
    expect(html).toContain("data-compendium-dynamic");
  });
  it("offers personal adjustments without destructive Pack actions and renders all items", () => {
    const html = render(Array.from({ length: 180 }, (_, index) => ({ ...item, id: `item.${index}`, packId: "pack" })));
    expect(html.match(/inventory-art-card/g)).toHaveLength(180);
    expect(html).toContain("Conteúdo do Pack");
    expect(html).toContain("Ajustar para mim");
    expect(html).toContain('data-action="duplicate-compendium-item"');
    expect(html).not.toContain('data-action="delete-compendium-item"');
  });
});

const weapon: ItemDefinition = { ...item, id: "weapon.core", packId: "core", name: "Adaga", category: "arma", tier: 1, weaponProfile: { category: "primaria", attackTrait: "cha", range: "corpo-a-corpo", damage: "d8", damageType: "fisico", burden: 1 } };
const wand: ItemDefinition = { ...weapon, id: "wand.hope", packId: "hope", name: "Cajado", weaponProfile: { ...weapon.weaponProfile!, attackTrait: "conjuracao", range: "muito-longe", damageType: "magico" } };
const hybrid: ItemDefinition = { ...wand, id: "weapon.local", packId: "local", tier: 2, name: "Adaga arcana", weaponProfile: { ...wand.weaponProfile!, damageType: "fisico-ou-magico" } };
const legacy: ItemDefinition = { ...hybrid, id: "weapon.legacy", name: "Adaga antiga", summary: "Conjuração, Muito longe e dano mágico", weaponProfile: undefined };
const catalogItems = [weapon, wand, hybrid, legacy, item];

function resultIds(root: HTMLElement): string[] {
  return [...root.querySelectorAll<HTMLElement>("[data-compendium-item-preview-id]")].map((result) => result.dataset.compendiumItemPreviewId!);
}

describe("Filtros de itens do Compendium", () => {
  it.each([
    [{ attackTrait: "conjuracao" }, [wand.id, hybrid.id]],
    [{ range: "corpo-a-corpo" }, [weapon.id]],
    [{ damageType: "fisico" }, [weapon.id, hybrid.id]],
    [{ damageType: "magico" }, [wand.id, hybrid.id]],
    [{ packId: "core" }, [weapon.id]],
    [{ packId: "local" }, [hybrid.id, legacy.id, item.id]],
    [{ attackTrait: "sem-informacao", range: "sem-informacao", damageType: "sem-informacao" }, [legacy.id, item.id]]
  ])("usa somente dados estruturados para %j", (filters, expected) => {
    const root = document.createElement("div");
    root.innerHTML = render(catalogItems, { ...itemState(), compendiumItemAdditionalFilters: { ...defaultAdditionalItemFilters, ...filters } });
    expect(resultIds(root)).toEqual(expected);
  });

  it("combina origem, texto, categoria, nível e perfil e atualiza contador e estado vazio", () => {
    const state = { ...itemState(), compendiumItemSearch: "adaga", compendiumItemFilter: "arma" as const, compendiumItemTierFilter: "2", compendiumItemAdditionalFilters: { packId: "local", attackTrait: "conjuracao", range: "muito-longe", damageType: "magico" } };
    const root = document.createElement("div");
    root.innerHTML = render(catalogItems, state);
    expect(resultIds(root)).toEqual([hybrid.id]);
    expect(root.querySelector(".compendium-results-heading strong")?.textContent).toBe("1");
    state.compendiumItemTierFilter = "1";
    root.innerHTML = render(catalogItems, state);
    expect(resultIds(root)).toEqual([]);
    expect(root.querySelector(".compendium-results-heading strong")?.textContent).toBe("0");
    expect(root.textContent).toContain("Nenhum item encontrado com os filtros atuais.");
  });

  it("volta para Todos quando a origem selecionada desaparece", () => {
    const state = itemState();
    state.compendiumItemAdditionalFilters.packId = "core";
    const root = document.createElement("div");
    root.innerHTML = render([wand, hybrid], state);
    expect(state.compendiumItemAdditionalFilters.packId).toBe("todos");
    expect(root.querySelector<HTMLSelectElement>("[data-compendium-item-select='packId']")?.value).toBe("todos");
    expect(resultIds(root)).toEqual([wand.id, hybrid.id]);
  });

  it("preserva controles, foco e seleção em atualizações incrementais e limpa somente os filtros", () => {
    const state = itemState();
    const root = document.createElement("div");
    document.body.append(root);
    try {
      root.innerHTML = render(catalogItems, state);
      const refresh = () => { expect(renderCompendiumInPlace(root, render(catalogItems, state))).toBe(true); };
      const search = root.querySelector<HTMLInputElement>("[data-compendium-item-search]")!;
      const damage = root.querySelector<HTMLSelectElement>("[data-compendium-item-select='damageType']")!;
      search.focus();
      search.value = state.compendiumItemSearch = "Adaga";
      search.setSelectionRange(1, 3);
      if (shouldRefreshCompendiumSearch(true)) refresh();
      expect(resultIds(root)).toHaveLength(catalogItems.length);
      if (shouldRefreshCompendiumSearch(false)) refresh();
      expect(resultIds(root)).toEqual([weapon.id, hybrid.id, legacy.id]);
      damage.value = "magico";
      expect(handleCompendiumItemFilterChange(damage, state, refresh)).toBe(true);
      expect(resultIds(root)).toEqual([hybrid.id]);
      expect(document.activeElement).toBe(search);
      expect([search.selectionStart, search.selectionEnd]).toEqual([1, 3]);
      expect(root.querySelector("[data-compendium-item-select='damageType']")).toBe(damage);

      const category = root.querySelector<HTMLButtonElement>("[data-compendium-item-filter='arma']")!;
      category.focus();
      expect(handleCompendiumItemFilterAction(category, state, refresh)).toBe(true);
      expect(category.getAttribute("aria-pressed")).toBe("true");
      expect(document.activeElement).toBe(category);
      search.value = state.compendiumItemSearch = "";
      refresh();
      expect(resultIds(root)).toEqual([wand.id, hybrid.id]);
      search.value = state.compendiumItemSearch = "Adaga";
      const reset = root.querySelector<HTMLButtonElement>("[data-action='clear-compendium-item-filters']")!;
      expect(handleCompendiumItemFilterAction(reset, state, refresh)).toBe(true);
      expect(search.value).toBe("Adaga");
      expect(damage.value).toBe("todos");
      expect(category.getAttribute("aria-pressed")).toBe("false");
      expect(root.querySelector("[data-compendium-item-search]")).toBe(search);
      expect(resultIds(root)).toEqual([weapon.id, hybrid.id, legacy.id]);
    } finally {
      root.remove();
    }
  });
});
