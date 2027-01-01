// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { createCatalog } from "../../domain/catalog";
import { demoCharacter } from "../../domain/demoCharacter";
import { endMartialStance, resolveMartialStance } from "../../domain/martialStance";
import type { Character, ClassDefinition, FeatureDefinition, PackManifest, SubclassDefinition } from "../../domain/types";
import { parseCharacterImport } from "../character-transfer/characterTransfer";
import { getActiveGameMarkers, synchronizeGameMarkers } from "../game-markers/gameMarkerSync";
import { renderGameMarkers } from "../game-markers/renderGameMarkers";
import { validatePackBundle } from "../packs/packValidation";
import { resolveCharacterSheet } from "../player/sheetModifiers";
import { projectRest } from "../rest/restProjection";
import { storeStanceChoices } from "./martialStances";
import { renderKnownStances } from "./renderMartialStances";
import { assumeMartialStance, getStancePlay, recoverMartialFocus } from "./stancePlay";
import { handleMartialStanceAction, renderMartialStanceEffect } from "./stancePlayUi";

const manifest: PackManifest = { id: "test", name: "Teste", description: "Teste", version: "1.0.0" };
const feature: FeatureDefinition = {
  id: "feature.test.stances", type: "feature", packId: "test", sourceId: "subclass.test", sourceType: "subclass", tier: "foundation", name: "Posturas", summary: "",
  martialStancePlay: { focusMarkerId: "focus", stressSwitchFeatureId: "feature.test.flow" },
  gameMarkers: [{ id: "focus", kind: "counter", label: "Foco", initialValue: 0, max: 6 }],
  martialStances: [
    { id: "one", name: "Uma", tier: 1, description: "Um efeito de mesa." },
    { id: "two", name: "Duas", tier: 1, description: "Outro efeito." },
    { id: "anchored", name: "Ancorada", tier: 2, description: "Limiar e proteção contra movimento.", defenseModifiers: { minor: 2, major: 2 } },
    { id: "aggressive", name: "Agressiva", tier: 2, description: "Penalidade e um efeito de ataque.", defenseModifiers: { evasion: -1 } }
  ]
};
const flow: FeatureDefinition = { id: "feature.test.flow", type: "feature", packId: "test", sourceId: feature.sourceId, sourceType: "subclass", tier: "mastery", name: "Fluxo", summary: "" };
const classDef: ClassDefinition = { id: "class.test", type: "class", packId: "test", name: "Teste", summary: "", domainIds: ["domain.one", "domain.two"], startingEvasion: 10, startingHitPoints: 6, featureIds: [], hopeFeatureId: "", subclassIds: [feature.sourceId, "subclass.other"] };
const subclass: SubclassDefinition = { id: feature.sourceId, type: "subclass", packId: "test", classId: classDef.id, name: "Teste", summary: "", foundationFeatureIds: [feature.id], specializationFeatureIds: [], masteryFeatureIds: [flow.id] };
const catalog = createCatalog([manifest], [classDef, subclass, feature, flow]);
const empty = createCatalog([], []);
const progression: NonNullable<Character["progression"]> = { acquiredSubclassTiers: ["foundation"], attributeMarks: {}, advancementSelections: [], history: [] };
const original: Character = { ...demoCharacter, id: "character.test.stance", identity: { ...demoCharacter.identity, level: 3, primaryClassId: classDef.id, primarySubclassId: subclass.id }, progression, deck: { activeCardIds: [], learnedCardIds: [] } };
const learned = { "stance.initial.1": "one", "stance.initial.2": "two", "stance.level.2": "anchored", "stance.level.3": "aggressive" };

function mustSave(result: ReturnType<typeof assumeMartialStance>): Character {
  if ("error" in result) throw new Error(result.error);
  return result.character;
}

const make = (character = original) => synchronizeGameMarkers(storeStanceChoices(character, feature, learned), catalog);
const ready = (character = original) => mustSave(recoverMartialFocus(make(character), catalog, 3, 2));

describe("uso de postura marcial", () => {
  it("troca sem gravar defesa-base e aplica somente a postura vigente", () => {
    const base = ready();
    const defense = resolveCharacterSheet(base, catalog).defense;
    const anchored = mustSave(assumeMartialStance(base, catalog, "anchored", "focus"));
    expect(getStancePlay(anchored, catalog)?.focus?.value).toBe(2);
    expect(resolveCharacterSheet(anchored, catalog).defense).toEqual({ ...defense, minor: defense.minor + 2, major: defense.major + 2 });
    expect(anchored.defense).toEqual(base.defense);
    const aggressive = mustSave(assumeMartialStance(anchored, catalog, "aggressive", "focus"));
    expect(resolveCharacterSheet(aggressive, catalog).defense).toEqual({ ...defense, evasion: defense.evasion - 1 });
    expect(getStancePlay(aggressive, catalog)?.focus?.value).toBe(1);
    expect(assumeMartialStance(aggressive, catalog, "aggressive", "focus")).toHaveProperty("error");
    expect(assumeMartialStance(aggressive, catalog, "unknown", "focus")).toHaveProperty("error");
  });

  it("restringe Estresse à troca com maestria e respeita o limite do recurso", () => {
    const initial = ready({ ...original, progression: { ...progression, acquiredSubclassTiers: ["foundation", "mastery"] } });
    expect(assumeMartialStance(initial, catalog, "anchored", "stress")).toHaveProperty("error");
    const active = mustSave(assumeMartialStance(initial, catalog, "anchored", "focus"));
    const changed = mustSave(assumeMartialStance(active, catalog, "aggressive", "stress"));
    expect(getStancePlay(changed, catalog)?.focus?.value).toBe(2);
    const stress = (character: Character) => character.resources.find(({ tone }) => tone === "stress")!;
    expect(stress(changed).value).toBe(stress(active).value + 1);
    const full = { ...active, resources: active.resources.map((resource) => resource.tone === "stress" ? { ...resource, value: resource.max } : resource) };
    expect(assumeMartialStance(full, catalog, "aggressive", "stress")).toHaveProperty("error");
    expect(assumeMartialStance(make(), catalog, "one", "focus")).toHaveProperty("error");
  });

  it("reabilita a recuperação após qualquer descanso e aceita zero somente como decisão da mesa", () => {
    for (const kind of ["short", "long"] as const) {
      const spent = ready();
      expect(recoverMartialFocus(spent, catalog, 6, 2)).toHaveProperty("error");
      const rested = projectRest(spent, kind, [], [], catalog).character;
      expect(getStancePlay(rested, catalog)?.focus?.value).toBe(3);
      expect(recoverMartialFocus(rested, catalog, 0, 2)).toHaveProperty("error");
      expect(recoverMartialFocus(rested, catalog, 7, 0)).toHaveProperty("error");
      expect(getStancePlay(mustSave(recoverMartialFocus(rested, catalog, 0, -1)), catalog)?.focus?.value).toBe(0);
    }
  });

  it("preserva referências na transferência e suspende os efeitos quando falta o Pack", () => {
    const active = mustSave(assumeMartialStance(ready(), catalog, "anchored", "focus"));
    const restored = parseCharacterImport(JSON.stringify(active), new Set());
    expect(restored.martialStance).toEqual(active.martialStance);
    expect(resolveMartialStance(restored, empty)).toMatchObject({ active: false });
    expect(renderMartialStanceEffect(restored, empty, String)?.markup).toContain("Postura indisponível");
    expect(resolveMartialStance(resolveCharacterSheet(restored, empty).character, catalog)).toMatchObject({ active: true });
  });

  it("encerra por último PV, dano severo ou fim da cena", () => {
    const active = mustSave(assumeMartialStance(ready(), catalog, "one", "focus"));
    for (const reason of ["scene-end", "severe-damage"] as const) expect(resolveMartialStance(endMartialStance(active, reason), catalog)).toMatchObject({ active: false, state: { endedBy: reason } });
    const full = { ...active, resources: active.resources.map((resource) => resource.tone === "hp" ? { ...resource, value: resource.max } : resource) };
    expect(resolveCharacterSheet(full, catalog).character.martialStance?.endedBy).toBe("last-hp");
    expect(assumeMartialStance(full, catalog, "two", "focus")).toHaveProperty("error");
  });

  it("concede o marcador à multiclasse sem liberar a maestria", () => {
    const multiclass = { classId: classDef.id, subclassId: subclass.id, foundationFeatureId: feature.id } as NonNullable<Character["progression"]>["multiclass"];
    const secondary = ready({ ...original, identity: { ...original.identity, primaryClassId: undefined, primarySubclassId: undefined }, progression: { ...progression, acquiredSubclassTiers: ["foundation", "mastery"], multiclass } });
    const active = mustSave(assumeMartialStance(secondary, catalog, "one", "focus"));
    expect(getStancePlay(active, catalog)).toMatchObject({ canPayStress: false, focus: { value: 2 } });
  });

  it("valida os metadados do Pack e rejeita modificadores de defesa fora do contrato", () => {
    const definitions = [classDef, subclass, feature, flow].map((entry) => ({ ...entry, summary: "Fixture de validação" }));
    const bundle = { format: "soulforge-pack-v1", manifest, definitions };
    expect(() => validatePackBundle(bundle)).not.toThrow();
    const wrong = { ...feature, martialStances: feature.martialStances!.map((stance) => ({ ...stance, defenseModifiers: { armor: 1 } })) };
    expect(() => validatePackBundle({ ...bundle, definitions: definitions.map((entry) => entry.id === wrong.id ? { ...wrong, summary: entry.summary } : entry) })).toThrow(/posturas marciais/);
  });

  it("cancela o Foco manual sem consumir o uso e confirma uma única gravação", async () => {
    const state = { character: make() };
    const trigger = document.createElement("button");
    trigger.dataset.stancePlay = "recover";
    document.body.append(trigger);
    const save = vi.fn(async () => true);
    const deps = { state, catalog, save, render: vi.fn(),
      resolveCharacterSheet: () => ({ attributes: original.attributes.map((attribute) => attribute.id === "wil" ? { ...attribute, value: 0 } : attribute) }) };
    try {
      handleMartialStanceAction(trigger, deps);
      document.querySelector<HTMLButtonElement>("[data-stance-dialog=close]")!.click();
      await vi.waitFor(() => expect(document.querySelector("[data-stance-dialog-root]")).toBeNull());
      expect(save).not.toHaveBeenCalled();
      expect(getStancePlay(state.character, catalog)?.used).toBe(false);
      handleMartialStanceAction(trigger, deps);
      const dialog = document.querySelector<HTMLDialogElement>("[data-stance-dialog-root]")!;
      expect(dialog.textContent).toContain("combine o resultado com a mesa");
      expect(dialog.querySelector("[data-stance-dialog=roll]")).toBeNull();
      dialog.querySelector<HTMLInputElement>("[data-stance-result]")!.value = "4";
      const confirm = dialog.querySelector<HTMLButtonElement>("[data-stance-dialog=confirm]")!;
      confirm.click();
      confirm.click();
      await vi.waitFor(() => expect(getStancePlay(state.character, catalog)).toMatchObject({ used: true, focus: { value: 4 } }));
      expect(save).toHaveBeenCalledTimes(1);
    } finally {
      document.querySelector("[data-stance-dialog-root]")?.remove();
      trigger.remove();
    }
  });

  it("mantém a ação e o aviso junto ao contador antes e depois de recuperar Foco", async () => {
    const state = { character: make() };
    const region = document.createElement("div");
    document.body.append(region);
    const render = () => {
      const character = state.character;
      const play = getStancePlay(character, catalog)!;
      region.innerHTML = renderGameMarkers(getActiveGameMarkers(character, catalog), String, play);
    };
    const deps = {
      state, catalog, render, save: async () => true,
      resolveCharacterSheet: () => ({ attributes: original.attributes.map((attribute) => attribute.id === "wil" ? { ...attribute, value: 2 } : attribute) })
    };
    try {
      render();
      const button = region.querySelector<HTMLButtonElement>(".game-marker-counter-controls + [data-stance-play=recover]")!;
      expect(handleMartialStanceAction(button, deps)).toBe(true);
      const dialog = document.querySelector<HTMLDialogElement>("[data-stance-dialog-root]")!;
      expect(dialog.textContent).toContain("Instinto 2 · use o maior resultado de 2d6");
      const confirm = dialog.querySelector<HTMLButtonElement>("[data-stance-dialog=confirm]")!;
      const input = dialog.querySelector<HTMLInputElement>("[data-stance-result]")!;
      input.value = "7";
      confirm.click();
      expect(getStancePlay(state.character, catalog)?.used).toBe(false);
      input.value = "6";
      confirm.click();
      await vi.waitFor(() => {
        const status = region.querySelector(".game-marker-counter-controls + [data-stance-recovery-status]");
        expect(status?.getAttribute("aria-live")).toBe("polite");
        expect(document.activeElement).toBe(status);
      });
      expect(region.querySelector(".game-marker-counter-token")?.getAttribute("aria-label")).toBe("6 de 6");
      state.character = projectRest(state.character, "short", [], [], catalog).character;
      render();
      expect(region.querySelector(".game-marker-counter-controls + [data-stance-play=recover]")).not.toBeNull();
    } finally {
      document.querySelector("[data-stance-dialog-root]")?.remove();
      region.remove();
    }
  });

  it("assume direto na carta, permite tentar novamente e evita duas cobranças", async () => {
    const previous = ready();
    const save = vi.fn(async () => true).mockRejectedValueOnce(new Error("Falha local"));
    const { state, region, card, button } = mountStanceCards(previous, catalog, save);
    try {
      expect(card("anchored").querySelector("h3")?.textContent).toBe("Ancorada");
      expect(card("anchored").textContent).toContain("Limiar e proteção contra movimento.");
      expect(card("anchored").textContent).not.toContain("Tier");
      expect(button("anchored").textContent).toBe("Assumir · 1 Foco");
      card("anchored").querySelector("h3")!.click();
      expect(save).not.toHaveBeenCalled();

      button("anchored").focus();
      button("anchored").click();
      await vi.waitFor(() => expect(card("anchored").textContent).toContain("Não foi possível salvar"));
      expect(state.character).toBe(previous);

      button("anchored").click();
      button("anchored").click();
      button("aggressive").click();
      await vi.waitFor(() => expect(region.querySelector(".is-active")).toBe(card("anchored")));
      expect(save).toHaveBeenCalledTimes(2);
      expect(getStancePlay(state.character, catalog)?.focus?.value).toBe(2);
      expect(renderMartialStanceEffect(state.character, catalog, String)).toMatchObject({ active: true });
      expect(document.activeElement).toBe(card("anchored").querySelector("h3"));
      expect(card("anchored").querySelector("[data-stance-play]")).toBeNull();
      expect(document.querySelector("[data-stance-dialog-root]")).toBeNull();
    } finally {
      region.remove();
    }
  });

  it.each(["focus", "stress"] as const)("troca com Estado de Fluxo usando o custo escolhido (%s)", async (cost) => {
    const veteran = ready({ ...original, progression: { ...progression, acquiredSubclassTiers: ["foundation", "mastery"] } });
    const previous = mustSave(assumeMartialStance(veteran, catalog, "one", "focus"));
    const stressOf = (character: Character) => character.resources.find(({ tone }) => tone === "stress")!.value;
    const save = vi.fn(async () => true);
    const { state, region, card, button } = mountStanceCards(previous, catalog, save);
    try {
      expect(region.textContent).toContain("Uma troca encerra a postura atual (Uma).");
      const select = card("anchored").querySelector<HTMLSelectElement>("select[data-stance-cost]")!;
      expect(select.value).toBe("");
      button("anchored").click();
      expect(save).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(select);
      select.value = cost;
      button("anchored").click();
      await vi.waitFor(() => expect(region.querySelector(".is-active")).toBe(card("anchored")));
      expect(save).toHaveBeenCalledTimes(1);
      expect(getStancePlay(state.character, catalog)?.focus?.value).toBe(cost === "focus" ? 1 : 2);
      expect(stressOf(state.character)).toBe(stressOf(previous) + Number(cost === "stress"));
    } finally {
      region.remove();
    }
  });

  it("mostra o motivo da indisponibilidade junto à regra da carta", () => {
    const oldCatalog = createCatalog([manifest], [classDef, subclass, { ...feature, martialStancePlay: undefined }, flow]);
    const full = { ...ready(), resources: original.resources.map((resource) => resource.tone === "hp" ? { ...resource, value: resource.max } : resource) };
    for (const [character, source, message] of [
      [make(), oldCatalog, "Atualize o Pack para assumir posturas."],
      [make(), catalog, "É necessário ter pelo menos 1 Foco."],
      [full, catalog, "O último PV está marcado."]
    ] as const) {
      const region = document.createElement("div");
      region.innerHTML = renderKnownStances(character, source, String);
      const card = region.querySelector('[data-stance-id="one"]')!;
      expect(card.textContent).toContain("Um efeito de mesa.");
      expect(card.textContent).toContain(message);
      expect(card.querySelector("button")).toBeNull();
    }
  });
});

function mountStanceCards(previous: Character, source: typeof catalog, save: () => Promise<boolean>) {
  const state = { character: previous };
  const region = document.createElement("div");
  document.body.append(region);
  const render = () => { region.innerHTML = renderKnownStances(state.character, source, String); };
  const deps = { state, catalog: source, render, save, resolveCharacterSheet };
  region.addEventListener("click", (event) => {
    if (event.target instanceof HTMLElement) handleMartialStanceAction(event.target, deps);
  });
  render();
  const card = (id: string) => region.querySelector<HTMLElement>('[data-stance-id="' + id + '"]')!;
  const button = (id: string) => card(id).querySelector<HTMLButtonElement>("[data-stance-play]")!;
  return { state, region, card, button };
}
