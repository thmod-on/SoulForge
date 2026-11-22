import type { Catalog } from "../../domain/catalog";
import type { Character, CharacterMulticlass, FeatureDefinition, MartialStance } from "../../domain/types";
import { getKnownStanceIds, getProgressionStanceSlots, getStanceAcquisitionLevel, getStanceFeature, getStanceHistorySlots, getStanceValues, hasPendingStanceHistory, stanceAcquisitionField, storeStanceChoices, validateStanceSlots, type StanceSlot } from "./martialStances";

type EscapeHtml = (value: string) => string;

export function renderStanceCatalog(stances: MartialStance[], escapeHtml: EscapeHtml): string {
  return stances.map(({ name, tier, description }) => `<details class="class-choice-card"><summary>${escapeHtml(name)} · Tier ${tier}</summary><p>${escapeHtml(description)}</p></details>`).join("");
}

function renderStanceOptions(feature: FeatureDefinition, slots: StanceSlot[], values: Record<string, string>, known: Record<string, string>, attribute: string, escapeHtml: EscapeHtml): string {
  const knownIds = getKnownStanceIds(known);
  const available = (slot: StanceSlot) => (feature.martialStances ?? []).filter(({ id, tier }) => tier <= slot.tier && !knownIds.has(id));
  const fieldMarkup = slots.map((slot) => `<label class="form-field"><span>${slot.label} · até Tier ${slot.tier}</span><select ${attribute}="${slot.id}"><option value="">Selecione</option>${available(slot).map(({ id, name, tier }) => `<option value="${escapeHtml(id)}" ${values[slot.id] === id ? "selected" : ""}>${escapeHtml(name)} · Tier ${tier}</option>`).join("")}</select></label>`).join("");
  const options = [...new Map(slots.flatMap(available).map((entry) => [entry.id, entry])).values()];
  return `<div class="form-grid">${fieldMarkup}</div><details><summary>Consultar posturas disponíveis</summary>${renderStanceCatalog(options, escapeHtml)}</details>`;
}

export function renderProgressionStances(character: Character, catalog: Catalog, multiclass: CharacterMulticlass | undefined, draft: Record<string, string>, escapeHtml: EscapeHtml): string {
  const model = getProgressionStanceSlots(character, catalog, multiclass);
  if (!model) return "";
  if (!model.initial && hasPendingStanceHistory(character, model.feature)) return '<section class="class-choice-card"><h3>Posturas pendentes</h3><p>Complete as escolhas anteriores em Aptidões para liberar a postura deste nível.</p><button type="button" class="sf-action sf-action--secondary" data-page="skills">Ir para Aptidões</button></section>';
  return `<section class="class-choice-card"><h3>Escolher ${model.initial ? "posturas iniciais" : "nova postura"}</h3>${renderStanceOptions(model.feature, model.slots, draft, getStanceValues(character, model.feature), "data-progression-stance", escapeHtml)}</section>`;
}

export function renderKnownStances(character: Character, catalog: Catalog, escapeHtml: EscapeHtml): string {
  const feature = getStanceFeature(character, catalog);
  if (!feature) return "";
  const values = getStanceValues(character, feature);
  const knownIds = getKnownStanceIds(values);
  const known = feature.martialStances?.filter(({ id }) => knownIds.has(id)) ?? [];
  const acquiredAt = getStanceAcquisitionLevel(character, feature);
  const slots = acquiredAt === undefined ? [] : getStanceHistorySlots(acquiredAt, character.identity.level).filter(({ id }) => !values[id]);
  const complete = acquiredAt === undefined
    ? `<label class="form-field"><span>Em que nível você adquiriu Lutador de Posturas?</span><input data-stance-acquired-level type="number" min="5" max="${character.identity.level}" step="1"></label>`
    : slots.length ? renderStanceOptions(feature, slots, {}, values, "data-retroactive-stance", escapeHtml) : "";
  return `<section class="band traits-class-choice-section" data-known-stances><div class="section-heading"><div><h2>Posturas marciais</h2><p>Posturas conhecidas. Controle a postura ativa e o Foco durante o jogo.</p></div></div>${known.length ? renderStanceCatalog(known, escapeHtml) : "<p>Nenhuma postura registrada.</p>"}${complete ? `<details><summary>Completar escolhas</summary>${complete}<p role="alert" class="form-error" data-stance-error hidden></p><button type="button" class="sf-action sf-action--primary" data-action="save-stance-choices">Salvar escolhas</button></details>` : ""}</section>`;
}

export function handleStanceChoices(target: HTMLElement, character: Character | undefined, catalog: Catalog, save: (character: Character) => Promise<void>): boolean {
  if (!target.closest('[data-action="save-stance-choices"]')) return false;
  const section = target.closest<HTMLElement>("[data-known-stances]");
  const feature = character && getStanceFeature(character, catalog);
  if (!character || !feature || !section) return true;
  const acquisition = getStanceAcquisitionLevel(character, feature);
  const report = (message: string) => {
    const error = section.querySelector<HTMLElement>("[data-stance-error]");
    if (error) { error.hidden = false; error.textContent = message; }
  };
  let values: Record<string, string>;
  if (acquisition === undefined) {
    const level = section.querySelector<HTMLInputElement>("[data-stance-acquired-level]")?.valueAsNumber ?? 0;
    if (!Number.isInteger(level) || level < 5 || level > character.identity.level) { report("Informe um nível de aquisição válido, a partir do nível 5."); return true; }
    values = { [stanceAcquisitionField]: String(level) };
  } else {
    const current = getStanceValues(character, feature);
    const slots = getStanceHistorySlots(acquisition, character.identity.level).filter(({ id }) => !current[id]);
    values = Object.fromEntries([...section.querySelectorAll<HTMLSelectElement>("[data-retroactive-stance]")].map((select) => [select.dataset.retroactiveStance!, select.value]));
    const error = validateStanceSlots(feature, slots, values, current);
    if (error) { report(error); return true; }
    values = Object.fromEntries(slots.map(({ id }) => [id, values[id]]));
  }
  const button = section.querySelector<HTMLButtonElement>('[data-action="save-stance-choices"]');
  if (button?.disabled) return true;
  if (button) button.disabled = true;
  void save(storeStanceChoices(character, feature, values)).catch(() => report("Não foi possível salvar as posturas. Suas escolhas continuam no formulário.")).finally(() => { if (button) button.disabled = false; });
  return true;
}
