import type { Catalog } from "./catalog";
import type { Attribute, BeastformBaseSelection, BeastformCatalog, BeastformComposition, BeastformCompositionRule, BeastformOption, Character, CharacterActiveBeastform, FeatureDefinition } from "./types";

type BeastformFeature = FeatureDefinition & { beastform: BeastformCatalog };
type FixedBeastform = Extract<BeastformOption, { kind: "fixed" }> & { additionalAttackAttributeBonus?: number };
type ActiveBeastform = { state: CharacterActiveBeastform } & (
  | { available: true; feature: BeastformFeature; form: FixedBeastform }
  | { available: false; feature?: undefined; form?: undefined }
);

const attributeIds = new Set<unknown>(["for", "dex", "con", "int", "wil", "cha"]);
const attackRanges = new Set<unknown>(["corpo-a-corpo", "muito-proximo", "proximo", "longe", "muito-longe"]);
const damageTypes = new Set<unknown>(["fisico", "magico", "fisico-ou-magico"]);

function isAttributeId(value: unknown): value is Attribute["id"] {
  return attributeIds.has(value);
}

function hasText(value: unknown): value is string {
  return typeof value === "string" && Boolean(value.trim());
}

function isBenefitId(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function isUniqueIds(values: unknown, isId = hasText): values is string[] {
  return Array.isArray(values) && [...values].every(isId) && new Set(values).size === values.length;
}

function isProfileValid(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const { attributeId, attributeBonus, evasionBonus, attack } = value as Partial<FixedBeastform>;
  return isAttributeId(attributeId) && Number.isSafeInteger(attributeBonus) && Number.isSafeInteger(evasionBonus)
    && Boolean(attack && typeof attack === "object" && isAttributeId(attack.attributeId) && attackRanges.has(attack.range)
      && damageTypes.has(attack.damageType) && hasText(attack.damage));
}

function isCompositionRuleValid(value: unknown, tier: number): boolean {
  if (!value || typeof value !== "object") return false;
  const rule = value as BeastformCompositionRule;
  if (![1, 2, 3].includes(rule.maxBaseTier) || rule.maxBaseTier >= tier) return false;
  if (rule.kind === "upgrade") return [rule.damageBonus, rule.attackAttributeBonus, rule.evasionBonus].every(Number.isSafeInteger)
    && (rule.increaseDamageDie === undefined || typeof rule.increaseDamageDie === "boolean");
  return rule.kind === "hybrid" && [rule.baseCount, rule.advantageCount, rule.featureCount, rule.extraStress]
    .every((count) => Number.isSafeInteger(count) && count > 0)
    && rule.baseCount <= 3 && rule.advantageCount <= 5 && rule.featureCount <= 3 && rule.extraStress <= 2
    && isProfileValid(rule.profile);
}

export function isBeastformCatalogValid(value: unknown): value is BeastformCatalog {
  if (!value || typeof value !== "object") return false;
  const { forms, evolutionFeatureId } = value as Partial<BeastformCatalog>;
  if (!Array.isArray(forms) || !forms.length || (evolutionFeatureId !== undefined && !hasText(evolutionFeatureId))) return false;
  const ids = new Set<string>();
  for (const form of forms) {
    if (!form || typeof form !== "object" || !hasText(form.id) || form.id !== form.id.trim() || ids.has(form.id)
      || !hasText(form.name) || !hasText(form.summary) || ![1, 2, 3, 4].includes(form.tier)) return false;
    ids.add(form.id);
    if (form.kind === "composite") {
      if (form.composition !== undefined && !isCompositionRuleValid(form.composition, form.tier)) return false;
      continue;
    }
    if (form.kind !== "fixed" || !isProfileValid(form) || (form.thresholdBonus !== undefined && !Number.isSafeInteger(form.thresholdBonus))) return false;
    if (!Array.isArray(form.advantages) || ![...form.advantages].every(hasText)
      || (form.advantageIds !== undefined && (!isUniqueIds(form.advantageIds, isBenefitId) || form.advantageIds.length !== form.advantages.length))) return false;
    if (!Array.isArray(form.features) || ![...form.features].every((feature) => feature && typeof feature === "object" && hasText(feature.name) && hasText(feature.summary)
      && (feature.id === undefined || isBenefitId(feature.id)) && (feature.thresholdBonus === undefined || Number.isSafeInteger(feature.thresholdBonus)))) return false;
    if (!isUniqueIds(form.features.flatMap(({ id }) => id ? [id] : []), isBenefitId)) return false;
  }
  return forms.some((form) => form.kind === "fixed") && forms.every((form) => {
    if (form.kind !== "composite" || !form.composition) return true;
    const rule = form.composition;
    const { bases } = getBeastformCompositionChoices(form, forms, []);
    if (rule.kind === "upgrade") return bases.some((base) => base.kind === "fixed"
      && Boolean(upgradeDamage(base.attack.damage, rule.damageBonus, rule.increaseDamageDie)));
    return hasViableHybrid(form, forms);
  });
}

function potentialBenefits(form: BeastformOption, forms: BeastformOption[]): { advantages: Set<string>; features: Set<string> } | undefined {
  if (form.kind === "fixed") return {
    advantages: new Set(form.advantageIds ?? []),
    features: new Set(form.features.flatMap(({ id }) => id ? [id] : []))
  };
  const rule = form.composition;
  if (!rule) return undefined;
  const bases = getCompositionBases(form, forms, false);
  if (rule.kind === "upgrade") {
    const eligible = bases.filter((base) => base.kind === "fixed"
      && Boolean(upgradeDamage(base.attack.damage, rule.damageBonus, rule.increaseDamageDie)));
    if (!eligible.length) return undefined;
    return mergeBenefits(eligible.map((base) => potentialBenefits(base, forms)!));
  }
  const viable = viableHybridGroups(bases, forms, rule.baseCount, rule.advantageCount, rule.featureCount);
  return viable.length ? mergeBenefits(viable.map((group) => mergeBenefits(group))) : undefined;
}

function mergeBenefits(groups: { advantages: Set<string>; features: Set<string> }[]) {
  return {
    advantages: new Set(groups.flatMap(({ advantages }) => [...advantages])),
    features: new Set(groups.flatMap(({ features }) => [...features]))
  };
}

function viableHybridGroups(bases: BeastformOption[], forms: BeastformOption[], count: number, advantages: number, features: number) {
  const groups: { advantages: Set<string>; features: Set<string> }[][] = [];
  const choose = (start: number, picked: { advantages: Set<string>; features: Set<string> }[]) => {
    if (picked.length === count) {
      const total = mergeBenefits(picked);
      if (total.advantages.size >= advantages && total.features.size >= features) groups.push(picked);
      return;
    }
    for (let index = start; index <= bases.length - (count - picked.length); index++) {
      const benefits = potentialBenefits(bases[index], forms);
      if (benefits) choose(index + 1, [...picked, benefits]);
    }
  };
  choose(0, []);
  return groups;
}

function hasViableHybrid(form: BeastformOption, forms: BeastformOption[]): boolean {
  if (form.kind !== "composite" || form.composition?.kind !== "hybrid") return false;
  const rule = form.composition;
  return viableHybridGroups(getCompositionBases(form, forms, true), forms,
    rule.baseCount, rule.advantageCount, rule.featureCount).length > 0;
}

function getCompositionBases(form: BeastformOption, forms: BeastformOption[], allowComposed: boolean) {
  const rule = form.kind === "composite" ? form.composition : undefined;
  return forms.filter((entry) => {
    if (!rule || entry.tier > rule.maxBaseTier) return false;
    if (entry.kind === "fixed") return rule.kind === "upgrade" || Boolean(entry.advantageIds?.length || entry.features.some(({ id }) => id));
    return allowComposed && form.tier === 4 && rule.kind === "hybrid" && entry.tier === 3 && Boolean(entry.composition);
  });
}

export function getBeastformCompositionChoices(form: BeastformOption, forms: BeastformOption[], baseFormIds: string[], baseCompositions?: BeastformComposition["baseCompositions"], allowComposed = true) {
  const bases = getCompositionBases(form, forms, allowComposed);
  const chosen = bases.filter(({ id }) => baseFormIds.includes(id)).flatMap((entry) => {
    const profile = entry.kind === "fixed" ? entry : resolveBeastformProfile(entry, forms, baseCompositions?.[entry.id], false);
    return profile ? [profile] : [];
  });
  const advantages = chosen.flatMap((base) => (base.advantageIds ?? []).map((id, index) => ({
    id, key: `${base.id}:${id}`, baseName: base.name, name: base.advantages[index]
  })));
  const features = chosen.flatMap((base) => base.features.flatMap((feature) => feature.id ? [{
    ...feature, id: feature.id, key: `${base.id}:${feature.id}`, baseName: base.name
  }] : []));
  return { bases, advantages, features };
}

function pickBenefits<T extends { id: string; key: string }>(keys: string[] = [], options: T[], count: number): T[] | undefined {
  if (keys.length !== count) return undefined;
  const picked = keys.flatMap((key) => options.filter((option) => option.key === key));
  return picked.length === count && new Set(picked.map(({ id }) => id)).size === count ? picked : undefined;
}

function upgradeDamage(damage: string, bonus: number, increaseDie?: boolean): string | undefined {
  const match = /^d(4|6|8|10|12)([+-]\d+)?$/.exec(damage);
  if (!match) return undefined;
  const dice = [4, 6, 8, 10, 12];
  const die = dice[dice.indexOf(Number(match[1])) + (increaseDie ? 1 : 0)];
  const total = Number(match[2] ?? 0) + bonus;
  return die && Number.isSafeInteger(total) ? `d${die}${total > 0 ? "+" : ""}${total || ""}` : undefined;
}

export function resolveBeastformProfile(form: BeastformOption, forms: BeastformOption[], selection?: BeastformComposition, allowComposed = true): FixedBeastform | undefined {
  if (form.kind === "fixed") return selection ? undefined : form;
  const rule = form.composition;
  if (!rule || !selection || !isCompositionSelectionValid(selection)) return undefined;
  const { baseFormIds, advantageIds, featureIds, baseCompositions } = selection;
  const { bases, advantages, features } = getBeastformCompositionChoices(form, forms, baseFormIds, baseCompositions, allowComposed);
  const selectedBases = bases.filter(({ id }) => baseFormIds.includes(id));
  const composed = selectedBases.filter((base) => base.kind === "composite");
  if (Object.keys(baseCompositions ?? {}).length !== composed.length
    || composed.some((base) => !Object.hasOwn(baseCompositions ?? {}, base.id)
      || !resolveBeastformProfile(base, forms, baseCompositions?.[base.id], false))) return undefined;
  const identity = { id: form.id, name: form.name, tier: form.tier, summary: form.summary, kind: "fixed" as const };
  if (rule.kind === "upgrade") {
    if (baseFormIds.length !== 1 || selectedBases.length !== 1 || advantageIds?.length || featureIds?.length) return undefined;
    const base = selectedBases[0];
    if (base.kind !== "fixed") return undefined;
    const damage = upgradeDamage(base.attack.damage, rule.damageBonus, rule.increaseDamageDie);
    if (!damage) return undefined;
    const sameAttribute = base.attack.attributeId === base.attributeId;
    return { ...base, ...identity, attack: { ...base.attack, damage }, evasionBonus: base.evasionBonus + rule.evasionBonus,
      attributeBonus: base.attributeBonus + (sameAttribute ? rule.attackAttributeBonus : 0),
      additionalAttackAttributeBonus: sameAttribute ? undefined : rule.attackAttributeBonus };
  }
  if (baseFormIds.length !== rule.baseCount || selectedBases.length !== rule.baseCount) return undefined;
  const selectedAdvantages = pickBenefits(advantageIds, advantages, rule.advantageCount);
  const selectedFeatures = pickBenefits(featureIds, features, rule.featureCount);
  if (!selectedAdvantages || !selectedFeatures) return undefined;
  return { ...rule.profile, ...identity, advantages: selectedAdvantages.map(({ name }) => name),
    advantageIds: selectedAdvantages.map(({ id }) => id), features: selectedFeatures,
    thresholdBonus: selectedFeatures.reduce((total, feature) => total + (feature.thresholdBonus ?? 0), 0) };
}

export function getBeastformTier(level: number): BeastformOption["tier"] {
  return level >= 8 ? 4 : level >= 5 ? 3 : level >= 2 ? 2 : 1;
}

function findBeastformCatalog(character: Character, catalog: Catalog, featureId?: string): BeastformFeature | undefined {
  const primaryClass = catalog.classes.find(({ id }) => id === character.identity.primaryClassId);
  const multiclass = character.progression?.multiclass;
  return catalog.features.find((feature): feature is BeastformFeature => {
    if ((featureId && feature.id !== featureId) || feature.sourceType !== "class" || feature.tier !== "class"
      || !isBeastformCatalogValid(feature.beastform)) return false;
    if (primaryClass?.id === feature.sourceId && primaryClass.featureIds.includes(feature.id)) return true;
    return multiclass?.featureId === feature.id && multiclass.classId === feature.sourceId
      && catalog.classes.some(({ id, featureIds }) => id === feature.sourceId && featureIds.includes(feature.id));
  });
}

export function getBeastformCatalog(character: Character, catalog: Catalog): BeastformFeature | undefined {
  return findBeastformCatalog(character, catalog);
}

export function canUseBeastformEvolution(character: Character, catalog: Catalog, featureId: string): boolean {
  const feature = findBeastformCatalog(character, catalog, featureId);
  if (!feature?.beastform.evolutionFeatureId || character.identity.primaryClassId !== feature.sourceId) return false;
  const hopeId = feature.beastform.evolutionFeatureId;
  return catalog.classes.some((entry) => entry.id === feature.sourceId && entry.hopeFeatureId === hopeId)
    && catalog.features.some((entry) => entry.id === hopeId && entry.packId === feature.packId
      && entry.sourceType === "class" && entry.sourceId === feature.sourceId && entry.tier === "hope");
}

function getResource(character: Character, id: "hp" | "hope" | "stress") {
  const usefulResources = character.resources.filter((entry) => entry && typeof entry === "object"
    && entry.source !== "custom" && Number.isSafeInteger(entry.value) && entry.value >= 0
    && Number.isSafeInteger(entry.max) && entry.max >= 0);
  return usefulResources.find((entry) => entry.id === id) ?? usefulResources.find((entry) => entry.tone === id);
}

function isValidSelection(value: unknown): value is CharacterActiveBeastform {
  if (!value || typeof value !== "object") return false;
  const { featureId, formId, evolvedAttributeId, composition } = value as Partial<CharacterActiveBeastform>;
  return hasText(featureId) && featureId === featureId.trim() && hasText(formId) && formId === formId.trim()
    && (evolvedAttributeId === undefined || isAttributeId(evolvedAttributeId))
    && (composition === undefined || isCompositionSelectionValid(composition));
}

function isBaseSelectionValid(value: unknown): value is BeastformBaseSelection {
  if (!value || typeof value !== "object") return false;
  const { baseFormIds, advantageIds, featureIds } = value as Partial<BeastformComposition>;
  return isUniqueIds(baseFormIds) && baseFormIds.length <= 3
    && (advantageIds === undefined || isUniqueIds(advantageIds) && advantageIds.length <= 5)
    && (featureIds === undefined || isUniqueIds(featureIds) && featureIds.length <= 3);
}

function isCompositionSelectionValid(value: unknown): value is BeastformComposition {
  if (!isBaseSelectionValid(value)) return false;
  if (!("baseCompositions" in value) || value.baseCompositions === undefined) return true;
  const nested = value.baseCompositions;
  return Boolean(nested && typeof nested === "object" && !Array.isArray(nested)
    && Object.entries(nested).every(([id, base]) => value.baseFormIds.includes(id) && isBaseSelectionValid(base) && !("baseCompositions" in base)));
}

function copyBaseSelection(selection: BeastformBaseSelection): BeastformBaseSelection {
  return { baseFormIds: [...selection.baseFormIds],
    ...(selection.advantageIds ? { advantageIds: [...selection.advantageIds] } : {}),
    ...(selection.featureIds ? { featureIds: [...selection.featureIds] } : {}) };
}

function copySelection(selection: CharacterActiveBeastform): CharacterActiveBeastform {
  const { featureId, formId, evolvedAttributeId, composition } = selection;
  return { featureId, formId, ...(evolvedAttributeId ? { evolvedAttributeId } : {}), ...(composition ? {
    composition: { ...copyBaseSelection(composition), ...(composition.baseCompositions ? {
      baseCompositions: Object.fromEntries(Object.entries(composition.baseCompositions)
        .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0).map(([id, base]) => [id, copyBaseSelection(base)]))
    } : {}) }
  } : {}) };
}

export function endBeastform(character: Character): Character {
  if (!("activeBeastform" in character)) return character;
  const { activeBeastform: _form, ...remaining } = character;
  return remaining;
}

export function normalizeBeastform(character: Character): Character {
  const selection = character.activeBeastform;
  if (!isValidSelection(selection)) return endBeastform(character);
  const hp = getResource(character, "hp");
  if (hp && hp.value >= hp.max) return endBeastform(character);
  const normalized = copySelection(selection);
  return JSON.stringify(selection) === JSON.stringify(normalized) ? character : { ...character, activeBeastform: normalized };
}

export function resolveActiveBeastform(character: Character, catalog: Catalog): ActiveBeastform | undefined {
  const state = normalizeBeastform(character).activeBeastform;
  if (!state) return undefined;
  const feature = findBeastformCatalog(character, catalog, state.featureId);
  const option = feature?.beastform.forms.find((entry) => entry.id === state.formId);
  const form = option && feature && resolveBeastformProfile(option, feature.beastform.forms, state.composition);
  if (!feature || !form || form.tier > getBeastformTier(character.identity.level)
    || (state.evolvedAttributeId && !canUseBeastformEvolution(character, catalog, state.featureId))) return { state, available: false };
  return { state, feature, form, available: true };
}

export function activateBeastform(character: Character, catalog: Catalog, selection: CharacterActiveBeastform): { character: Character; error?: never } | { error: string; character?: never } {
  if (!isValidSelection(selection)) return { error: "Escolha uma Forma Bestial e um atributo válido para Evolução." };
  if (normalizeBeastform(character).activeBeastform) return { error: "Encerre a Forma Bestial atual antes de assumir outra." };
  const hp = getResource(character, "hp");
  if (!hp || hp.value >= hp.max) return { error: "A personagem precisa ter pelo menos 1 PV livre para assumir uma Forma Bestial." };
  const feature = findBeastformCatalog(character, catalog, selection.featureId);
  const form = feature?.beastform.forms.find(({ id }) => id === selection.formId);
  if (!feature || !form || form.tier > getBeastformTier(character.identity.level)) return { error: "Esta Forma Bestial está indisponível para a personagem." };
  if (!resolveBeastformProfile(form, feature.beastform.forms, selection.composition)) {
    return { error: "Complete a composição com formas-base e benefícios válidos." };
  }

  const evolvedAttributeId = selection.evolvedAttributeId;
  if (evolvedAttributeId && (!canUseBeastformEvolution(character, catalog, selection.featureId)
    || !character.attributes.some(({ id }) => id === evolvedAttributeId))) return { error: "Evolução está indisponível para esta personagem ou para o atributo escolhido." };
  const hope = evolvedAttributeId ? getResource(character, "hope") : undefined;
  if (evolvedAttributeId && (!hope || hope.max - hope.value < 3)) return { error: "São necessárias 3 Esperanças disponíveis para Evolução." };
  const extraStress = form.kind === "composite" && form.composition?.kind === "hybrid" ? form.composition.extraStress : 0;
  const stressCost = (evolvedAttributeId ? 0 : 1) + extraStress;
  const stress = stressCost ? getResource(character, "stress") : undefined;
  if (stressCost && (!stress || stress.max - stress.value < stressCost)) {
    return { error: stressCost === 1 ? "É necessário 1 espaço de Estresse livre para assumir a forma." : `São necessários ${stressCost} espaços de Estresse livres para assumir a forma.` };
  }
  const activeBeastform = copySelection(selection);
  const resources = character.resources.map((entry) => entry === hope ? { ...entry, value: entry.value + 3 }
    : entry === stress ? { ...entry, value: entry.value + stressCost } : entry);
  return { character: { ...character, resources, activeBeastform } };
}
