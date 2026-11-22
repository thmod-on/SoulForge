import type { Character, CharacterSheetModifier, SheetModifierCondition } from "../../domain/types";
import { getCharacterTier, type ActiveFeatureEffect } from "./featureEffects";
import { getDefensePerAttributeAmount, type ConditionalSheetModifierEffect } from "../player/sheetModifiers";

export function renderActiveFeatureEffects(character: Character, effects: ActiveFeatureEffect[], sheetEffects: ConditionalSheetModifierEffect[], escapeHtml: (value: string) => string): string {
  const amount = effects.length + sheetEffects.length;
  if (!amount) return "";
  return `<section class="active-effects-band" aria-labelledby="active-effects-title">${renderActiveFeatureEffectsContent(character, effects, sheetEffects, escapeHtml)}</section>`;
}

/** Conteúdo reutilizável na faixa composta de Estados em cena. */
export function renderActiveFeatureEffectsContent(character: Character, effects: ActiveFeatureEffect[], sheetEffects: ConditionalSheetModifierEffect[], escapeHtml: (value: string) => string): string {
  const amount = effects.length + sheetEffects.length;
  if (!amount) return "";
  const tier = getCharacterTier(character.identity.level);
  const activeAmount = effects.length + sheetEffects.filter((effect) => effect.active).length;
  const inactiveAmount = sheetEffects.length - sheetEffects.filter((effect) => effect.active).length;
  const summary = [activeAmount ? `${activeAmount} ${activeAmount === 1 ? "ativo" : "ativos"}` : "", inactiveAmount ? `${inactiveAmount} ${inactiveAmount === 1 ? "inativo" : "inativos"}` : ""].filter(Boolean).join(" · ");
  return `<section class="scene-state-group active-effects-group" aria-labelledby="active-effects-title"><div class="scene-state-group-heading"><h3 id="active-effects-title">Efeitos de habilidade</h3><span>${summary}</span></div><div class="active-effects-list">${effects.map((effect) => `<article class="active-effect"><div class="active-effect-title"><span>${effect.feature.sourceType === "ancestry" ? "Ancestralidade" : "Ativo"}${effect.state.target ? effect.state.target === "ally" ? " · Aliado" : " · Você" : ""}</span><h3>${escapeHtml(effect.feature.name)}</h3></div><div class="active-effect-details"><p>${escapeHtml(describeModifiers(effect, tier))}</p>${renderTokens(effect, escapeHtml)}<small>Termina: ${escapeHtml(describeEndConditions(effect))}</small>${effect.activation.reminders?.length ? `<em><b>Lembrete de mesa</b>${effect.activation.reminders.map(escapeHtml).join(" · ")}</em>` : ""}</div><button class="active-effect-end" type="button" data-action="end-feature-effect" data-feature-id="${escapeHtml(effect.feature.id)}">Encerrar</button></article>`).join("")}${sheetEffects.map((effect) => renderConditionalEffect(character, effect, escapeHtml)).join("")}</div></section>`;
}

function renderConditionalEffect(character: Character, effect: ConditionalSheetModifierEffect, escapeHtml: (value: string) => string): string {
  const sourceLabel = effect.source.type === "card" ? "Loadout" : effect.source.sourceType === "subclass" ? "Feature de subclasse" : effect.source.sourceType === "ancestry" ? "Ancestralidade" : "Feature de classe";
  const modifier = describeSheetModifiers(effect.modifiers, character);
  const reason = effect.reason ?? describeCondition(character, effect.condition, effect.active);
  const grant = effect.condition?.kind === "no-active-weapons" && effect.source.type === "feature" ? effect.source.grantedWeapon : undefined;
  return `<article class="active-effect active-sheet-effect ${effect.active ? "is-active" : "is-inactive"}"><div class="active-effect-title"><span>${escapeHtml(grant ? effect.source.name : sourceLabel)}</span><h3>${escapeHtml(grant?.name ?? effect.source.name)}</h3></div><div class="active-effect-details"><strong class="automatic-effect-status" aria-live="polite">${effect.active ? `Ativo · ${escapeHtml(modifier)}` : "Inativo · bônus não aplicado"}</strong><small aria-live="polite">${escapeHtml(reason)}</small>${effect.active ? "" : `<em>Quando ativo: ${escapeHtml(modifier)}</em>`}</div></article>`;
}

function renderTokens(effect: ActiveFeatureEffect, escapeHtml: (value: string) => string): string {
  const tokens = effect.state.tokens;
  if (!tokens) return "";
  return `<div class="active-effect-tokens"><span>${escapeHtml(tokens.label)}</span><div><button type="button" data-action="change-feature-effect-tokens" data-feature-id="${escapeHtml(effect.feature.id)}" data-token-delta="-1" ${tokens.value ? "" : "disabled"} aria-label="Gastar ficha">−</button><strong>${tokens.value}</strong><button type="button" data-action="change-feature-effect-tokens" data-feature-id="${escapeHtml(effect.feature.id)}" data-token-delta="1" aria-label="Adicionar ficha">+</button></div></div>`;
}

function describeModifiers(effect: ActiveFeatureEffect, tier: number): string {
  const descriptions = effect.activation.modifiers.flatMap((modifier) => {
    if (modifier.kind === "defense") return [`+${modifier.amount} em ${modifier.fields.map(describeDefenseField).join(" e ")}`];
    if (modifier.kind === "defense-per-tier") return [`+${tier} nos limiares ${modifier.fields.map(describeDefenseField).join(" e ")}`];
    return [];
  });
  return descriptions.join(" · ") || "Efeito ativo";
}

function describeEndConditions(effect: ActiveFeatureEffect): string {
  if (!effect.activation.endsOn.length) return "ao encerrar manualmente";
  return effect.activation.endsOn.map((condition) => ({
    "scene-end": "fim da cena (encerre manualmente)",
    "severe-damage": "dano severo em você (encerre manualmente)",
    "short-rest": "descanso breve",
    "long-rest": "descanso longo",
    "any-rest": "qualquer descanso",
    "next-successful-attack": "próximo ataque bem-sucedido (encerre manualmente)"
  })[condition]).join(" ou ");
}

function describeDefenseField(field: "evasion" | "armor" | "minor" | "major"): string {
  return ({ evasion: "Evasão", armor: "Armadura", minor: "Menor", major: "Maior" })[field];
}

function describeSheetModifiers(modifiers: CharacterSheetModifier[], character: Character): string {
  return modifiers.map((modifier) => {
    if (modifier.kind === "attribute") return `+${modifier.amount} em ${describeAttribute(modifier.attributeId)}`;
    if (modifier.kind === "defense") return `+${modifier.amount} em ${describeDefenseField(modifier.field)}`;
    if (modifier.kind === "resource-max") return `+${modifier.amount} no máximo de ${modifier.resourceId}`;
    if (modifier.kind === "rest-move-bonus") return `+${modifier.amount} ${modifier.amount === 1 ? "movimento" : "movimentos"} de descanso`;
    if (modifier.kind === "defense-per-proficiency") return `+${modifier.amount * character.proficiency} em ${describeDefenseField(modifier.field)}`;
    const multiplier = modifier.multiplier ?? 1;
    const divisor = modifier.divisor ?? 1;
    const amount = getDefensePerAttributeAmount(modifier, character.attributes);
    const attribute = describeAttribute(modifier.attributeId);
    const formula = multiplier === 1 && divisor === 2 ? `metade de ${attribute}` : `${multiplier === 1 ? "" : `${multiplier} × `}${attribute}${divisor === 1 ? "" : ` ÷ ${divisor}`}`;
    return `${amount >= 0 ? "+" : "−"}${Math.abs(amount)} em ${describeDefenseField(modifier.field)} · ${formula} atual`;
  }).join(" · ");
}

function describeCondition(character: Character, condition: SheetModifierCondition | undefined, active: boolean): string {
  if (!condition) return "Carta ativa no Loadout.";
  if (condition.kind === "no-active-weapons") return "Requer que nenhuma outra arma esteja ativa.";
  if (condition.kind === "equipped-armor") return active ? "Armadura equipada: requisito atendido." : "Requer uma armadura equipada.";
  if (condition.kind === "active-domain-cards") return active ? `${condition.minimum} ou mais cartas deste domínio no Loadout: requisito atendido.` : `Requer ${condition.minimum} ou mais cartas deste domínio no Loadout.`;
  const resource = character.resources.find((entry) => entry.id === condition.resourceId);
  const current = resource?.value ?? 0;
  const maximum = resource?.max ?? 0;
  const label = condition.resourceId === "hope" ? "Esperanças" : resource?.label ?? condition.resourceId;
  return active ? `${current}/${maximum} ${label}: requisito atendido.` : `${current}/${maximum} ${label}: requer pelo menos ${condition.minimum}.`;
}

function describeAttribute(attributeId: "for" | "dex" | "con" | "int" | "wil" | "cha"): string {
  return ({ for: "Força", dex: "Agilidade", cha: "Finesse", wil: "Instinto", con: "Presença", int: "Conhecimento" })[attributeId];
}
