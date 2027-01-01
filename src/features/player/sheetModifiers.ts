import type { Catalog } from "../../domain/catalog";
import { normalizeBeastform, resolveActiveBeastform } from "../../domain/beastform";
import { normalizeMartialStance, resolveMartialStance } from "../../domain/martialStance";
import type { Attribute, CardDefinition, Character, CharacterSheetModifier, Defense, FeatureDefinition, SheetModifierCondition } from "../../domain/types";
import { cardReactivationLabels, getUnavailableCard, isCardUnavailable } from "./cardAvailability";
import { getActiveWeaponRequirement } from "../inventory/inventoryModel";
import { getArmorResource, getEffectiveCombat, limitArmor } from "../inventory/combatModifiers";
import { getArmorMarks, getEquippedArmorEntries, reconcileArmorInventory, setArmorMarks } from "../inventory/armorTracking";
import { getActiveFeatureEffectDefenseModifiers } from "../feature-effects/featureEffects";

/** Um bônus condicional que está valendo agora e merece ser explicado na ficha. */
export type ConditionalSheetModifierEffect = {
  source: CardDefinition | FeatureDefinition;
  condition?: SheetModifierCondition;
  modifiers: CharacterSheetModifier[];
  active: boolean;
  reason?: string;
};

/**
 * Calcula os bônus permanentes das fontes ativas da ficha.
 *
 * A coleta centraliza Features e cartas ativas. Assim, mover uma carta para o
 * Loadout aplica seus bônus passivos; devolvê-la ao Vault os remove sem
 * gravar modificadores duplicados na ficha.
 */
export function synchronizeCharacterSheetModifiers(character: Character, catalog: Catalog): Character {
  return resolveCharacterSheet(character, catalog).character;
}

export function resolveCharacterSheet(character: Character, catalog: Catalog) {
  character = reconcileArmorInventory(character, catalog);
  if (character.inventory.armorTracking) character = setArmorMarks(character, getArmorMarks(character));
  const modifiers = getActiveSheetModifiers(character, catalog);
  const attributes = getModifiedAttributes(character.attributes, modifiers);
  const resourceBonuses = getResourceBonuses(modifiers);
  const defense = getModifiedDefense(character, attributes, modifiers);
  const findItem = (id: string) => catalog.items.find((item) => item.id === id);
  const featureModifiers = getActiveFeatureEffectDefenseModifiers(character, catalog);
  const combat = getEffectiveCombat({ ...character, attributes, defense }, findItem, featureModifiers, catalog);
  const armorResource = getArmorResource(character);
  const resources = character.resources.map((resource) => {
    if (resource === armorResource) {
      const marked = getArmorMarks(character);
      if (combat.armorPending) return resource.value === marked ? resource : { ...resource, value: marked };
      const baseMax = combat.defense.armor;
      const max = limitArmor(baseMax + (resourceBonuses.get("armor-slots") ?? 0));
      const value = Math.min(marked, max);
      return resource.baseMax === baseMax && resource.max === max && resource.value === value
        ? resource : { ...resource, baseMax, max, value };
    }
    const baseMax = getProgressionResourceBaseMax(character, catalog, resource.id, resource.baseMax ?? resource.max);
    const scarPenalty = resource.id === "hope" ? character.scars?.length ?? 0 : 0;
    const max = Math.max(0, baseMax + (resourceBonuses.get(resource.id) ?? 0) - scarPenalty);
    return resource.baseMax === baseMax && resource.max === max && resource.value <= max
      ? resource
      : { ...resource, baseMax, max, value: Math.min(resource.value, max) };
  });

  const resourcesChanged = resources.some((resource, index) => resource !== character.resources[index]);
  const attributesChanged = attributes.some((attribute, index) => attribute !== character.attributes[index]);
  const defenseChanged = !sameDefense(character.defense, defense) || !character.baseDefense;
  const synchronized = resourcesChanged || attributesChanged || defenseChanged
    ? { ...character, attributes, resources, defense, baseDefense: character.baseDefense ?? character.defense }
    : character;
  const armor = getArmorResource(synchronized);
  const resolved = normalizeMartialStance(normalizeBeastform(!combat.armorPending && armor ? setArmorMarks(synchronized, armor.value) : synchronized));
  const stance = resolveMartialStance(resolved, catalog);
  const stanceDefense = stance?.active ? stance.stance?.defenseModifiers : undefined;
  const applyStance = (value: Defense): Defense => stanceDefense ? {
    ...value,
    evasion: value.evasion + (stanceDefense.evasion ?? 0),
    minor: value.minor + (stanceDefense.minor ?? 0),
    major: value.major + (stanceDefense.major ?? 0)
  } : value;
  const active = resolveActiveBeastform(resolved, catalog);
  if (!active?.available) return { character: resolved, attributes, ...combat, defense: applyStance(combat.defense) };

  const { form, state } = active;
  const effectiveAttributes = attributes.map((attribute) => {
    const bonus = (attribute.id === form.attributeId ? form.attributeBonus : 0)
      + (attribute.id === form.attack.attributeId ? form.additionalAttackAttributeBonus ?? 0 : 0)
      + (attribute.id === state.evolvedAttributeId ? 1 : 0);
    return bonus ? { ...attribute, value: attribute.value + bonus } : attribute;
  });
  const effectiveDefense = getModifiedDefense(resolved, effectiveAttributes, modifiers);
  const formCombat = getEffectiveCombat({ ...resolved, attributes: effectiveAttributes, defense: effectiveDefense }, findItem, featureModifiers, catalog);
  const thresholdBonus = form.thresholdBonus ?? 0;
  return { character: resolved, attributes: effectiveAttributes, armorPending: combat.armorPending, defense: applyStance({
    evasion: formCombat.defense.evasion + form.evasionBonus,
    armor: combat.defense.armor,
    minor: formCombat.defense.minor + thresholdBonus,
    major: formCombat.defense.major + thresholdBonus
  }) };
}

function getProgressionResourceBaseMax(character: Character, catalog: Catalog, resourceId: string, fallback: number): number {
  const selections = character.progression?.advancementSelections ?? [];
  const advances = selections.filter((selection) => selection.kind === resourceId).length;
  if (!advances) return fallback;
  if (resourceId === "hp") return (catalog.classes.find((entry) => entry.id === character.identity.primaryClassId)?.startingHitPoints ?? fallback) + advances;
  return resourceId === "stress" ? 6 + advances : fallback;
}

export function getActiveSheetModifiers(character: Character, catalog: Catalog): CharacterSheetModifier[] {
  return [
    ...getActiveAncestryFeatures(character, catalog),
    ...getActiveClassFeatures(character, catalog),
    ...getActiveMulticlassFeatures(character, catalog),
    ...getActiveCards(character, catalog)
  ].flatMap((definition) => (definition.sheetModifiers ?? []).filter((modifier) => isSheetModifierConditionMet(character, catalog, modifier.condition)));
}

/** Lista efeitos condicionais ativos ou inativos para explicar o cálculo sem persistir estado extra. */
export function getConditionalSheetModifierEffects(character: Character, catalog: Catalog): ConditionalSheetModifierEffect[] {
  const grouped = new Map<string, ConditionalSheetModifierEffect>();
  const sources: Array<CardDefinition | FeatureDefinition> = [
    ...getActiveClassFeatures(character, catalog),
    ...getActiveMulticlassFeatures(character, catalog),
    ...getActiveAncestryFeatures(character, catalog),
    ...getLoadoutCards(character, catalog)
  ];
  for (const source of sources) {
    const unavailable = source.type === "card" ? getUnavailableCard(character, source.id) : undefined;
    for (const modifier of source.sheetModifiers ?? []) {
      const cardEvasion = source.type === "card" && isEvasionSheetModifier(modifier);
      if (!modifier.condition && !cardEvasion) continue;
      if (unavailable && !cardEvasion) continue;
      const key = `${source.id}:${JSON.stringify(modifier.condition)}`;
      const effect = grouped.get(key);
      if (effect) effect.modifiers.push(modifier);
      else {
        const weaponRequirement = modifier.condition?.kind === "no-active-weapons" ? getActiveWeaponRequirement(character, catalog) : undefined;
        grouped.set(key, {
          source, condition: modifier.condition, modifiers: [modifier],
          active: !unavailable && (weaponRequirement?.active ?? isSheetModifierConditionMet(character, catalog, modifier.condition)),
          reason: unavailable ? `Carta desativada. Reativa ${cardReactivationLabels[unavailable.reactivation]}.` : weaponRequirement?.reason
        });
      }
    }
  }
  return [...grouped.values()];
}

export function isSheetModifierConditionMet(character: Character, catalog: Catalog, condition?: SheetModifierCondition): boolean {
  if (!condition) return true;
  if (condition.kind === "no-active-weapons") return getActiveWeaponRequirement(character, catalog).active;
  if (condition.kind === "equipped-armor") {
    const equipped = getEquippedArmorEntries(character, catalog);
    return equipped.length === 1 && equipped[0].quantity === 1 &&
      catalog.items.some((item) => item.id === equipped[0].definitionId && item.category === "armadura");
  }
  if (condition.kind === "active-domain-cards") {
    const amount = getActiveCards(character, catalog).filter((card) => card.domainId === condition.domainId).length;
    return amount >= condition.minimum;
  }
  if (condition.kind === "resource-minimum") {
    return (character.resources.find((resource) => resource.id === condition.resourceId)?.value ?? 0) >= condition.minimum;
  }
  return false;
}

function getActiveCards(character: Character, catalog: Catalog): CardDefinition[] {
  return getLoadoutCards(character, catalog).filter(({ id }) => !isCardUnavailable(character, id));
}

function getLoadoutCards(character: Character, catalog: Catalog): CardDefinition[] {
  return [...new Set(character.deck.activeCardIds)]
    .flatMap((id) => [catalog.cards.find((card) => card.id === id)])
    .filter((card): card is CardDefinition => Boolean(card));
}

export function isEvasionSheetModifier(modifier: CharacterSheetModifier): boolean {
  return "field" in modifier && modifier.field === "evasion";
}

function getActiveAncestryFeatures(character: Character, catalog: Catalog): FeatureDefinition[] {
  const selected = character.identity.ancestryFeatureIds;
  if (!selected) return [];
  return [selected.top, selected.bottom]
    .flatMap((id) => id ? [catalog.features.find((feature) => feature.id === id)] : [])
    .filter((feature): feature is FeatureDefinition => Boolean(feature && feature.sourceType === "ancestry"));
}

export function getActiveClassFeatures(character: Character, catalog: Catalog): FeatureDefinition[] {
  const characterClass = catalog.classes.find((entry) => entry.id === character.identity.primaryClassId);
  if (!characterClass) return [];
  const featureIds = new Set([...characterClass.featureIds, characterClass.hopeFeatureId]);
  const subclass = catalog.subclasses.find((entry) => entry.id === character.identity.primarySubclassId && entry.classId === characterClass.id);
  if (subclass) {
    const acquired = new Set(character.progression?.acquiredSubclassTiers ?? ["foundation"]);
    if (acquired.has("foundation")) subclass.foundationFeatureIds.forEach((id) => featureIds.add(id));
    if (acquired.has("specialized")) subclass.specializationFeatureIds.forEach((id) => featureIds.add(id));
    if (acquired.has("mastery")) subclass.masteryFeatureIds.forEach((id) => featureIds.add(id));
  }
  return [...featureIds]
    .flatMap((id) => [catalog.features.find((feature) => feature.id === id)])
    .filter((feature): feature is FeatureDefinition => Boolean(feature));
}

/** A Multiclasse concede uma Feature de classe e uma Fundação adicionais. */
export function getActiveMulticlassFeatures(character: Character, catalog: Catalog): FeatureDefinition[] {
  const multiclass = character.progression?.multiclass;
  if (!multiclass) return [];
  return [multiclass.featureId, multiclass.foundationFeatureId]
    .flatMap((id) => [catalog.features.find((feature) => feature.id === id)])
    .filter((feature): feature is FeatureDefinition => Boolean(feature));
}

function getResourceBonuses(modifiers: CharacterSheetModifier[]): Map<string, number> {
  return modifiers.reduce((bonuses, modifier) => {
    if (modifier.kind === "resource-max") bonuses.set(modifier.resourceId, (bonuses.get(modifier.resourceId) ?? 0) + modifier.amount);
    return bonuses;
  }, new Map<string, number>());
}

function getModifiedAttributes(attributes: Attribute[], modifiers: CharacterSheetModifier[]): Attribute[] {
  return attributes.map((attribute) => {
    const baseValue = attribute.baseValue ?? attribute.value;
    const amount = modifiers.reduce((total, modifier) => modifier.kind === "attribute" && modifier.attributeId === attribute.id ? total + modifier.amount : total, 0);
    const value = baseValue + amount;
    return attribute.baseValue === baseValue && attribute.value === value ? attribute : { ...attribute, baseValue, value };
  });
}

function getModifiedDefense(character: Character, attributes: Attribute[], modifiers: CharacterSheetModifier[]): Defense {
  const base = getProgressionBaseDefense(character);
  return modifiers.reduce<Defense>((defense, modifier) => {
    if (modifier.kind === "defense") return { ...defense, [modifier.field]: defense[modifier.field] + modifier.amount };
    if (modifier.kind === "defense-per-attribute") return { ...defense, [modifier.field]: defense[modifier.field] + getDefensePerAttributeAmount(modifier, attributes) };
    if (modifier.kind === "defense-per-proficiency") return { ...defense, [modifier.field]: defense[modifier.field] + character.proficiency * modifier.amount };
    return defense;
  }, { ...base });
}

export function getDefensePerAttributeAmount(modifier: Extract<CharacterSheetModifier, { kind: "defense-per-attribute" }>, attributes: Attribute[]): number {
  const value = attributes.find((attribute) => attribute.id === modifier.attributeId)?.value ?? 0;
  return Math.ceil(value * (modifier.multiplier ?? 1) / (modifier.divisor ?? 1));
}

/** Reconstitui bônus permanentes de Evasão, inclusive em fichas salvas antes da correção. */
function getProgressionBaseDefense(character: Character): Defense {
  const base = character.baseDefense ?? character.defense;
  const evasionAdvances = (character.progression?.advancementSelections ?? []).filter((selection) => selection.kind === "evasion").length;
  return { ...base, evasion: base.evasion + evasionAdvances };
}

function sameDefense(left: Defense, right: Defense): boolean {
  return left.evasion === right.evasion && left.armor === right.armor && left.minor === right.minor && left.major === right.major;
}
