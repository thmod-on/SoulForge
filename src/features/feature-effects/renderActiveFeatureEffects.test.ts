import { describe, expect, it } from "vitest";
import { demoCharacter } from "../../domain/demoCharacter";
import type { CardDefinition, FeatureDefinition } from "../../domain/types";
import type { ConditionalSheetModifierEffect } from "../player/sheetModifiers";
import { renderActiveFeatureEffectsContent } from "./renderActiveFeatureEffects";

const feature: FeatureDefinition = {
  id: "feature.test.conjure-shield",
  type: "feature",
  packId: "test",
  name: "Conjurar Escudo",
  summary: "Bônus condicionado.",
  sourceType: "subclass",
  sourceId: "subclass.test.war",
  tier: "specialization",
  sheetModifiers: [{ kind: "defense-per-proficiency", field: "evasion", amount: 1, condition: { kind: "resource-minimum", resourceId: "hope", minimum: 2 } }]
};

const card: CardDefinition = {
  id: "card.test.fortified",
  type: "card",
  packId: "test",
  name: "Armadura Fortificada",
  summary: "Bônus condicionado.",
  domainId: "domain.test",
  tier: 1,
  cardType: "passiva",
  effect: "",
  sheetModifiers: [{ kind: "defense", field: "minor", amount: 2, condition: { kind: "equipped-armor" } }]
};

function effect(active: boolean): ConditionalSheetModifierEffect {
  return { source: feature, active, condition: { kind: "resource-minimum", resourceId: "hope", minimum: 2 }, modifiers: feature.sheetModifiers! };
}

function character(hope: number) {
  return { ...structuredClone(demoCharacter), proficiency: 3, resources: demoCharacter.resources.map((resource) => resource.id === "hope" ? { ...resource, label: "Esperanças", value: hope, max: 6 } : resource) };
}

describe("efeitos condicionais persistentes", () => {
  it("explica Conjurar Escudo ativo sem oferecer encerramento manual", () => {
    const html = renderActiveFeatureEffectsContent(character(2), [], [effect(true)], (value) => value);
    expect(html).toContain("1 ativo");
    expect(html).toContain("Feature de subclasse");
    expect(html).toContain("Ativo · +3 em Evasão");
    expect(html).toContain("2/6 Esperanças: requisito atendido.");
    expect(html).toContain('aria-live="polite"');
    expect(html).not.toContain("Encerrar");
  });

  it("mantém Conjurar Escudo visível e explica por que o bônus não foi aplicado", () => {
    const html = renderActiveFeatureEffectsContent(character(1), [], [effect(false)], (value) => value);
    expect(html).toContain("1 inativo");
    expect(html).toContain("Inativo · bônus não aplicado");
    expect(html).toContain("1/6 Esperanças: requer pelo menos 2.");
    expect(html).toContain("Quando ativo: +3 em Evasão");
  });

  it("explica também uma condição de carta que está inativa", () => {
    const conditional: ConditionalSheetModifierEffect = { source: card, active: false, condition: { kind: "equipped-armor" }, modifiers: card.sheetModifiers! };
    const html = renderActiveFeatureEffectsContent(character(2), [], [conditional], (value) => value);

    expect(html).toContain("Loadout");
    expect(html).toContain("Armadura Fortificada");
    expect(html).toContain("Requer uma armadura equipada.");
    expect(html).toContain("Quando ativo: +2 em Menor");
  });
});
