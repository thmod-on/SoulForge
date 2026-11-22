import { describe, expect, it, vi } from "vitest";
import { createCatalog } from "../../domain/catalog";
import { demoCharacter } from "../../domain/demoCharacter";
import type { FeatureDefinition } from "../../domain/types";
import { getRestResetEvents, handleRestAction, type RestActionState } from "./restActions";

const trance: FeatureDefinition = {
  id: "feature.test.elf.bottom",
  type: "feature",
  packId: "test",
  name: "Transe Celestial",
  summary: "Um movimento adicional.",
  sourceType: "ancestry",
  sourceId: "ancestry.test.elf",
  tier: "bottom",
  sheetModifiers: [{ kind: "rest-move-bonus", amount: 1 }]
};

function moveTarget(move: string): HTMLElement {
  const choice = { dataset: { restMove: move } };
  return { closest: (selector: string) => selector.includes("choose-rest-move") ? choice : undefined } as unknown as HTMLElement;
}

function actionTarget(action: string, restKind?: "short" | "long"): HTMLElement {
  const element = { dataset: { restKind } };
  return { closest: (selector: string) => selector.includes(`data-action="${action}"`) ? element : undefined } as unknown as HTMLElement;
}

describe("rest actions", () => {
  it("dispara qualquer descanso uma única vez antes do evento específico", () => {
    expect(getRestResetEvents("short")).toEqual(["any-rest", "short-rest"]);
    expect(getRestResetEvents("long")).toEqual(["any-rest", "long-rest"]);
  });

  it("permite o terceiro movimento concedido pela Feature e bloqueia o quarto", () => {
    const character = { ...demoCharacter, identity: { ...demoCharacter.identity, ancestryFeatureIds: { bottom: trance.id } } };
    const state: RestActionState = { character, restDialogKind: "short", restChoices: [{ id: "prepare" }, { id: "clear-stress", roll: 2 }] };
    const dependencies = { catalog: createCatalog([], [trance]), saveCharacter: vi.fn(), render: vi.fn() };

    expect(handleRestAction(moveTarget("repair-armor"), state, dependencies)).toBe(true);
    expect(state.restChoices).toHaveLength(3);
    expect(handleRestAction(moveTarget("tend-wounds"), state, dependencies)).toBe(true);
    expect(state.restChoices).toHaveLength(3);
    expect(dependencies.render).toHaveBeenCalledTimes(1);
  });

  it("conclui o descanso somente quando o limite ampliado estiver preenchido", async () => {
    const character = { ...demoCharacter, identity: { ...demoCharacter.identity, ancestryFeatureIds: { bottom: trance.id } } };
    const saveCharacter = vi.fn(async () => undefined);
    const dependencies = { catalog: createCatalog([], [trance]), saveCharacter, render: vi.fn() };
    const state: RestActionState = { character, restDialogKind: "long", restChoices: [{ id: "prepare" }, { id: "clear-stress" }] };

    expect(handleRestAction(actionTarget("confirm-rest"), state, dependencies)).toBe(true);
    await Promise.resolve();
    expect(saveCharacter).not.toHaveBeenCalled();

    state.restChoices.push({ id: "repair-armor" });
    expect(handleRestAction(actionTarget("confirm-rest"), state, dependencies)).toBe(true);
    await vi.waitFor(() => expect(saveCharacter).toHaveBeenCalledOnce());
    expect(state.restDialogKind).toBeUndefined();
  });

  it("abre a organização quando há Vault, descarta o rascunho ao cancelar e persiste somente na confirmação", async () => {
    const learnedCardIds = ["card-a", "card-b"];
    const character = { ...demoCharacter, deck: { ...demoCharacter.deck, learnedCardIds, activeCardIds: ["card-a"] } };
    const saveCharacter = vi.fn(async () => undefined);
    const dependencies = { catalog: createCatalog([], []), saveCharacter, render: vi.fn() };
    const state: RestActionState = { character, restChoices: [] };
    handleRestAction(actionTarget("open-rest"), state, dependencies);
    expect(state.restLoadoutStage).toBe("loadout");
    expect(state.restLoadoutDraftIds).toEqual(character.deck.activeCardIds);
    expect(state.character).toBe(character);
  });

  it("muda o tipo sem perder etapa, ordem, movimentos comuns ou d4", async () => {
    const character = { ...demoCharacter, deck: { learnedCardIds: ["a", "b", "c"], activeCardIds: ["a", "b"] } };
    const state: RestActionState = { character, restChoices: [] };
    const deps = { catalog: createCatalog([], []), saveCharacter: vi.fn(async () => {}), render: vi.fn() };
    handleRestAction(actionTarget("open-rest"), state, deps);
    state.restLoadoutDraftIds = ["c", "a"];
    handleRestAction(actionTarget("continue-rest-moves"), state, deps);
    handleRestAction(moveTarget("clear-stress"), state, deps);
    state.restChoices[0] = { id: "clear-stress", roll: 3 };
    handleRestAction(actionTarget("set-rest-kind", "long"), state, deps);
    handleRestAction(moveTarget("work-project"), state, deps);
    handleRestAction(actionTarget("set-rest-kind", "short"), state, deps);
    expect(state.restKindChangePending).toBe(true);
    handleRestAction(actionTarget("cancel-rest-kind-change"), state, deps);
    expect(state.restDialogKind).toBe("long");
    expect(state.restChoices).toHaveLength(2);
    handleRestAction(actionTarget("set-rest-kind", "short"), state, deps);
    handleRestAction(actionTarget("confirm-rest-kind-change"), state, deps);
    expect(state.restChoices).toEqual([{ id: "clear-stress", roll: 3 }]);
    expect(state.restLoadoutStage).toBe("moves");
    handleRestAction(actionTarget("back-rest-loadout"), state, deps);
    expect(state.restLoadoutStage).toBe("loadout");
    expect(state.restLoadoutDraftIds).toEqual(["c", "a"]);
    expect(state.character).toBe(character);
    expect(deps.saveCharacter).not.toHaveBeenCalled();
    handleRestAction(actionTarget("continue-rest-moves"), state, deps);
    handleRestAction(moveTarget("prepare"), state, deps);
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    await vi.waitFor(() => expect(state.restDialogKind).toBeUndefined());
    expect(state.character?.deck.activeCardIds).toEqual(["c", "a"]);
    expect(deps.saveCharacter).toHaveBeenCalledOnce();
  });

  it("permanece nos movimentos quando a personagem não tem Vault e preserva o rascunho em falha local", async () => {
    const character = { ...demoCharacter, deck: { activeCardIds: [], learnedCardIds: [] } };
    const state: RestActionState = { character, restChoices: [] };
    const deps = { catalog: createCatalog([], []), saveCharacter: vi.fn().mockRejectedValue(new Error("local")), render: vi.fn() };
    handleRestAction(actionTarget("open-rest"), state, deps);
    handleRestAction(actionTarget("set-rest-kind", "long"), state, deps);
    handleRestAction(actionTarget("set-rest-kind", "short"), state, deps);
    expect(state.restLoadoutStage).toBe("moves");
    state.restChoices = [{ id: "prepare" }, { id: "prepare" }];
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    await vi.waitFor(() => expect(state.restError).toContain("Não foi possível salvar"));
    expect(state.character).toBe(character);
    expect(state.restChoices).toHaveLength(2);
  });
});
