import type { Catalog } from "../../domain/catalog";
import type { Character, ResourceTrack } from "../../domain/types";
import { getActiveSheetModifiers } from "../player/sheetModifiers";
import { getArmorResource } from "../inventory/combatModifiers";
import { setArmorMarks } from "../inventory/armorTracking";

export type RestKind = "short" | "long";
export type RestMoveId = "tend-wounds" | "clear-stress" | "repair-armor" | "prepare" | "group-prepare" | "work-project";
export type StandardRestMoveChoice = { id: RestMoveId; roll?: number };
export type DefinitionRestMoveChoice = {
  id: "definition-action";
  sourceDefinitionId: string;
  actionId: string;
  values: Record<string, string>;
};
export type RestMoveChoice = StandardRestMoveChoice | DefinitionRestMoveChoice;

export const restMoveLabels: Record<RestMoveId, string> = { "tend-wounds": "Tratar ferimentos", "clear-stress": "Limpar estresse", "repair-armor": "Reparar armadura", prepare: "Preparar", "group-prepare": "Preparação em grupo", "work-project": "Trabalhar em projeto" };

export function getRestMoveLimit(character: Character, catalog: Catalog): number {
  return getActiveSheetModifiers(character, catalog).reduce((limit, modifier) => modifier.kind === "rest-move-bonus" ? limit + modifier.amount : limit, 2);
}

export function getRestMoves(kind: RestKind): RestMoveId[] { return kind === "short" ? ["tend-wounds", "clear-stress", "repair-armor", "prepare", "group-prepare"] : ["tend-wounds", "clear-stress", "repair-armor", "prepare", "group-prepare", "work-project"]; }
export function restMoveDescription(kind: RestKind, move: RestMoveId): string { if (move === "prepare") return "Recupere 1 Esperança."; if (move === "group-prepare") return "Preparação em grupo: recupere 2 Esperanças."; if (move === "work-project") return "Ação narrativa. Projetos terão acompanhamento em uma etapa futura."; const name = move === "tend-wounds" ? "PV" : move === "clear-stress" ? "Estresse" : "Armadura"; return kind === "short" ? `Limpe 1d4 + Tier de ${name}.` : `Limpe todo ${name}.`; }
export function requiresRestRoll(kind: RestKind, move: RestMoveId): boolean { return kind === "short" && ["tend-wounds", "clear-stress", "repair-armor"].includes(move); }

export function applyRestMoves(character: Character, kind: RestKind, moves: RestMoveChoice[]): Character {
  const tier = getCharacterTier(character.identity.level); let resources = character.resources;
  for (const move of moves) {
    if (move.id === "definition-action" || move.id === "work-project") continue;
    const resource = move.id === "repair-armor"
      ? getArmorResource({ resources }) ?? resources.find(({ label }) => label.toLocaleLowerCase("pt-BR") === "armadura")
      : getRestResource(resources, move.id);
    if (!resource) continue;
    const amount = move.id === "prepare" ? 1 : move.id === "group-prepare" ? 2 : kind === "long" ? resource.value : Math.max(0, Math.min(4, move.roll ?? 0)) + tier;
    const value = Math.max(0, resource.value - amount);
    if (move.id === "repair-armor" && resource === getArmorResource({ resources })) {
      character = setArmorMarks({ ...character, resources }, value);
      resources = character.resources;
    } else {
      resources = resources.map((entry) => entry.id === resource.id ? { ...entry, value } : entry);
    }
  }
  return resources === character.resources ? character : { ...character, resources };
}

export function getCharacterTier(level: number): number { return level >= 8 ? 4 : level >= 5 ? 3 : level >= 2 ? 2 : 1; }
function getRestResource(resources: ResourceTrack[], move: Exclude<RestMoveId, "repair-armor" | "work-project">): ResourceTrack | undefined {
  const tone = move === "tend-wounds" ? "hp" : move === "clear-stress" ? "stress" : "hope";
  return resources.find((resource) => resource.tone === tone);
}
