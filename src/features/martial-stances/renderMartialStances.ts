import type { Catalog } from "../../domain/catalog";
import { hasMarkedLastStanceHitPoint } from "../../domain/martialStance";
import type { Character, CharacterMulticlass, FeatureDefinition, MartialStance } from "../../domain/types";
import { getKnownStanceIds, getKnownStances, getProgressionStanceSlots, getStanceFeature, getStanceValues, type StanceSlot } from "./martialStances";
import { getStancePaymentOptions, getStancePlay } from "./stancePlay";

type EscapeHtml = (value: string) => string;

export function renderStanceCatalog(stances: MartialStance[], escapeHtml: EscapeHtml): string {
  return stances.map(({ name, tier, description }) => `<details class="class-choice-card"><summary>${escapeHtml(name)} · Tier ${tier}</summary><p>${escapeHtml(description)}</p></details>`).join("");
}

function renderStanceOptions(feature: FeatureDefinition, slots: StanceSlot[], values: Record<string, string>, known: Record<string, string>, escapeHtml: EscapeHtml): string {
  const knownIds = getKnownStanceIds(known);
  const available = (slot: StanceSlot) => (feature.martialStances ?? []).filter(({ id, tier }) => tier <= slot.tier && !knownIds.has(id));
  const fieldMarkup = slots.map((slot) => `<label class="form-field"><span>${slot.label} · até Tier ${slot.tier}</span><select data-progression-stance="${slot.id}"><option value="">Selecione</option>${available(slot).map(({ id, name, tier }) => `<option value="${escapeHtml(id)}" ${values[slot.id] === id ? "selected" : ""}>${escapeHtml(name)} · Tier ${tier}</option>`).join("")}</select></label>`).join("");
  const options = [...new Map(slots.flatMap(available).map((entry) => [entry.id, entry])).values()];
  return `<div class="form-grid">${fieldMarkup}</div><details><summary>Consultar posturas disponíveis</summary>${renderStanceCatalog(options, escapeHtml)}</details>`;
}

export function renderProgressionStances(character: Character, catalog: Catalog, multiclass: CharacterMulticlass | undefined, draft: Record<string, string>, escapeHtml: EscapeHtml): string {
  const model = getProgressionStanceSlots(character, catalog, multiclass);
  if (!model) return "";
  return `<section class="class-choice-card"><h3>Escolher ${model.initial ? "posturas iniciais" : "nova postura"}</h3>${renderStanceOptions(model.feature, model.slots, draft, getStanceValues(character, model.feature), escapeHtml)}</section>`;
}

export function renderKnownStances(character: Character, catalog: Catalog, escapeHtml: EscapeHtml): string {
  const feature = getStanceFeature(character, catalog);
  if (!feature) return "";
  const play = getStancePlay(character, catalog);
  const current = play?.active?.active ? play.active.stance : undefined;
  const { focus, stress } = getStancePaymentOptions(character, play);
  const blocked = !play ? "Atualize o Pack para assumir posturas."
    : hasMarkedLastStanceHitPoint(character) ? "O último PV está marcado."
    : !focus && !stress ? (play.canPayStress ? "A troca requer 1 Foco ou um espaço livre de Estresse." : "É necessário ter pelo menos 1 Foco.") : "";
  const verb = current ? "Trocar" : "Assumir";
  const chooseCost = Boolean(focus && stress);
  const cost = focus ? "focus" : "stress";
  const costLabel = focus ? "1 Foco" : "marque 1 Estresse";
  const actionLabel = chooseCost ? `${verb} postura` : `${verb} · ${costLabel}`;
  const cards = getKnownStances(character, feature).map(({ id, name, description }) => {
    const active = current?.id === id;
    const label = escapeHtml(name);
    const action = active ? "" : blocked ? `<p>${blocked}</p>` : `
      ${chooseCost ? `<label class="form-field">Custo da troca<select data-stance-cost aria-label="Custo da troca para ${label}"><option value="">Escolha o custo</option><option value="focus">Gastar 1 Foco</option><option value="stress">Marcar 1 Estresse</option></select></label>` : ""}
      <button type="button" class="sf-action sf-action--primary" data-stance-play="assume" ${chooseCost ? "" : `data-stance-cost="${cost}"`}
        aria-label="${actionLabel} · ${label}">${actionLabel}</button>
      <p data-stance-feedback role="status" hidden></p>`;
    return `<li><article class="martial-stance-card${active ? " is-active" : ""}" data-stance-id="${escapeHtml(id)}">
      <header class="martial-stance-card-header"><h3 tabindex="-1"${active ? ` aria-label="${label}, ativa"` : ""}>${label}</h3>${active ? '<span class="martial-stance-card-status" aria-hidden="true">Ativa</span>' : ""}</header>
      <p class="martial-stance-rule">${escapeHtml(description)}</p>
      ${action ? `<footer class="martial-stance-card-actions">${action}</footer>` : ""}
    </article></li>`;
  }).join("");
  return `<section class="band traits-class-choice-section" data-known-stances><div class="section-heading"><div><h2 tabindex="-1">Posturas marciais</h2>${current ? `<p>Uma troca encerra a postura atual (${escapeHtml(current.name)}).</p>` : ""}</div></div>${cards ? `<ul class="martial-stance-grid" role="list">${cards}</ul>` : "<p>Nenhuma postura registrada.</p>"}</section>`;
}
