import type { Definition, GrantedWeaponProfile, FeatureDefinition, MartialStance, PackBundle, PackManifest } from "../../domain/types";
import { normalizeDefinitionRestTimings } from "../../domain/restTimingMigration.ts";
import { isRestRecoveryValid } from "../../domain/restRecovery.ts";
import { isBeastformCatalogValid } from "../../domain/beastform.ts";

/** Valida a estrutura mínima de um pack antes de qualquer escrita no IndexedDB. */
export function validatePackBundle(value: unknown, options: { strictItemProfiles?: boolean } = {}): PackBundle {
  if (!value || typeof value !== "object") throw new Error("O arquivo não contém um Pack válido.");
  const bundle = value as Partial<PackBundle>;
  const manifest = bundle.manifest;
  if (bundle.format !== "soulforge-pack-v1" || !manifest || typeof manifest !== "object" || !Array.isArray(bundle.definitions)) {
    throw new Error("Use um arquivo no formato .soulforge-pack.json.");
  }
  if (!manifest.id || !manifest.name || !manifest.version || !manifest.description) throw new Error("O manifesto do Pack está incompleto.");
  if (manifest.source !== undefined && (!manifest.source || typeof manifest.source !== "object" || !hasSourceMetadata(manifest.source))) throw new Error("A fonte declarada no manifesto do Pack é inválida.");
  if (!bundle.definitions.length) throw new Error("O Pack não possui Definitions para importar.");

  const knownTypes = new Set(["domain", "card", "item", "class", "subclass", "feature", "ancestry", "community", "transformation", "condition"]);
  const ids = new Set<string>();
  for (const definition of bundle.definitions) {
    if (!isDefinitionShapeValid(definition, manifest)) throw new Error("Uma Definition é inválida ou não pertence ao Pack informado.");
    if (ids.has(definition.id)) throw new Error("O Pack contém IDs de Definition repetidos.");
    if ("restRecovery" in definition && definition.restRecovery !== undefined && (definition.type !== "feature" || definition.sourceType !== "community" || !isRestRecoveryValid(definition.restRecovery))) {
      throw new Error(`A Definition “${definition.name}” possui recuperação no descanso inválida.`);
    }
    ids.add(definition.id);
  }

  const definitions = bundle.definitions as Definition[];
  for (const definition of definitions) {
    if (!("beastform" in definition) || definition.beastform === undefined) continue;
    if (definition.type !== "feature" || definition.sourceType !== "class" || definition.tier !== "class"
      || !isBeastformCatalogValid(definition.beastform)) throw new Error(`A Definition “${definition.name}” possui um catálogo de Formas Bestiais inválido.`);
    const owner = definitions.find((entry) => entry.type === "class" && entry.id === definition.sourceId);
    const evolutionId = definition.beastform.evolutionFeatureId;
    if (owner?.type !== "class" || !Array.isArray(owner.featureIds) || !owner.featureIds.includes(definition.id)
      || evolutionId && (owner.hopeFeatureId !== evolutionId || !definitions.some((entry) => entry.type === "feature"
        && entry.id === evolutionId && entry.sourceType === "class" && entry.sourceId === owner.id && entry.tier === "hope"))) {
      throw new Error(`A Feature “${definition.name}” possui referências inválidas de Forma Bestial ou Evolução.`);
    }
  }
  for (const feature of definitions.filter((definition) => definition.type === "feature" || definition.type === "card")) {
    if (!isGameMarkerListValid(feature.gameMarkers)) throw new Error(`A Feature “${feature.name}” possui marcadores de jogo inválidos.`);
    if (!isSheetModifierListValid(feature.sheetModifiers)) throw new Error(`A ${feature.type === "card" ? "carta" : "Feature"} “${feature.name}” possui modificadores de ficha inválidos.`);
    if (feature.type === "feature" && !isFeatureActivationValid(feature.activation)) throw new Error(`A Feature “${feature.name}” possui metadados de ativação inválidos.`);
    if (feature.type === "feature" && feature.startingDomainCardBonus !== undefined && (!Number.isInteger(feature.startingDomainCardBonus) || feature.startingDomainCardBonus < 0)) throw new Error(`A Feature “${feature.name}” possui bônus inicial de cartas inválido.`);
    if (feature.type === "feature" && !isFeatureCharacterFieldsValid(feature.characterFields)) throw new Error(`A Feature “${feature.name}” possui campos de personagem inválidos.`);
    if (feature.type === "feature" && !isGrantedWeaponValid(feature)) throw new Error(`A Feature “${feature.name}” possui arma concedida inválida.`);
    if (feature.type === "feature" && (feature.martialStances !== undefined || feature.martialStancePlay !== undefined) && !isMartialStancesValid(feature)) throw new Error(`A Feature “${feature.name}” possui posturas marciais inválidas.`);
  }
  for (const item of definitions.filter((definition) => definition.type === "item")) {
    if (!isItemDerivedDefenseModifierListValid(item.derivedDefenseModifiers)) throw new Error(`O item “${item.name}” possui modificadores derivados de defesa inválidos.`);
    if (options.strictItemProfiles) {
      const weapon = item.weaponProfile;
      const armor = item.armorProfile;
      if (item.category === "arma" || weapon !== undefined) {
        if (!weapon || item.category !== "arma" || !["primaria", "secundaria"].includes(weapon.category) ||
          !["dex", "for", "cha", "wil", "con", "int", "conjuracao"].includes(weapon.attackTrait) ||
          !["corpo-a-corpo", "muito-proximo", "proximo", "longe", "muito-longe"].includes(weapon.range) ||
          !["fisico", "magico", "fisico-ou-magico"].includes(weapon.damageType) ||
          typeof weapon.damage !== "string" || !weapon.damage.trim() || ![1, 2].includes(weapon.burden)) {
          throw new Error(`O item “${item.name}” possui perfil de arma inválido.`);
        }
      }
      if (item.category === "armadura" || armor !== undefined) {
        if (!armor || item.category !== "armadura" || ![armor.armor, armor.minorThreshold, armor.majorThreshold].every(Number.isFinite) ||
          armor.armor < 0 || armor.minorThreshold < 0 || armor.majorThreshold < armor.minorThreshold) {
          throw new Error(`O item “${item.name}” possui perfil de armadura inválido.`);
        }
      }
    }
  }

  function isGameMarkerListValid(value: unknown): boolean {
    if (value === undefined) return true;
    if (!Array.isArray(value)) return false;
    return value.every((marker) => {
      if (!marker || typeof marker !== "object") return false;
      const candidate = marker as { id?: unknown; kind?: unknown; label?: unknown; die?: unknown; quantity?: unknown; initialValue?: unknown; max?: unknown; reset?: unknown; eventChanges?: unknown; gainTrigger?: unknown; resetRecovery?: unknown };
      if (typeof candidate.id !== "string" || !candidate.id || typeof candidate.label !== "string" || !candidate.label) return false;
      if (candidate.reset !== undefined && !["session", "short-rest", "long-rest", "any-rest"].includes(String(candidate.reset))) return false;
      if (candidate.kind === "counter") {
        if (candidate.initialValue !== undefined && (!Number.isInteger(candidate.initialValue) || Number(candidate.initialValue) < 0)) return false;
        if (candidate.max !== undefined && (!Number.isInteger(candidate.max) || Number(candidate.max) < 0)) return false;
        if (!isGameMarkerEventChangesValid(candidate.eventChanges, candidate.reset)) return false;
        return candidate.quantity === undefined || isGameMarkerQuantityValid(candidate.quantity);
      }
      if (candidate.kind === "stored-dice") {
        if (candidate.reset !== "session" || candidate.gainTrigger !== "hope-roll" || !isGameMarkerQuantityValid(candidate.quantity) || !["d4", "d6", "d8", "d10", "d12", "d20"].includes(String(candidate.die))) return false;
        if (candidate.resetRecovery === undefined) return true;
        if (!candidate.resetRecovery || typeof candidate.resetRecovery !== "object") return false;
        const recovery = candidate.resetRecovery as { resourceId?: unknown; amountPerDie?: unknown };
        return typeof recovery.resourceId === "string" && Boolean(recovery.resourceId) && Number.isInteger(recovery.amountPerDie) && Number(recovery.amountPerDie) > 0;
      }
      return candidate.kind === "dice"
        && ["d4", "d6", "d8", "d10", "d12", "d20"].includes(String(candidate.die))
        && isGameMarkerQuantityValid(candidate.quantity);
    });
  }

  function isGameMarkerQuantityValid(value: unknown): boolean {
    if (!value || typeof value !== "object") return false;
    const candidate = value as { kind?: unknown; value?: unknown; attributeId?: unknown };
    if (candidate.kind === "fixed") return Number.isInteger(candidate.value) && Number(candidate.value) >= 0;
    if (candidate.kind === "attribute") return ["for", "dex", "con", "int", "wil", "cha"].includes(String(candidate.attributeId));
    return candidate.kind === "spellcast-trait" || candidate.kind === "proficiency" || candidate.kind === "character-level";
  }
  for (const community of definitions.filter((definition) => definition.type === "community")) {
    if (!Array.isArray(community.adjectives) || community.adjectives.length !== 6 || community.adjectives.some((value) => typeof value !== "string" || !value.trim())) {
      throw new Error(`A comunidade “${community.name}” precisa declarar exatamente seis adjetivos.`);
    }
    const feature = definitions.find((definition) => definition.id === community.featureId);
    if (!feature || feature.type !== "feature" || feature.sourceType !== "community" || feature.sourceId !== community.id) {
      throw new Error(`A comunidade “${community.name}” precisa incluir sua Feature de comunidade vinculada.`);
    }
  }
  for (const transformation of definitions.filter((definition) => definition.type === "transformation")) {
    if (typeof transformation.benefit !== "string" || !transformation.benefit.trim() || typeof transformation.drawback !== "string" || !transformation.drawback.trim() || !Array.isArray(transformation.narrativeQuestions) || !transformation.narrativeQuestions.length || transformation.narrativeQuestions.some((question) => typeof question !== "string" || !question.trim()) || (transformation.image !== undefined && (typeof transformation.image !== "string" || !transformation.image.trim())) || (transformation.rulesNotes !== undefined && (!Array.isArray(transformation.rulesNotes) || transformation.rulesNotes.some((note) => typeof note !== "string" || !note.trim())))) {
      throw new Error(`A transformação “${transformation.name}” precisa declarar benefício, desvantagem e perguntas narrativas.`);
    }
    if (!isGameMarkerListValid(transformation.gameMarkers)) throw new Error(`A transformação “${transformation.name}” possui marcadores de jogo inválidos.`);
    if (!isDefinitionChoicesValid(transformation.choices) || !isDefinitionRestActionsValid(transformation.restActions, transformation.choices)) throw new Error(`A transformação “${transformation.name}” possui escolhas ou ações de descanso inválidas.`);
  }
  for (const condition of definitions.filter((definition) => definition.type === "condition")) {
    if (!["standard", "special"].includes(condition.category) || typeof condition.effect !== "string" || !condition.effect.trim() || typeof condition.clearing !== "string" || !condition.clearing.trim() || (condition.image !== undefined && (typeof condition.image !== "string" || !condition.image.trim())) || (condition.rulesNotes !== undefined && (!Array.isArray(condition.rulesNotes) || condition.rulesNotes.some((note) => typeof note !== "string" || !note.trim())))) {
      throw new Error(`A condição “${condition.name}” precisa declarar categoria, efeito e encerramento válidos.`);
    }
  }
  return { format: "soulforge-pack-v1", manifest: manifest as PackManifest, definitions: definitions.map(normalizeDefinitionRestTimings) };

  function isDefinitionShapeValid(definition: unknown, candidateManifest: Partial<PackManifest>): definition is { id: string; name: string; summary: string; packId: string; type: string } {
    if (!definition || typeof definition !== "object") return false;
    const candidate = definition as { type?: string; id?: string; name?: string; summary?: string; packId?: string };
    return Boolean(knownTypes.has(candidate.type ?? "") && candidate.id && candidate.name && candidate.summary && candidate.packId === candidateManifest.id);
  }

  function hasSourceMetadata(value: object): boolean {
    const source = value as { name?: unknown; url?: unknown; version?: unknown; reviewedAt?: unknown };
    return typeof source.name === "string" && Boolean(source.name.trim()) && typeof source.url === "string" && /^https:\/\//.test(source.url) && typeof source.version === "string" && Boolean(source.version.trim()) && typeof source.reviewedAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(source.reviewedAt);
  }

  function isSheetModifierListValid(value: unknown): boolean {
    if (value === undefined) return true;
    if (!Array.isArray(value)) return false;
    return value.every((modifier) => {
      if (!modifier || typeof modifier !== "object") return false;
      const candidate = modifier as { kind?: string; resourceId?: unknown; attributeId?: unknown; field?: unknown; amount?: unknown; multiplier?: unknown; divisor?: unknown; condition?: unknown };
      if (!isSheetModifierConditionValid(candidate.condition)) return false;
      if (candidate.kind === "resource-max") return typeof candidate.resourceId === "string" && Boolean(candidate.resourceId) && Number.isFinite(candidate.amount);
      if (candidate.kind === "rest-move-bonus") return Number.isInteger(candidate.amount) && Number(candidate.amount) > 0;
      if (candidate.kind === "attribute") return ["for", "dex", "con", "int", "wil", "cha"].includes(String(candidate.attributeId)) && Number.isFinite(candidate.amount);
      if (candidate.kind === "defense-per-attribute") return ["evasion", "armor", "minor", "major"].includes(String(candidate.field)) && ["for", "dex", "con", "int", "wil", "cha"].includes(String(candidate.attributeId)) && (candidate.multiplier === undefined || Number.isFinite(candidate.multiplier)) && (candidate.divisor === undefined || Number.isFinite(candidate.divisor) && Number(candidate.divisor) > 0);
      if (!Number.isFinite(candidate.amount)) return false;
      if (candidate.kind === "defense") return typeof candidate.field === "string" && ["evasion", "armor", "minor", "major"].includes(candidate.field);
      return candidate.kind === "defense-per-proficiency" && (candidate.field === "evasion" || candidate.field === "minor" || candidate.field === "major");
    });
  }

  function isItemDerivedDefenseModifierListValid(value: unknown): boolean {
    if (value === undefined) return true;
    if (!Array.isArray(value)) return false;
    return value.every((modifier) => {
      if (!modifier || typeof modifier !== "object") return false;
      const candidate = modifier as { field?: unknown; source?: unknown; multiplier?: unknown; divisor?: unknown; rounding?: unknown };
      if (!["evasion", "armor", "minor", "major"].includes(String(candidate.field)) || !candidate.source || typeof candidate.source !== "object") return false;
      if (candidate.multiplier !== undefined && !Number.isFinite(candidate.multiplier)) return false;
      if (candidate.divisor !== undefined && (!Number.isFinite(candidate.divisor) || Number(candidate.divisor) <= 0)) return false;
      if (candidate.rounding !== undefined && !["ceil", "floor", "round"].includes(String(candidate.rounding))) return false;
      const source = candidate.source as { kind?: unknown; attributeId?: unknown };
      if (source.kind === "attribute") return ["for", "dex", "con", "int", "wil", "cha"].includes(String(source.attributeId));
      return ["spellcast-attribute", "character-level", "character-tier"].includes(String(source.kind)) && source.attributeId === undefined;
    });
  }

  function isSheetModifierConditionValid(value: unknown): boolean {
    if (value === undefined) return true;
    if (!value || typeof value !== "object") return false;
    const condition = value as { kind?: unknown; domainId?: unknown; resourceId?: unknown; minimum?: unknown };
    if (condition.kind === "equipped-armor" || condition.kind === "no-active-weapons") return true;
    if (!Number.isInteger(condition.minimum) || Number(condition.minimum) <= 0) return false;
    if (condition.kind === "active-domain-cards") return typeof condition.domainId === "string" && Boolean(condition.domainId);
    return condition.kind === "resource-minimum" && typeof condition.resourceId === "string" && Boolean(condition.resourceId);
  }

  function isMartialStancesValid(feature: FeatureDefinition): boolean {
    const stances = feature.martialStances;
    const ids = new Set<string>();
    if (feature.sourceType !== "subclass" || feature.tier !== "foundation" || !Array.isArray(stances)) return false;
    if (feature.characterFields?.some(({ id }) => id.startsWith("stance."))) return false;
    const play = feature.martialStancePlay;
    if (play !== undefined) {
      if (!play || typeof play !== "object" || typeof play.focusMarkerId !== "string" || !feature.gameMarkers?.some((marker) =>
        marker.id === play.focusMarkerId && marker.kind === "counter" && marker.max === 6)) return false;
      const owner = definitions.find((entry) => entry.type === "subclass" && entry.id === feature.sourceId);
      if (owner?.type !== "subclass" || !Array.isArray(owner.foundationFeatureIds) || !owner.foundationFeatureIds.includes(feature.id)) return false;
      if (play.stressSwitchFeatureId !== undefined && (!Array.isArray(owner.masteryFeatureIds) || !owner.masteryFeatureIds.includes(play.stressSwitchFeatureId)
        || !definitions.some((entry) => entry.type === "feature" && entry.id === play.stressSwitchFeatureId && entry.sourceId === owner.id && entry.tier === "mastery"))) return false;
    }
    return stances.every((value: unknown) => {
      if (!value || typeof value !== "object") return false;
      const stance = value as Partial<MartialStance>;
      if (typeof stance.id !== "string" || !/^[a-z0-9][a-z0-9.-]*$/.test(stance.id) || ids.has(stance.id)) return false;
      ids.add(stance.id);
      const defense = stance.defenseModifiers;
      if (defense !== undefined && (!play || !defense || typeof defense !== "object" || Array.isArray(defense)
        || !Object.entries(defense).every(([field, amount]) => ["evasion", "minor", "major"].includes(field) && Number.isSafeInteger(amount)))) return false;
      return typeof stance.name === "string" && Boolean(stance.name.trim()) && typeof stance.description === "string" && Boolean(stance.description.trim()) && [1, 2, 3, 4].includes(stance.tier ?? 0);
    }) && stances.filter(({ tier }) => tier === 1).length >= 2;
  }

  function isGrantedWeaponValid(feature: FeatureDefinition): boolean {
    const value: unknown = feature.grantedWeapon;
    if (value === undefined) return true;
    if (!value || typeof value !== "object") return false;
    const profile = value as Partial<GrantedWeaponProfile>;
    const field = feature.characterFields?.find((candidate) => candidate.id === profile.attackTraitFieldId);
    return (feature.sourceType === "class" || feature.sourceType === "subclass")
      && typeof profile.name === "string" && Boolean(profile.name.trim())
      && (profile.category === "primaria" || profile.category === "secundaria")
      && ["corpo-a-corpo", "muito-proximo", "proximo", "longe", "muito-longe"].includes(String(profile.range))
      && ["fisico", "magico", "fisico-ou-magico"].includes(String(profile.damageType))
      && profile.condition?.kind === "no-active-weapons"
      && Array.isArray(profile.damageDicePerProficiency) && profile.damageDicePerProficiency.length > 0
      && profile.damageDicePerProficiency.every((die) => [4, 6, 8, 10, 12, 20].includes(die))
      && field?.kind === "select"
      && field.options.every(({ value }) => ["for", "dex", "con", "int", "wil", "cha"].includes(value));
  }

  function isFeatureActivationValid(value: unknown): boolean {
    if (value === undefined) return true;
    if (!value || typeof value !== "object") return false;
    const candidate = value as { label?: unknown; costs?: unknown; endsOn?: unknown; modifiers?: unknown; reminders?: unknown; tokens?: unknown; target?: unknown };
    if (candidate.target !== undefined && candidate.target !== "self-or-ally") return false;
    if (typeof candidate.label !== "string" || !candidate.label.trim() || !Array.isArray(candidate.costs) || !Array.isArray(candidate.endsOn) || !Array.isArray(candidate.modifiers)) return false;
    if (!candidate.costs.every((cost) => {
      if (!cost || typeof cost !== "object") return false;
      const entry = cost as { kind?: unknown; resourceId?: unknown; sourceDefinitionId?: unknown; markerId?: unknown; amount?: unknown };
      if ((entry.amount !== "per-token") && (!Number.isInteger(entry.amount) || Number(entry.amount) < 1)) return false;
      if (entry.kind === "resource") return typeof entry.resourceId === "string" && Boolean(entry.resourceId);
      return entry.kind === "game-marker" && typeof entry.sourceDefinitionId === "string" && Boolean(entry.sourceDefinitionId) && typeof entry.markerId === "string" && Boolean(entry.markerId);
    })) return false;
    if (!candidate.endsOn.every((condition) => ["scene-end", "severe-damage", "short-rest", "long-rest", "any-rest", "next-successful-attack"].includes(String(condition)))) return false;
    if (!candidate.modifiers.every((modifier) => {
      if (!modifier || typeof modifier !== "object") return false;
      const entry = modifier as { kind?: unknown; fields?: unknown; amount?: unknown };
      if (!Array.isArray(entry.fields) || !entry.fields.length) return false;
      if (entry.kind === "defense") return Number.isFinite(entry.amount) && entry.fields.every((field) => ["evasion", "armor", "minor", "major"].includes(String(field)));
      return entry.kind === "defense-per-tier" && entry.fields.every((field) => field === "minor" || field === "major");
    })) return false;
    if (candidate.reminders !== undefined && (!Array.isArray(candidate.reminders) || candidate.reminders.some((reminder) => typeof reminder !== "string" || !reminder.trim()))) return false;
    return isFeatureActivationTokensValid(candidate.tokens);
  }

  function isFeatureCharacterFieldsValid(value: unknown): boolean {
    if (value === undefined) return true;
    if (!Array.isArray(value) || !value.length) return false;
    const ids = new Set<string>();
    return value.every((field) => {
      if (!field || typeof field !== "object") return false;
      const entry = field as { id?: unknown; kind?: unknown; label?: unknown; required?: unknown; placeholder?: unknown; help?: unknown; suggestions?: unknown; maxLength?: unknown; options?: unknown };
      if (typeof entry.id !== "string" || !entry.id.trim() || ids.has(entry.id) || typeof entry.label !== "string" || !entry.label.trim()) return false;
      ids.add(entry.id);
      if (entry.required !== undefined && typeof entry.required !== "boolean") return false;
      if (entry.help !== undefined && (typeof entry.help !== "string" || !entry.help.trim())) return false;
      if (entry.kind === "text") {
        if (entry.placeholder !== undefined && (typeof entry.placeholder !== "string" || !entry.placeholder.trim())) return false;
        if (entry.maxLength !== undefined && (!Number.isInteger(entry.maxLength) || Number(entry.maxLength) < 1)) return false;
        return entry.suggestions === undefined || Array.isArray(entry.suggestions) && entry.suggestions.length > 0 && entry.suggestions.every((suggestion) => typeof suggestion === "string" && Boolean(suggestion.trim())) && new Set(entry.suggestions).size === entry.suggestions.length;
      }
      if (entry.kind !== "select" || !Array.isArray(entry.options) || !entry.options.length) return false;
      const options = entry.options as Array<{ value?: unknown; label?: unknown }>;
      return options.every((option) => option && typeof option.value === "string" && Boolean(option.value.trim()) && typeof option.label === "string" && Boolean(option.label.trim()))
        && new Set(options.map((option) => option.value)).size === options.length;
    });
  }

  function isFeatureActivationTokensValid(value: unknown): boolean {
    if (value === undefined) return true;
    if (!value || typeof value !== "object") return false;
    const tokens = value as { label?: unknown; initial?: unknown };
    if (typeof tokens.label !== "string" || !tokens.label.trim() || !tokens.initial || typeof tokens.initial !== "object") return false;
    const initial = tokens.initial as { kind?: unknown; value?: unknown; die?: unknown; bonus?: unknown; min?: unknown; maximumResourceId?: unknown };
    if (initial.kind === "fixed") return Number.isInteger(initial.value) && Number(initial.value) >= 0;
    if (initial.kind === "spellcast-trait") return true;
    if (initial.kind === "roll") return ["d4", "d6", "d8", "d10", "d12", "d20"].includes(String(initial.die)) && (initial.bonus === undefined || Number.isInteger(initial.bonus));
    return initial.kind === "manual" && (initial.min === undefined || Number.isInteger(initial.min) && Number(initial.min) >= 0) && (initial.maximumResourceId === undefined || typeof initial.maximumResourceId === "string" && Boolean(initial.maximumResourceId));
  }

  function isGameMarkerEventChangesValid(value: unknown, reset: unknown): boolean {
    if (value === undefined) return true;
    if (!Array.isArray(value) || !value.length) return false;
    return value.every((change) => {
      if (!change || typeof change !== "object") return false;
      const entry = change as { event?: unknown; operation?: unknown; amount?: unknown; minimum?: unknown; maximum?: unknown };
      if (!["session", "short-rest", "long-rest", "any-rest"].includes(String(entry.event)) || entry.event === reset) return false;
      if (!["increment", "decrement"].includes(String(entry.operation)) || !Number.isInteger(entry.amount) || Number(entry.amount) < 1) return false;
      if (entry.minimum !== undefined && (!Number.isInteger(entry.minimum) || Number(entry.minimum) < 0)) return false;
      if (entry.maximum !== undefined && (!Number.isInteger(entry.maximum) || Number(entry.maximum) < 0)) return false;
      return entry.minimum === undefined || entry.maximum === undefined || Number(entry.minimum) <= Number(entry.maximum);
    });
  }

  function isDefinitionChoicesValid(value: unknown): boolean {
    if (value === undefined) return true;
    if (!Array.isArray(value) || !value.length) return false;
    const ids = new Set<string>();
    return value.every((choice) => {
      if (!choice || typeof choice !== "object") return false;
      const entry = choice as { id?: unknown; kind?: unknown; label?: unknown; definitionType?: unknown; sourceChoiceId?: unknown; application?: unknown };
      if (typeof entry.id !== "string" || !entry.id || ids.has(entry.id) || typeof entry.label !== "string" || !entry.label) return false;
      ids.add(entry.id);
      if (entry.kind === "definition") return entry.definitionType === "ancestry";
      return entry.kind === "feature-from-definition" && typeof entry.sourceChoiceId === "string" && ids.has(entry.sourceChoiceId) && entry.application === "reference";
    });
  }

  function isDefinitionRestActionsValid(value: unknown, choices: unknown): boolean {
    if (value === undefined) return true;
    if (!Array.isArray(value) || !value.length || !Array.isArray(choices)) return false;
    const choiceIds = new Set(choices.flatMap((choice) => choice && typeof choice === "object" && typeof (choice as { id?: unknown }).id === "string" ? [(choice as { id: string }).id] : []));
    const actionIds = new Set<string>();
    return value.every((action) => {
      if (!action || typeof action !== "object") return false;
      const entry = action as { id?: unknown; label?: unknown; description?: unknown; timing?: unknown; choiceIds?: unknown };
      if (typeof entry.id !== "string" || !entry.id || actionIds.has(entry.id)) return false;
      actionIds.add(entry.id);
      return typeof entry.label === "string" && Boolean(entry.label.trim())
        && typeof entry.description === "string" && Boolean(entry.description.trim())
        && entry.timing === "any-rest"
        && Array.isArray(entry.choiceIds) && entry.choiceIds.length > 0
        && entry.choiceIds.every((choiceId) => typeof choiceId === "string" && choiceIds.has(choiceId));
    });
  }
}
