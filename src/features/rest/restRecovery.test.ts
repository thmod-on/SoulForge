// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { createCatalog } from "../../domain/catalog";
import { demoCharacter } from "../../domain/demoCharacter";
import type { Character, CommunityDefinition, FeatureDefinition } from "../../domain/types";
import { renderRestModal, updateRestRollFeedback } from "./renderRest";
import { handleRestAction, handleRestRollInput, type RestActionState } from "./restActions";
import type { RestKind, RestMoveChoice } from "./restRules";

const community: CommunityDefinition = {
  id: "community.recovery-fixture", type: "community", packId: "test", name: "Comunidade de teste",
  summary: "Origem para testes.", adjectives: ["forte", "atenta", "curiosa", "firme", "calma", "constante"], featureId: "feature.recovery-fixture"
};
const recovery: FeatureDefinition = {
  id: community.featureId, type: "feature", packId: community.packId, name: "Resistente", summary: "Texto informativo.",
  sourceType: "community", sourceId: community.id, tier: "community", restRecovery: { resourceId: "hp", amount: 1 }
};
const trance: FeatureDefinition = {
  id: "feature.recovery-fixture.trance", type: "feature", packId: "test", name: "Transe Celestial",
  summary: "Um movimento adicional.", sourceType: "ancestry", sourceId: "ancestry.recovery-fixture", tier: "bottom",
  sheetModifiers: [{ kind: "rest-move-bonus", amount: 1 }]
};
const catalog = createCatalog([], [community, recovery, trance]);
const wounds = { id: "tend-wounds" } as const;
const prepare = { id: "prepare" } as const;

function character(marks: number, hasTrance = false): Character {
  return {
    ...structuredClone(demoCharacter),
    identity: { ...demoCharacter.identity, level: 1, community: "Frostborne", primaryCommunityId: community.id,
      ancestryFeatureIds: hasTrance ? { bottom: trance.id } : undefined },
    resources: demoCharacter.resources.map((resource) => resource.id === "hp" ? { ...resource, value: marks } : { ...resource }),
    deck: { activeCardIds: [], learnedCardIds: [] }
  };
}

function setup(marks: number, kind: RestKind, choices: RestMoveChoice[], hasTrance = false) {
  const original = character(marks, hasTrance);
  const state: RestActionState = { character: original, restDialogKind: kind, restChoices: choices };
  const deps = { catalog, saveCharacter: vi.fn(async (_character: Character) => {}), render: vi.fn() };
  const preview = () => renderRestModal(state.character, state.restDialogKind, state.restChoices, state.restError, { ...deps, escapeHtml: String });
  return { original, state, deps, preview };
}

function actionTarget(action: string, index?: number): HTMLElement {
  return { closest: (selector: string) => selector.includes('data-action="' + action + '"')
    ? { dataset: { restChoiceIndex: String(index) } } : null } as unknown as HTMLElement;
}

function enterRoll(value: string, state: RestActionState): void {
  const input = { matches: () => true, dataset: { restRollIndex: "0" }, value } as unknown as HTMLInputElement;
  expect(handleRestRollInput(input, state)).toBe(true);
}

function marksOf(value: Character | undefined): number | undefined {
  return value?.resources.find(({ id }) => id === "hp")?.value;
}

function recoveryText(html: string): string {
  return html.match(/data-rest-recovery-preview>([^<]*)<\/p>/)?.[1] ?? "";
}

describe("recuperação da comunidade no descanso", () => {
  it.each(["short", "long"] as const)("limpa um PV fora dos movimentos no descanso %s", async (kind) => {
    const { state, deps, preview, original } = setup(3, kind, [prepare, prepare]);
    expect(recoveryText(preview())).toMatch(/Resistente.*1 PV adicional/i);
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    await vi.waitFor(() => expect(state.restDialogKind).toBeUndefined());
    expect(deps.saveCharacter).toHaveBeenCalledOnce();
    expect(marksOf(state.character)).toBe(2);
    expect(marksOf(original)).toBe(3);
  });

  it("recalcula a prévia de acordo com o d4 digitado e volta a aguardar quando o valor é inválido", async () => {
    const { state, deps, preview, original } = setup(4, "short", [wounds, prepare]);
    expect(recoveryText(preview())).toMatch(/Resistente.*aguardando.*d4/i);
    enterRoll("3", state);
    expect(recoveryText(preview())).toMatch(/Resistente.*0 PV adicionais/i);
    enterRoll("5", state);
    expect(recoveryText(preview())).toMatch(/Resistente.*aguardando.*d4/i);
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    expect(deps.saveCharacter).not.toHaveBeenCalled();
    enterRoll("1", state);
    expect(recoveryText(preview())).toMatch(/Resistente.*1 PV adicional/i);
    expect(marksOf(original)).toBe(4);
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    await vi.waitFor(() => expect(state.restDialogKind).toBeUndefined());
    expect(deps.saveCharacter).toHaveBeenCalledOnce();
    expect(marksOf(state.character)).toBe(1);
  });

  it("atualiza o resumo e a recuperação e limpa o erro sem recriar o campo do d4", () => {
    const { state, deps, preview } = setup(4, "short", [wounds, prepare]);
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    const root = document.createElement("div");
    document.body.append(root);
    root.innerHTML = preview();
    const input = root.querySelector<HTMLInputElement>("[data-rest-roll-index]")!;
    const status = root.querySelector("[data-rest-recovery-preview]");
    try {
      expect(status?.getAttribute("role")).toBe("status");
      expect(status?.textContent).toMatch(/aguardando.*d4/i);
      expect(root.querySelector("[data-rest-roll-result]")?.textContent).toContain("a definir");
      expect(root.querySelector("[data-rest-error]")?.textContent).toMatch(/resultado.*d4/i);
      input.focus();
      input.value = "2";
      expect(handleRestRollInput(input, state)).toBe(true);
      updateRestRollFeedback(input, state, deps.catalog);
      expect(root.querySelector("[data-rest-recovery-preview]")).toBe(status);
      expect(root.querySelector("[data-rest-roll-index]")).toBe(input);
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe("2");
      expect(status?.textContent).toMatch(/1 PV adicional/i);
      expect(root.querySelector("[data-rest-roll-result]")?.textContent).toContain("Resultado: 2");
      expect(root.querySelector("[data-rest-error]")).toBeNull();
      input.value = "";
      expect(handleRestRollInput(input, state)).toBe(true);
      updateRestRollFeedback(input, state, deps.catalog);
      expect(status?.textContent).toMatch(/aguardando.*d4/i);
      expect(root.querySelector("[data-rest-roll-result]")?.textContent).toContain("a definir");
      expect(deps.saveCharacter).not.toHaveBeenCalled();
    } finally {
      root.remove();
    }
  });

  it("usa o resultado da rolagem digital e respeita o terceiro movimento de Transe Celestial", async () => {
    const { state, deps, preview } = setup(6, "short", [wounds, prepare], true);
    handleRestAction(actionTarget("roll-rest-d4", 0), state, deps);
    const choice = state.restChoices[0];
    if (choice.id !== "tend-wounds" || !choice.roll) throw new Error("Faltou o resultado da rolagem.");
    expect(choice.roll).toBeGreaterThanOrEqual(1);
    expect(choice.roll).toBeLessThanOrEqual(4);
    expect(preview()).toContain("2/3");
    expect(recoveryText(preview())).toMatch(/Resistente.*1 PV adicional/i);
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    expect(deps.saveCharacter).not.toHaveBeenCalled();
    state.restChoices.push(prepare);
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    await vi.waitFor(() => expect(state.restDialogKind).toBeUndefined());
    expect(marksOf(state.character)).toBe(6 - (choice.roll + 1) - 1);
    expect(deps.saveCharacter).toHaveBeenCalledOnce();
  });

  it.each([0, 4])("mostra zero PV adicionais após Tratar ferimentos no descanso longo com %i PV marcados", async (marks) => {
    const { state, deps, preview } = setup(marks, "long", [wounds, prepare]);
    expect(recoveryText(preview())).toMatch(/Resistente.*0 PV adicionais/i);
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    await vi.waitFor(() => expect(state.restDialogKind).toBeUndefined());
    expect(marksOf(state.character)).toBe(0);
  });

  it.each(["ausente", "legado", "sem vínculo"] as const)("conclui sem o benefício quando o conteúdo está %s", async (scenario) => {
    const { state, deps, preview } = setup(3, "long", [prepare, prepare]);
    if (scenario === "sem vínculo") {
      state.character = { ...state.character!, identity: { ...state.character!.identity, primaryCommunityId: undefined } };
    } else if (scenario === "ausente") {
      deps.catalog = createCatalog([], []);
    } else {
      deps.catalog = createCatalog([], [community, { ...recovery, restRecovery: undefined }]);
    }
    expect(preview()).not.toContain("Resistente");
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    await vi.waitFor(() => expect(state.restDialogKind).toBeUndefined());
    expect(marksOf(state.character)).toBe(3);
  });

  it.each([
    { resourceId: "hope", amount: 1 },
    { resourceId: "hp", amount: -2 },
    { resourceId: "hp", amount: 1.5 },
    { resourceId: "hp", amount: "1" },
    { resourceId: "hp", amount: NaN },
    { resourceId: "hp" },
    null
  ])("ignora recuperação malformada recebida no catálogo sem alterar PV: %j", async (payload) => {
    const { state, deps, preview } = setup(3, "long", [prepare, prepare]);
    const malformed = { ...recovery, restRecovery: payload } as unknown as FeatureDefinition;
    deps.catalog = createCatalog([], [community, malformed]);
    expect(recoveryText(preview())).toBe("");
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    await vi.waitFor(() => expect(state.restDialogKind).toBeUndefined());
    expect(deps.saveCharacter).toHaveBeenCalledOnce();
    expect(marksOf(state.character)).toBe(3);
  });

  it("descarta a prévia ao abandonar e reabrir o descanso sem salvar", () => {
    const { state, deps, original, preview } = setup(3, "short", [prepare, prepare]);
    expect(preview()).toContain("Resistente");
    handleRestAction(actionTarget("open-rest"), state, deps);
    expect(state.restChoices).toEqual([]);
    expect(state.character).toBe(original);
    expect(deps.saveCharacter).not.toHaveBeenCalled();
  });

  it("mantém a ficha intacta até confirmar novamente após uma falha", async () => {
    const { state, deps, original } = setup(3, "short", [prepare, prepare]);
    deps.saveCharacter.mockRejectedValueOnce(new Error("falha local"));
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    await vi.waitFor(() => expect(state.restError).toContain("Não foi possível salvar"));
    expect(deps.saveCharacter).toHaveBeenCalledOnce();
    expect(state.restChoices).toEqual([prepare, prepare]);
    expect(state.character).toBe(original);
    expect(marksOf(state.character)).toBe(3);
    handleRestAction(actionTarget("confirm-rest"), state, deps);
    await vi.waitFor(() => expect(state.restDialogKind).toBeUndefined());
    expect(deps.saveCharacter).toHaveBeenCalledTimes(2);
    expect(marksOf(state.character)).toBe(2);
  });
});
