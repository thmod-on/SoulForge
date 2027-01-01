import type { Catalog } from "../../domain/catalog";
import { getSpellcastAttributeId } from "../../content/spellcastAttributes";
import { getCharacterCommunity, getCharacterCommunityFeature } from "../communities/communityRules";
import type { CardDefinition, Character, CharacterGameMarkerState, ClassDefinition, FeatureDefinition, GameMarkerDefinition, GameMarkerQuantity, GameMarkerReset, TransformationDefinition } from "../../domain/types";
import { isCardUnavailable } from "../player/cardAvailability";
import { getArmorResource } from "../inventory/combatModifiers";
import { setArmorMarks } from "../inventory/armorTracking";

export type ActiveGameMarker = { key: string; sourceDefinitionId: string; sourceLabel: string; definition: GameMarkerDefinition; state: CharacterGameMarkerState };
type MarkerSource = { definition: CardDefinition | ClassDefinition | FeatureDefinition | TransformationDefinition; label: string };

/** Sincroniza presenca e estado inicial. Fontes inativas permanecem persistidas, mas nao sao exibidas. */
export function synchronizeGameMarkers(character: Character, catalog: Catalog): Character {
  const previous = character.gameMarkers ?? [];
  const states = new Map(previous.map((state) => [state.key, state]));
  let changed = !character.gameMarkers;
  for (const source of getActiveMarkerSources(character, catalog)) for (const definition of source.definition.gameMarkers ?? []) {
    const key = getGameMarkerKey(source.definition.id, definition.id);
    const next = synchronizeMarkerState(states.get(key), key, source.definition.id, definition, character, catalog);
    if (JSON.stringify(states.get(key)) !== JSON.stringify(next)) { states.set(key, next); changed = true; }
  }
  return changed ? { ...character, gameMarkers: [...states.values()] } : character;
}

export function getActiveGameMarkers(character: Character, catalog: Catalog): ActiveGameMarker[] {
  const stateByKey = new Map((character.gameMarkers ?? []).map((state) => [state.key, state]));
  return getActiveMarkerSources(character, catalog).flatMap((source) => (source.definition.gameMarkers ?? []).flatMap((definition) => {
    const key = getGameMarkerKey(source.definition.id, definition.id); const state = stateByKey.get(key);
    return state ? [{ key, sourceDefinitionId: source.definition.id, sourceLabel: source.label, definition, state }] : [];
  }));
}

/**
 * Aplica resets e alterações incrementais declaradas para um evento. Definitions
 * antigas, que possuem apenas `reset`, mantêm exatamente o comportamento atual.
 */
export function applyGameMarkerEvent(character: Character, catalog: Catalog, reset: GameMarkerReset): Character {
  const markerByKey = new Map(getActiveGameMarkers(character, catalog).map((marker) => [marker.key, marker]));
  let changed = false;
  const recoveredResources = new Map<string, number>();
  const gameMarkers = (character.gameMarkers ?? []).map((state) => {
    const active = markerByKey.get(state.key);
    if (!active) return state;
    if (active.definition.reset === reset) {
      changed = true;
      if (state.kind === "counter" && active.definition.kind === "counter") {
        const value = getCounterResetValue(active.definition, character, catalog, active.sourceDefinitionId);
        return { ...state, value: state.max === undefined ? value : Math.min(value, state.max) };
      }
      if (state.kind === "dice") return { ...state, results: state.results.map((die) => ({ ...die, value: 0, used: false })) };
      if (state.kind === "stored-dice" && active.definition.kind === "stored-dice") {
        const recovery = active.definition.resetRecovery;
        if (recovery && state.available) recoveredResources.set(recovery.resourceId, (recoveredResources.get(recovery.resourceId) ?? 0) + state.available * recovery.amountPerDie);
        return { ...state, available: 0 };
      }
      return state;
    }
    if (state.kind === "counter" && active.definition.kind === "counter") {
      const changes = active.definition.eventChanges?.filter((entry) => entry.event === reset) ?? [];
      if (!changes.length) return state;
      changed = true;
      const value = changes.reduce((current, entry) => {
        const delta = entry.operation === "increment" ? entry.amount : -entry.amount;
        const minimum = entry.minimum ?? 0;
        const maximum = entry.maximum ?? state.max ?? Number.POSITIVE_INFINITY;
        return Math.min(maximum, Math.max(minimum, current + delta));
      }, state.value);
      return { ...state, value };
    }
    return state;
  });
  if (!changed) return character;
  // Recursos da ficha registram espaços marcados. Recuperar Esperança limpa
  // essas marcas, sem ultrapassar o mínimo zero.
  const resources = recoveredResources.size
    ? character.resources.map((resource) => ({ ...resource, value: Math.max(0, resource.value - (recoveredResources.get(resource.id) ?? 0)) }))
    : character.resources;
  const updated = { ...character, gameMarkers, resources };
  const armor = getArmorResource(updated);
  return armor && recoveredResources.has(armor.id) ? setArmorMarks(updated, armor.value) : updated;
}

/** Compatibilidade nominal para consumidores existentes do contrato de reset. */
export function resetGameMarkers(character: Character, catalog: Catalog, reset: GameMarkerReset): Character {
  return applyGameMarkerEvent(character, catalog, reset);
}

export function getGameMarkerKey(sourceDefinitionId: string, markerId: string): string { return `${sourceDefinitionId}:${markerId}`; }

function getActiveMarkerSources(character: Character, catalog: Catalog): MarkerSource[] {
  const sources: MarkerSource[] = [];
  // O ID e a referencia preferencial. O nome atua como compatibilidade para fichas
  // locais criadas com uma versao anterior de um pack, antes de seus IDs serem
  // padronizados. Isso nao infere regras por texto: apenas religa uma ficha ao
  // mesmo conteudo declarado pelo autor do pack.
  const classDefinition = findCharacterClass(character, catalog);
  if (classDefinition) {
    sources.push({ definition: classDefinition, label: classDefinition.name });
    for (const featureId of [...classDefinition.featureIds, classDefinition.hopeFeatureId]) {
      const feature = catalog.features.find((entry) => entry.id === featureId); if (feature) sources.push({ definition: feature, label: feature.name });
    }
  }
  const subclass = findCharacterSubclass(character, catalog, classDefinition);
  if (subclass) {
    const acquired = new Set(character.progression?.acquiredSubclassTiers ?? ["foundation"]);
    const featureIds = [...subclass.foundationFeatureIds, ...(acquired.has("specialized") ? subclass.specializationFeatureIds : []), ...(acquired.has("mastery") ? subclass.masteryFeatureIds : [])];
    for (const featureId of featureIds) { const feature = catalog.features.find((entry) => entry.id === featureId); if (feature) sources.push({ definition: feature, label: feature.name }); }
  }
  const multiclassFocus = catalog.features.find((feature) => feature.id === character.progression?.multiclass?.foundationFeatureId && feature.martialStancePlay);
  if (multiclassFocus && !sources.some(({ definition }) => definition.id === multiclassFocus.id)) {
    sources.push({ definition: multiclassFocus, label: multiclassFocus.name });
  }
  const community = getCharacterCommunity(character, catalog);
  const communityFeature = getCharacterCommunityFeature(character, catalog);
  if (community && communityFeature) sources.push({ definition: communityFeature, label: `${community.name} — ${communityFeature.name}` });
  const transformation = catalog.transformations.find((entry) => entry.id === character.identity.transformationId);
  if (transformation) sources.push({ definition: transformation, label: transformation.name });
  for (const cardId of character.deck.activeCardIds) { const card = catalog.cards.find((entry) => entry.id === cardId); if (card && !isCardUnavailable(character, cardId)) sources.push({ definition: card, label: card.name }); }
  return sources;
}

function normalizeContentName(value: string | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function findCharacterClass(character: Character, catalog: Catalog): ClassDefinition | undefined {
  return catalog.classes.find((entry) => entry.id === character.identity.primaryClassId)
    ?? catalog.classes.find((entry) => normalizeContentName(entry.name) === normalizeContentName(character.identity.className));
}

function findCharacterSubclass(character: Character, catalog: Catalog, classDefinition?: ClassDefinition) {
  return catalog.subclasses.find((entry) => entry.id === character.identity.primarySubclassId)
    ?? catalog.subclasses.find((entry) => (
      normalizeContentName(entry.name) === normalizeContentName(character.identity.subclassName)
      && (!classDefinition || entry.classId === classDefinition.id)
    ));
}

function synchronizeMarkerState(existing: CharacterGameMarkerState | undefined, key: string, sourceDefinitionId: string, definition: GameMarkerDefinition, character: Character, catalog: Catalog): CharacterGameMarkerState {
  if (definition.kind === "counter") {
    const max = getCounterMaximum(definition, character, catalog, sourceDefinitionId);
    if (existing?.kind === "counter") return { ...existing, key, sourceDefinitionId, markerId: definition.id, max, value: max === undefined ? existing.value : Math.min(existing.value, max) };
    const value = getCounterResetValue(definition, character, catalog, sourceDefinitionId);
    return { key, sourceDefinitionId, markerId: definition.id, kind: "counter", value: max === undefined ? value : Math.min(value, max), ...(max === undefined ? {} : { max }) };
  }
  if (definition.kind === "stored-dice") {
    const max = getMarkerQuantity(definition.quantity, character, catalog, sourceDefinitionId);
    if (existing?.kind === "stored-dice" && existing.die === definition.die) return { ...existing, key, sourceDefinitionId, markerId: definition.id, max, available: Math.min(existing.available, max) };
    return { key, sourceDefinitionId, markerId: definition.id, kind: "stored-dice", die: definition.die, available: 0, max };
  }
  const quantity = getDiceQuantity(definition, character, catalog, sourceDefinitionId);
  if (existing?.kind === "dice" && existing.die === definition.die) {
    const results = existing.results.slice(0, quantity); while (results.length < quantity) results.push(createDieResult(key, results.length));
    return { ...existing, key, sourceDefinitionId, markerId: definition.id, results };
  }
  return { key, sourceDefinitionId, markerId: definition.id, kind: "dice", die: definition.die, results: Array.from({ length: quantity }, (_, index) => createDieResult(key, index)) };
}

function getDiceQuantity(definition: Extract<GameMarkerDefinition, { kind: "dice" }>, character: Character, catalog: Catalog, sourceDefinitionId: string): number {
  return getMarkerQuantity(definition.quantity, character, catalog, sourceDefinitionId);
}

function getCounterMaximum(definition: Extract<GameMarkerDefinition, { kind: "counter" }>, character: Character, catalog: Catalog, sourceDefinitionId: string): number | undefined {
  return definition.quantity ? getMarkerQuantity(definition.quantity, character, catalog, sourceDefinitionId) : definition.max;
}

function getCounterResetValue(definition: Extract<GameMarkerDefinition, { kind: "counter" }>, character: Character, catalog: Catalog, sourceDefinitionId: string): number {
  return definition.quantity ? getMarkerQuantity(definition.quantity, character, catalog, sourceDefinitionId) : definition.initialValue ?? 0;
}

function getMarkerQuantity(quantity: GameMarkerQuantity, character: Character, catalog: Catalog, sourceDefinitionId: string): number {
  if (quantity.kind === "fixed") return Math.max(0, quantity.value);
  if (quantity.kind === "attribute") return Math.max(0, character.attributes.find((attribute) => attribute.id === quantity.attributeId)?.value ?? 0);
  if (quantity.kind === "proficiency") return Math.max(0, character.proficiency);
  if (quantity.kind === "character-level") return Math.max(0, character.identity.level);
  const feature = catalog.features.find((entry) => entry.id === sourceDefinitionId);
  const subclass = feature?.sourceType === "subclass"
    ? catalog.subclasses.find((entry) => entry.id === feature.sourceId)
    : findCharacterSubclass(character, catalog, findCharacterClass(character, catalog));
  const attributeId = getSpellcastAttributeId(subclass?.id ?? character.identity.primarySubclassId, subclass);
  return Math.max(0, character.attributes.find((attribute) => attribute.id === attributeId)?.value ?? 0);
}

function createDieResult(key: string, index: number) { return { id: `${key}:die:${index}`, value: 0, used: false }; }
