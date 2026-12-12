import { describe, expect, it } from "vitest";
import { validatePackBundle } from "./packValidation";

const manifest = { id: "test-pack", name: "Pack de teste", version: "1.0.0", description: "Validação de metadados." };
const feature = {
  id: "feature.test.mantle", type: "feature" as const, packId: manifest.id, name: "Manto de teste", summary: "Efeito temporário.", sourceType: "subclass" as const, sourceId: "subclass.test", tier: "foundation" as const,
  activation: {
    label: "Ativar Manto",
    costs: [{ kind: "game-marker" as const, sourceDefinitionId: "feature.test.favor", markerId: "favor", amount: 1 }],
    endsOn: ["scene-end", "severe-damage"] as const,
    modifiers: [{ kind: "defense-per-tier" as const, fields: ["minor", "major"] as const }],
    reminders: ["Vantagem para intimidar."]
  }
};

describe("validação de Packs", () => {
  it("exige perfis canônicos dos bundles oficiais e preserva a leitura de versões legadas", () => {
    const item = { id: "item.test.weapon", type: "item", packId: manifest.id, name: "Arma de teste", summary: "Teste", category: "arma", weight: 0 };
    const profile = { category: "primaria", range: "muito-longe", damage: "d10+3", damageType: "magico", burden: 2 };
    const bundle = (attackTrait: string) => ({ format: "soulforge-pack-v1", manifest, definitions: [{ ...item, weaponProfile: { ...profile, attackTrait } }] });
    expect(validatePackBundle(bundle("dex"), { strictItemProfiles: true }).definitions).toHaveLength(1);
    expect(() => validatePackBundle(bundle("agi"), { strictItemProfiles: true })).toThrow("perfil de arma inválido");
    expect(validatePackBundle(bundle("agi")).definitions).toHaveLength(1);
    expect(() => validatePackBundle({ ...bundle("dex"), definitions: [item] }, { strictItemProfiles: true })).toThrow("perfil de arma inválido");
  });

  it("aceita catálogo de posturas da Fundação e rejeita IDs repetidos e Tier fora do intervalo", () => {
    const stances = [
      { id: "one", name: "Primeira", tier: 1, description: "Descrição." },
      { id: "two", name: "Segunda", tier: 1, description: "Descrição." }
    ];
    const validate = (martialStances: unknown) => validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [{ ...feature, martialStances }] });
    expect(validate(stances).definitions[0]).toMatchObject({ martialStances: stances });
    expect(() => validate([stances[0], stances[0]])).toThrow("posturas marciais inválidas");
    expect(() => validate([...stances, { id: "three", name: "Terceira", tier: 5, description: "Descrição." }])).toThrow("posturas marciais inválidas");
  });

  it("valida a arma concedida e a referência ao atributo de teste", () => {
    const condition = { kind: "no-active-weapons" };
    const grantedWeapon = { name: "Golpe de teste", category: "primaria", range: "corpo-a-corpo", damageType: "fisico", attackTraitFieldId: "trait", damageDicePerProficiency: [8, 6], condition };
    const definition = {
      ...feature,
      grantedWeapon,
      characterFields: [{ id: "trait", kind: "select", label: "Atributo", options: [{ value: "for", label: "Força" }] }],
      sheetModifiers: [{ kind: "defense", field: "evasion", amount: 1, condition }]
    };
    const validate = (profile: unknown) => validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [{ ...definition, grantedWeapon: profile }] });
    expect(validate(grantedWeapon).definitions[0]).toMatchObject({ grantedWeapon });
    for (const patch of [{ attackTraitFieldId: "missing" }, { damageDicePerProficiency: [0] }, { condition: { kind: "equipped-armor" } }]) {
      expect(() => validate({ ...grantedWeapon, ...patch })).toThrow("arma concedida inválida");
    }
  });

  it("aceita defesas derivadas declarativas e rejeita divisores inválidos", () => {
    const item = { id: "item.test.robes", type: "item" as const, packId: manifest.id, name: "Vestes", summary: "Vestes mágicas.", category: "armadura" as const, weight: 0, derivedDefenseModifiers: [{ field: "minor" as const, source: { kind: "spellcast-attribute" as const } }] };
    expect(validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [item] }).definitions).toHaveLength(1);
    expect(() => validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [{ ...item, derivedDefenseModifiers: [{ field: "minor", source: { kind: "character-level" }, divisor: 0 }] }] })).toThrow("modificadores derivados de defesa inválidos");
  });
  it("aceita metadados válidos de Feature ativável", () => {
    expect(validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [feature] }).definitions).toHaveLength(1);
  });

  it("normaliza o descanso legado para qualquer descanso", () => {
    const legacy = {
      ...feature,
      activation: { ...feature.activation, endsOn: ["short-rest", "long-rest"] },
      gameMarkers: [{ id: "uses", kind: "counter", label: "Usos", initialValue: 2, reset: "short-rest", eventChanges: [{ event: "long-rest", operation: "decrement", amount: 1 }] }]
    };
    expect(validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [legacy] }).definitions[0]).toMatchObject({
      gameMarkers: [{ reset: "any-rest", eventChanges: [{ event: "long-rest" }] }],
      activation: { endsOn: ["any-rest"] }
    });
  });

  it("aceita campos genéricos de personagem em uma Feature", () => {
    const configurable = { ...feature, characterFields: [{ id: "sphere", kind: "text", label: "Esfera", required: true, suggestions: ["Caos", "Justiça"], maxLength: 80 }, { id: "element", kind: "select", label: "Elemento", options: [{ value: "fire", label: "Fogo" }] }] };
    expect(validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [configurable] }).definitions).toHaveLength(1);
  });

  it("aceita apenas bônus inteiro não negativo para cartas iniciais", () => {
    expect(validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [{ ...feature, startingDomainCardBonus: 1 }] }).definitions).toHaveLength(1);
    expect(() => validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [{ ...feature, startingDomainCardBonus: -1 }] })).toThrow("bônus inicial de cartas inválido");
  });

  it("rejeita opções repetidas em campos de personagem", () => {
    const configurable = { ...feature, characterFields: [{ id: "element", kind: "select", label: "Elemento", options: [{ value: "fire", label: "Fogo" }, { value: "fire", label: "Chama" }] }] };
    expect(() => validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [configurable] })).toThrow("campos de personagem inválidos");
  });

  it("rejeita custo inválido em Feature ativável", () => {
    const invalidFeature = { ...feature, activation: { ...feature.activation, costs: [{ kind: "game-marker", sourceDefinitionId: "feature.test.favor", markerId: "favor", amount: 0 }] } };
    expect(() => validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [invalidFeature] })).toThrow("metadados de ativação inválidos");
  });

  it("aceita pools de dados declarados com Proficiência", () => {
    const diceFeature = {
      ...feature,
      id: "feature.test.dados",
      gameMarkers: [{ id: "dados", kind: "dice", label: "Dados do Matador", die: "d8", quantity: { kind: "proficiency" }, reset: "session" }]
    };
    expect(validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [diceFeature] }).definitions).toHaveLength(1);
  });

  it("aceita modificador passivo em carta enquanto ela estiver no Loadout", () => {
    const card = {
      id: "card.test.intocavel", type: "card" as const, packId: manifest.id, name: "Intocável", summary: "Bônus de Evasão.",
      domainId: "domain.test.bone", tier: 1, cardType: "passiva" as const, effect: "Ganhe bônus na Evasão.",
      sheetModifiers: [{ kind: "defense-per-attribute" as const, field: "evasion" as const, attributeId: "dex" as const, divisor: 2 }]
    };
    expect(validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [card] }).definitions).toHaveLength(1);
  });

  it("aceita bônus inteiro e positivo de movimentos de descanso", () => {
    const trance = { ...feature, id: "feature.test.trance", sheetModifiers: [{ kind: "rest-move-bonus", amount: 1 }] };
    expect(validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [trance] }).definitions).toHaveLength(1);
    expect(() => validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [{ ...trance, sheetModifiers: [{ kind: "rest-move-bonus", amount: 0 }] }] })).toThrow("modificadores de ficha inválidos");
  });

  it("valida recuperação declarativa de PV no descanso em Features de comunidade", () => {
    const community = { id: "community.test", type: "community", packId: manifest.id, name: "Comunidade", summary: "Origem.", adjectives: ["forte", "atenta", "curiosa", "firme", "calma", "constante"], featureId: "feature.test.recovery" };
    const hardy = { id: community.featureId, type: "feature", packId: manifest.id, name: "Resistente", summary: "Recuperação.", sourceType: "community", sourceId: community.id, tier: "community" };
    const bundle = (definition: unknown, definitions: unknown[] = [community]) =>
      ({ format: "soulforge-pack-v1", manifest, definitions: [...definitions, definition] });
    expect(validatePackBundle(bundle(hardy)).definitions).toContainEqual(hardy);
    expect(validatePackBundle(bundle({ ...hardy, restRecovery: { resourceId: "hp", amount: 1 } })).definitions)
      .toContainEqual({ ...hardy, restRecovery: { resourceId: "hp", amount: 1 } });
    for (const restRecovery of [null, [], { resourceId: "hp" }, { resourceId: "hp", amount: 0 }, { resourceId: "hp", amount: -1 }, { resourceId: "hp", amount: 1.5 }, { resourceId: "stress", amount: 1 }]) {
      expect(() => validatePackBundle(bundle({ ...hardy, restRecovery }))).toThrow();
    }
    expect(() => validatePackBundle(bundle({ ...feature, restRecovery: { resourceId: "hp", amount: 1 } }, []))).toThrow();
  });

  it("aceita condições declarativas de armadura equipada e cartas de domínio", () => {
    const card = {
      id: "card.test.condicional", type: "card" as const, packId: manifest.id, name: "Bônus condicionado", summary: "Bônus conforme o Loadout.",
      domainId: "domain.test.bone", tier: 1, cardType: "passiva" as const, effect: "Ganhe um bônus condicionado.",
      sheetModifiers: [
        { kind: "defense" as const, field: "minor" as const, amount: 2, condition: { kind: "equipped-armor" as const } },
        { kind: "attribute" as const, attributeId: "dex" as const, amount: 1, condition: { kind: "active-domain-cards" as const, domainId: "domain.test.bone", minimum: 4 } }
      ]
    };
    expect(validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [card] }).definitions).toHaveLength(1);
  });

  it("aceita Evasão por Proficiência condicionada a um mínimo de recurso", () => {
    const shield = { ...feature, sheetModifiers: [{ kind: "defense-per-proficiency", field: "evasion", amount: 1, condition: { kind: "resource-minimum", resourceId: "hope", minimum: 2 } }] };
    expect(validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [shield] }).definitions).toHaveLength(1);
    for (const condition of [
      { kind: "resource-minimum", resourceId: "", minimum: 2 },
      { kind: "resource-minimum", resourceId: "hope", minimum: 0 },
      { kind: "resource-minimum", resourceId: "hope", minimum: 1.5 }
    ]) {
      expect(() => validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [{ ...shield, sheetModifiers: [{ kind: "defense-per-proficiency", field: "evasion", amount: 1, condition }] }] })).toThrow("modificadores de ficha inválidos");
    }
  });

  it("aceita uma reserva de dados criada por rolagem com Esperança", () => {
    const storedDiceFeature = {
      id: "feature.test.matador", type: "feature" as const, packId: manifest.id, name: "Matador", summary: "Reserva de dados.",
      sourceType: "subclass" as const, sourceId: "subclass.test.matador", tier: "foundation" as const,
      gameMarkers: [{ id: "slayer-dice", kind: "stored-dice" as const, label: "Dados do Matador", die: "d6" as const, quantity: { kind: "proficiency" as const }, gainTrigger: "hope-roll" as const, reset: "session" as const, resetRecovery: { resourceId: "hope", amountPerDie: 1 } }]
    };
    expect(validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [storedDiceFeature] }).definitions).toHaveLength(1);
  });

  it("aceita uma transformação com fonte e metadados de marcador", () => {
    const transformation = {
      id: "transformation.test.vampiro", type: "transformation" as const, packId: manifest.id, name: "Vampiro de teste", summary: "Identidade sobrenatural.",
      benefit: "Pode se alimentar.", drawback: "Sofre sem alimento.", narrativeQuestions: ["Quem o transformou?"],
      gameMarkers: [{ id: "sangue", kind: "counter", label: "Sangue", initialValue: 0, max: 6, eventChanges: [{ event: "long-rest", operation: "decrement", amount: 1, minimum: 0 }] }],
      choices: [{ id: "ancestry", kind: "definition", label: "Ancestralidade", definitionType: "ancestry" }, { id: "feature", kind: "feature-from-definition", label: "Feature", sourceChoiceId: "ancestry", application: "reference" }],
      restActions: [{ id: "change-form", label: "Mudar de forma", description: "Escolha uma forma.", timing: "any-rest", choiceIds: ["ancestry", "feature"] }]
    };
    const pack = validatePackBundle({ format: "soulforge-pack-v1", manifest: { ...manifest, source: { name: "Fonte oficial", url: "https://www.daggerheart.com/srd/", version: "2.0", reviewedAt: "2026-08-30" } }, definitions: [transformation] });
    expect(pack.definitions[0]?.type).toBe("transformation");
  });

  it("rejeita reset e alteração incremental para o mesmo evento", () => {
    const transformation = {
      id: "transformation.test.invalid-marker", type: "transformation" as const, packId: manifest.id, name: "Transformação inválida", summary: "Teste.",
      benefit: "Benefício.", drawback: "Desvantagem.", narrativeQuestions: ["Pergunta?"],
      gameMarkers: [{ id: "uses", kind: "counter", label: "Usos", initialValue: 1, reset: "long-rest", eventChanges: [{ event: "long-rest", operation: "decrement", amount: 1 }] }]
    };
    expect(() => validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [transformation] })).toThrow("marcadores de jogo inválidos");
  });

  it("aceita uma condição declarativa com efeito e encerramento", () => {
    const condition = { id: "condition.test.vulnerable", type: "condition" as const, packId: manifest.id, name: "Vulnerável", summary: "Defesas expostas.", category: "standard" as const, effect: "Rolagens contra a criatura têm vantagem.", clearing: "Termina quando a fonte indicar." };
    expect(validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [condition] }).definitions[0]).toMatchObject({ type: "condition", category: "standard" });
  });

  it("rejeita uma condição sem orientação de encerramento", () => {
    const condition = { id: "condition.test.invalid", type: "condition" as const, packId: manifest.id, name: "Inválida", summary: "Sem encerramento.", category: "standard" as const, effect: "Um efeito.", clearing: "" };
    expect(() => validatePackBundle({ format: "soulforge-pack-v1", manifest, definitions: [condition] })).toThrow("efeito e encerramento válidos");
  });
});
