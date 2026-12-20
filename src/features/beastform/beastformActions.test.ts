// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { createCatalog } from "../../domain/catalog";
import { demoCharacter } from "../../domain/demoCharacter";
import type { BeastformOption, Character, ClassDefinition, FeatureDefinition } from "../../domain/types";
import { handleBeastformAction, refreshAfterBeastformDialog } from "./beastformActions";
import { renderBeastformDetails, renderBeastformDialog, renderBeastformEffect } from "./beastformView";

describe("seletor de Forma Bestial", () => {
  it("associa artes do druida às seis formas e preserva o símbolo para outras features", () => {
    const form: BeastformOption = { id: "agile-scout", name: "Batedor", summary: "Raposa", tier: 1, kind: "fixed",
      attributeId: "dex", attributeBonus: 1, evasionBonus: 2,
      attack: { attributeId: "dex", range: "corpo-a-corpo", damage: "d4", damageType: "fisico" }, advantages: [], features: [] };
    for (const id of ["agile-scout", "household-friend", "nimble-grazer", "pack-predator", "aquatic-scout", "stalking-arachnid"]) {
      const html = renderBeastformDetails({ ...form, id }, demoCharacter, String, true, false, "feature.core.druida.class");
      expect(html).toContain(`${id}.thumb.webp`);
      expect(renderBeastformDialog("Detalhe", "", "", true, "feature.core.druida.class", id)).toContain(`${id}.webp`);
    }
    expect(renderBeastformDetails(form, demoCharacter, String, true, false, "feature.other")).not.toContain(".webp");
    expect(renderBeastformDialog("Detalhe", "", "", true, "feature.core.druida.class", "unknown")).not.toContain(".webp");
  });
  it("abre o detalhe ativo com arte lateral e mantém o encerramento em diálogo separado", () => {
    const classId = "class.detail";
    const featureId = "feature.detail";
    const formId = "form.detail";
    const characterClass: ClassDefinition = { id: classId, type: "class", packId: "test", name: "Druida", summary: "",
      startingEvasion: 10, startingHitPoints: 6, domainIds: ["a", "b"], subclassIds: ["a", "b"],
      featureIds: [featureId], hopeFeatureId: "hope.detail" };
    const feature: FeatureDefinition = { id: featureId, type: "feature", packId: "test", name: "Forma Bestial", summary: "",
      sourceId: classId, sourceType: "class", tier: "class", beastform: { forms: [{ id: formId, kind: "fixed", tier: 1,
        name: "Corvo de teste", summary: "Descrição extensa para consulta.", attributeId: "dex", attributeBonus: 1, evasionBonus: 2,
        attack: { attributeId: "dex", range: "corpo-a-corpo", damage: "d6", damageType: "fisico" },
        advantages: ["Localizar"], features: [{ name: "Voo", summary: "Pode voar." }] }] } };
    const catalog = createCatalog([], [characterClass, feature]);
    const character = { ...structuredClone(demoCharacter), identity: { ...demoCharacter.identity, primaryClassId: classId },
      activeBeastform: { featureId, formId } };
    const root = document.createElement("div");
    root.innerHTML = '<button type="button" data-beastform="details">Detalhes</button>';
    document.body.append(root);
    const deps = { root, state: { character, page: "overview" as const }, catalog: () => catalog,
      escapeHtml: String, save: async () => true, render: () => undefined };
    const trigger = root.querySelector<HTMLButtonElement>("button")!;
    try {
      handleBeastformAction(trigger, deps);
      const detail = root.querySelector<HTMLDialogElement>("[data-beastform-dialog]")!;
      expect(detail.classList.contains("beastform-dialog--detail")).toBe(true);
      expect(detail.querySelectorAll(".beastform-art--detail")).toHaveLength(1);
      expect(detail.querySelector(".beastform-dialog-detail-content")?.textContent).toContain("Corvo de teste");
      expect(detail.querySelector(".beastform-advantage-hint")?.textContent).toContain("role 1d6");
      expect(detail.querySelector(".beastform-art--preview")).toBeNull();
      expect(detail.querySelector('[data-beastform="confirm"]')).toBeNull();
      detail.close();
      expect(document.activeElement).toBe(trigger);
      trigger.dataset.beastform = "end";
      handleBeastformAction(trigger, deps);
      const ending = root.querySelector<HTMLDialogElement>("[data-beastform-dialog]")!;
      expect(ending.classList.contains("beastform-dialog--detail")).toBe(false);
      expect(ending.querySelector('[data-beastform="confirm"]')?.textContent).toBe("Encerrar forma");
      ending.close();
    } finally {
      root.querySelector<HTMLDialogElement>("[data-beastform-dialog]")?.close();
      root.remove();
    }
  });

  it("compõe uma origem de Tier 3 dentro do Híbrido Mítico antes de assumir a forma", async () => {
    const classId = "class.nested";
    const featureId = "feature.nested";
    const characterClass: ClassDefinition = {
      id: classId, type: "class", packId: "test", name: "Druida", summary: "Teste.",
      startingEvasion: 10, startingHitPoints: 6, domainIds: ["a", "b"], subclassIds: ["a", "b"],
      featureIds: [featureId], hopeFeatureId: "hope.nested"
    };
    const attack = { attributeId: "for", range: "corpo-a-corpo", damage: "d6", damageType: "fisico" } as const;
    const profile = { attributeId: "for", attributeBonus: 2, evasionBonus: 2, attack } as const;
    const base = (id: string): BeastformOption => ({ id, name: `Base ${id}`, summary: "Origem.", tier: 1, kind: "fixed",
      ...profile, advantages: [`Vantagem ${id} A`, `Vantagem ${id} B`], advantageIds: [`${id}-a`, `${id}-b`],
      features: [{ id: `${id}-feature`, name: `Feature ${id}`, summary: "Benefício." }] });
    const forms: BeastformOption[] = [base("one"), base("two"), base("three"), base("four"), {
      id: "legendary", name: "Híbrido Lendário", summary: "Origem composta.", tier: 3, kind: "composite",
      composition: { kind: "hybrid", maxBaseTier: 2, baseCount: 2, advantageCount: 4, featureCount: 2,
        extraStress: 1, profile }
    }, {
      id: "mythic", name: "Híbrido Mítico", summary: "Forma final.", tier: 4, kind: "composite",
      composition: { kind: "hybrid", maxBaseTier: 3, baseCount: 3, advantageCount: 5, featureCount: 3,
        extraStress: 2, profile }
    }];
    const feature: FeatureDefinition = { id: featureId, type: "feature", packId: "test", name: "Forma Bestial", summary: "Teste.",
      sourceId: classId, sourceType: "class", tier: "class", beastform: { forms } };
    const catalog = createCatalog([], [characterClass, feature]);
    const character = { ...structuredClone(demoCharacter), identity: { ...demoCharacter.identity, primaryClassId: classId, level: 8 } };
    const root = document.createElement("div");
    root.innerHTML = '<button type="button" data-beastform="open">Escolher forma</button>';
    document.body.append(root);
    const save = vi.fn(async (_previous: Character, _next: Character) => true);
    handleBeastformAction(root.querySelector("button")!, { root, state: { character, page: "skills" },
      catalog: () => catalog, escapeHtml: String, save, render: () => undefined });
    const dialog = root.querySelector<HTMLDialogElement>("[data-beastform-dialog]")!;
    try {
      const change = (input: HTMLSelectElement | HTMLInputElement) => input.dispatchEvent(new Event("change", { bubbles: true }));
      const form = dialog.querySelector<HTMLSelectElement>('[data-beastform-field="form"]')!;
      const confirm = dialog.querySelector<HTMLButtonElement>('[data-beastform="confirm"]')!;
      form.value = "mythic";
      change(form);
      const outer = dialog.querySelectorAll<HTMLSelectElement>("[data-beastform-base]");
      for (const [field, id] of [[outer[0], "legendary"], [outer[1], "three"], [outer[2], "four"]] as const) {
        field.value = id;
        change(field);
      }
      expect(confirm.disabled).toBe(true);
      expect(dialog.querySelectorAll('[data-beastform-inner="legendary"] [data-beastform-inner-base]')).toHaveLength(2);
      for (const [index, id] of [[0, "one"], [1, "two"]] as const) {
        const field = dialog.querySelectorAll<HTMLSelectElement>('[data-beastform-inner="legendary"] [data-beastform-inner-base]')[index];
        field.focus();
        field.value = id;
        change(field);
        expect(document.activeElement).toBe(dialog.querySelectorAll('[data-beastform-inner="legendary"] [data-beastform-inner-base]')[index]);
      }
      for (const field of dialog.querySelectorAll<HTMLInputElement>('[data-beastform-inner="legendary"] [data-beastform-inner-benefit]')) {
        field.checked = true;
        change(field);
      }
      expect(dialog.querySelectorAll('[data-beastform-inner="legendary"] .beastform-advantage-hint')).toHaveLength(1);
      expect(dialog.querySelectorAll('[data-beastform-benefit="advantage"]')).toHaveLength(8);
      expect(dialog.querySelectorAll('[data-beastform-benefits] .beastform-advantage-hint')).toHaveLength(1);
      for (const field of dialog.querySelectorAll<HTMLInputElement>("[data-beastform-benefit]")) {
        if (field.value.startsWith("legendary:") || field.value === "three:three-a" || field.value === "three:three-feature") {
          field.checked = true;
          change(field);
        }
      }
      expect(confirm.disabled).toBe(false);
      confirm.click();
      await vi.waitFor(() => expect(save).toHaveBeenCalledOnce());
      expect(save.mock.calls[0][1].activeBeastform).toMatchObject({ formId: "mythic", composition: {
        baseFormIds: ["legendary", "three", "four"], baseCompositions: { legendary: { baseFormIds: ["one", "two"] } }
      } });
    } finally {
      if (dialog.open) dialog.close();
      root.remove();
    }
  });

  it("preserva bases, benefícios e foco durante atualização e confirma só a escolha completa", async () => {
    const characterClass: ClassDefinition = {
      id: "class.test", type: "class", packId: "test", name: "Druida", summary: "Teste.", startingEvasion: 10, startingHitPoints: 6,
      domainIds: ["a", "b"], subclassIds: ["a", "b"], featureIds: ["feature.test"], hopeFeatureId: "hope.test"
    };
    const attack = { attributeId: "for", range: "corpo-a-corpo", damage: "d6", damageType: "fisico" } as const;
    const profile = { attributeId: "for", attributeBonus: 1, evasionBonus: 2, attack } as const;
    const base = (id: string): BeastformOption => ({
      id, name: `Base ${id}`, summary: "Origem.", tier: 1, kind: "fixed", ...profile,
      advantages: [`Vantagem ${id}`], advantageIds: [`adv-${id}`], features: [{ id: `feat-${id}`, name: `Feature ${id}`, summary: "Benefício." }]
    });
    const feature: FeatureDefinition = {
      id: "feature.test", type: "feature", packId: "test", name: "Forma Bestial", summary: "Teste.", sourceId: characterClass.id,
      sourceType: "class", tier: "class", beastform: { forms: [base("one"), base("two"), {
        id: "hybrid", name: "Composição teste", summary: "Híbrido.", tier: 3, kind: "composite", composition: {
          kind: "hybrid", maxBaseTier: 2, baseCount: 2, advantageCount: 2, featureCount: 2, extraStress: 1, profile
        }
      }] }
    };
    let catalog = createCatalog([], [characterClass, feature]);
    const character = { ...structuredClone(demoCharacter), identity: { ...demoCharacter.identity, primaryClassId: characterClass.id, level: 5 } };
    const root = document.createElement("div");
    root.innerHTML = '<button type="button" data-beastform="open">Escolher forma</button>';
    document.body.append(root);
    const save = vi.fn(async (_previous: Character, _next: Character) => true);
    const render = vi.fn();
    handleBeastformAction(root.querySelector("button")!, {
      root, state: { character, page: "skills" }, catalog: () => catalog, escapeHtml: String, save, render
    });
    const dialog = root.querySelector<HTMLDialogElement>("[data-beastform-dialog]")!;
    try {
      const change = (input: HTMLSelectElement | HTMLInputElement) => input.dispatchEvent(new Event("change", { bubbles: true }));
      const form = dialog.querySelector<HTMLSelectElement>('[data-beastform-field="form"]')!;
      const confirm = dialog.querySelector<HTMLButtonElement>('[data-beastform="confirm"]')!;
      form.value = "hybrid";
      change(form);
      const [first, second] = dialog.querySelectorAll<HTMLSelectElement>("[data-beastform-base]");
      second.value = "two";
      change(second);
      second.focus();
      refreshAfterBeastformDialog(root, render);
      expect(render).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(second);
      expect(first.value).toBe("");
      expect(second.value).toBe("two");
      expect(confirm.disabled).toBe(true);
      first.value = "one";
      change(first);
      for (const input of dialog.querySelectorAll<HTMLInputElement>("[data-beastform-benefit]")) {
        input.checked = true;
        change(input);
      }
      const last = [...dialog.querySelectorAll<HTMLInputElement>("[data-beastform-benefit]")].at(-1)!;
      last.focus();
      catalog = createCatalog([], [characterClass, feature]);
      refreshAfterBeastformDialog(root, render);
      expect(document.activeElement).toBe(last);
      expect(last.checked).toBe(true);
      expect(dialog.querySelectorAll("[data-beastform-benefit]:checked")).toHaveLength(4);
      expect(confirm.disabled).toBe(false);
      expect(save).not.toHaveBeenCalled();
      confirm.click();
      await vi.waitFor(() => expect(save).toHaveBeenCalledOnce());
      expect(save.mock.calls[0][1].activeBeastform).toMatchObject({ formId: "hybrid", composition: {
        baseFormIds: ["one", "two"], advantageIds: ["one:adv-one", "two:adv-two"], featureIds: ["one:feat-one", "two:feat-two"]
      } });
    } finally {
      if (dialog?.open) dialog.close();
      root.remove();
    }
  });

  it("mostra apenas o custo de cada modo e explica recurso insuficiente após escolher uma forma", () => {
    const packId = "pack.test.beastform";
    const classId = "class.test.druid";
    const featureId = "feature.test.beastform";
    const hopeFeatureId = "feature.test.evolution";
    const characterClass: ClassDefinition = {
      id: classId, type: "class", packId, name: "Druida", summary: "", domainIds: ["domain.one", "domain.two"],
      startingEvasion: 10, startingHitPoints: 6, featureIds: [featureId], hopeFeatureId,
      subclassIds: ["subclass.one", "subclass.two"]
    };
    const feature: FeatureDefinition = {
      id: featureId, type: "feature", packId, name: "Forma Bestial", summary: "", sourceType: "class", sourceId: classId, tier: "class",
      beastform: { evolutionFeatureId: hopeFeatureId, forms: [{
        id: "form.test", name: "Forma de teste", summary: "Forma sintética.", kind: "fixed", tier: 1,
        attributeId: "dex", attributeBonus: 1, evasionBonus: 2,
        attack: { attributeId: "dex", range: "corpo-a-corpo", damage: "d6", damageType: "fisico" },
        advantages: [], features: []
      }, {
        id: "form.tier.two", name: "Forma avançada", summary: "Forma de outro tier.", kind: "fixed", tier: 2,
        attributeId: "dex", attributeBonus: 2, evasionBonus: 2,
        attack: { attributeId: "dex", range: "corpo-a-corpo", damage: "d8", damageType: "fisico" },
        advantages: [], features: []
      }] }
    };
    const evolution: FeatureDefinition = {
      id: hopeFeatureId, type: "feature", packId, name: "Evolução", summary: "", sourceType: "class", sourceId: classId, tier: "hope"
    };
    const catalog = createCatalog([], [characterClass, feature, evolution]);
    const character = {
      ...structuredClone(demoCharacter),
      identity: { ...demoCharacter.identity, primaryClassId: classId, level: 1 },
      resources: demoCharacter.resources.map((resource) => resource.id === "hope" ? { ...resource, value: resource.max } : resource)
    };
    const root = document.createElement("div");
    root.innerHTML = '<button type="button" data-beastform="open">Escolher forma</button>';
    document.body.append(root);
    handleBeastformAction(root.querySelector<HTMLButtonElement>("button")!, {
      root, state: { character, page: "skills" }, catalog: () => catalog, escapeHtml: (value) => value,
      save: async () => true, render: () => undefined
    });
    const dialog = root.querySelector<HTMLDialogElement>("[data-beastform-dialog]")!;
    const cost = dialog.querySelector<HTMLElement>("[data-beastform-cost]")!;
    const form = dialog.querySelector<HTMLSelectElement>('[data-beastform-field="form"]')!;
    expect(cost.textContent).toBe("Marque 1 Estresse");
    expect(cost.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    form.value = "form.tier.two";
    dialog.dispatchEvent(new Event("change"));
    const availability = dialog.querySelector<HTMLElement>("[data-beastform-availability]")!;
    expect(availability.hidden).toBe(false);
    expect(availability.textContent).toContain("Tier 2 necessário. Sua ficha está no Tier 1.");
    expect(form.getAttribute("aria-describedby")).toBe(availability.id);
    expect(dialog.querySelector<HTMLButtonElement>('[data-beastform="confirm"]')!.disabled).toBe(true);
    expect(dialog.querySelector(".beastform-art--preview[aria-hidden='true']")).not.toBeNull();
    expect(dialog.querySelector(".beastform-preview-heading h3")?.textContent).toBe("Forma avançada");
    form.value = "form.test";
    dialog.dispatchEvent(new Event("change"));
    expect(availability.hidden).toBe(true);
    expect(dialog.querySelector(".beastform-preview-heading h3")?.textContent).toBe("Forma de teste");
    expect(form.hasAttribute("aria-describedby")).toBe(false);
    dialog.querySelector<HTMLButtonElement>('[data-beastform="evolution"]')!.click();
    expect(cost.textContent).toBe("Gaste 3 Esperanças e escolha um atributo para +1");
    expect(cost.textContent).not.toMatch(/disponíveis|espaços livres|após assumir/i);
    form.value = "form.test";
    dialog.dispatchEvent(new Event("change"));
    const attribute = dialog.querySelector<HTMLSelectElement>('[data-beastform-field="attribute"]')!;
    attribute.value = "dex";
    dialog.dispatchEvent(new Event("change"));
    expect(dialog.querySelector<HTMLButtonElement>('[data-beastform="confirm"]')!.disabled).toBe(true);
    expect(dialog.querySelector<HTMLElement>("[data-beastform-feedback]")!.textContent).toContain("3 Esperanças");
    dialog.close();
    root.remove();

    const active = { ...character, activeBeastform: { featureId, formId: "form.test" } };
    const effect = document.createElement("div");
    effect.innerHTML = renderBeastformEffect(active, catalog, (value) => value);
    expect(effect.querySelector(".beastform-art--scene[aria-hidden='true']")).not.toBeNull();
    expect(effect.querySelector(".active-effect-title h3")?.textContent).toBe("Forma de teste");
  });
});
