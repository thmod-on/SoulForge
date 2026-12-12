// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { createCatalog } from "../../domain/catalog";
import { demoCharacter } from "../../domain/demoCharacter";
import type { CardDefinition, DomainDefinition } from "../../domain/types";
import { handleCompendiumCardDelete, renderCompendiumCardsManager, renderDeleteCompendiumCardModal, type CardFeatureDependencies } from "./cards";
import { renderCompendiumInPlace } from "./renderInPlace";

const valor: DomainDefinition = { id: "valor", packId: "test", type: "domain", name: "Valor", summary: "", color: "#111" };
const card: CardDefinition = { id: "card.test.one", domainId: valor.id, packId: "local", type: "card", name: "Carta local 1", summary: "", tier: 1, cardType: "acao", effect: "" };
const second = { ...card, id: "card.test.two", name: "Carta local 2" };
const other = { ...card, id: "card.test.other", domainId: "outro", packId: "test", name: "Carta de outro domínio" };

function mount(domain: string) {
  const root = document.createElement("div");
  document.body.append(root);
  const deps: CardFeatureDependencies = {
    state: { compendiumDomainFilter: domain, compendiumTierFilter: "1", compendiumCardSearch: "", cardModalOpen: false },
    catalog: createCatalog([], [valor, card, second, other]),
    escapeHtml: String,
    renderEmptyInline: String,
    saveCustomDefinition: vi.fn(),
    saveCardMarkerOverride: vi.fn(),
    deleteCustomDefinition: vi.fn(async (id) => { deps.catalog = createCatalog([], deps.catalog.definitions.filter((definition) => definition.id !== id)); }),
    refreshCatalog: vi.fn(),
    render: vi.fn()
  };
  root.innerHTML = renderCompendiumCardsManager(deps) + renderDeleteCompendiumCardModal(deps);
  const act = (selector: string) => {
    const target = root.querySelector<HTMLElement>(selector);
    if (!target) throw Error(selector);
    handleCompendiumCardDelete(target, root, () => deps, () => { renderCompendiumInPlace(root, renderCompendiumCardsManager(deps)); });
  };
  return { root, deps, act };
}

afterEach(() => { document.body.replaceChildren(); document.body.classList.remove("has-modal"); });

it.each(["todos", "valor"])("exclui pelo ID sem recriar a lista ou perder filtros de nível e domínio %s", async (domain) => {
  const { root, deps, act } = mount(domain);
  const input = root.querySelector("[data-compendium-card-search]");
  const surface = root.querySelector<HTMLElement>("[data-compendium-dynamic]")!;
  surface.scrollTop = 100;
  const remove = '[data-action="delete-compendium-card"][data-card-id="card.test.two"]';
  act(remove);
  expect(root.querySelector("[role=dialog]")?.textContent).toContain(second.name);
  act('[data-action="cancel-delete-compendium-card"]');
  expect(document.activeElement).toBe(root.querySelector(remove));
  act(remove);
  act('[data-action="confirm-delete-compendium-card"]');
  await vi.waitFor(() => expect(root.querySelector("[role=dialog]")).toBeNull());
  expect(root.querySelector("[data-compendium-card-search]")).toBe(input);
  expect(root.querySelector("[data-compendium-dynamic]")).toBe(surface);
  expect(surface.scrollTop).toBe(100);
  expect(root.querySelector(remove)).toBeNull();
  expect(deps.state.compendiumDomainFilter).toBe(domain);
  expect(deps.state.compendiumTierFilter).toBe("1");
  expect(deps.deleteCustomDefinition).toHaveBeenCalledExactlyOnceWith(second.id);
});

it.each([true, false])("protege carta usada por ficha ativa ou outra ficha (%s)", (current) => {
  const { root, deps, act } = mount("todos");
  const character = { ...demoCharacter, deck: { learnedCardIds: [card.id], activeCardIds: [] } };
  if (current) deps.state.character = character; else deps.state.characters = [character];
  act('[data-action="delete-compendium-card"][data-card-id="card.test.one"]');
  expect(root.querySelector("[role=dialog]")?.textContent).toContain("vinculada a uma ficha");
  expect(root.querySelector('[data-action="confirm-delete-compendium-card"]')).toBeNull();
});

it("mantém Cancelar em foco e o rodapé no diálogo enquanto a exclusão está pendente", async () => {
  const { root, deps, act } = mount("todos");
  deps.deleteCustomDefinition = vi.fn().mockRejectedValue(new Error("Falha na gravação"));
  const remove = '[data-action="delete-compendium-card"][data-card-id="card.test.one"]';
  act(remove);
  const footer = root.querySelector(".sf-modal-footer")!;
  const cancel = footer.querySelector<HTMLButtonElement>("button")!;
  const confirm = footer.querySelector<HTMLButtonElement>('[data-action="confirm-delete-compendium-card"]')!;
  expect(confirm.classList.contains("sf-action--danger")).toBe(true);
  expect(footer.querySelector("[data-card-delete-error]")).toBeNull();

  confirm.focus();
  act('[data-action="confirm-delete-compendium-card"]');
  expect(confirm.disabled).toBe(true);
  expect(document.activeElement).toBe(cancel);
  cancel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  expect(root.querySelector(".sf-modal-footer")).toBe(footer);

  await vi.waitFor(() => expect(confirm.disabled).toBe(false));
  expect(root.querySelector('[role="alert"]')?.textContent).toBeTruthy();
  cancel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  expect(document.activeElement).toBe(root.querySelector(remove));
});
