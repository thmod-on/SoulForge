import type { Character, FeatureDefinition } from "../../domain/types";
import { getCharacterFieldDisplayValue, getDefinitionSelectionValues } from "./featureFields";

export function renderCharacterFieldCard(character: Character, feature: FeatureDefinition, escapeHtml: (value: string) => string, editLabel?: string): string {
  const values = getDefinitionSelectionValues(character.definitionSelections, feature.id);
  const hasValues = (feature.characterFields ?? []).some((field) => Boolean(values[field.id]));
  const displayValues = (feature.characterFields ?? []).map((field) => `<div><dt>${escapeHtml(field.label)}</dt><dd class="${values[field.id] ? "" : "is-empty"}">${escapeHtml(getCharacterFieldDisplayValue(field, values[field.id]))}</dd></div>`).join("");
  const fields = (feature.characterFields ?? []).map((field) => {
    const shared = `data-character-field-edit data-character-field-id="${escapeHtml(field.id)}" data-character-field-saved-value="${escapeHtml(values[field.id] ?? "")}"`;
    const value = values[field.id] ?? "";
    const control = field.kind === "select"
      ? `<select ${shared}><option value="">Selecione</option>${field.options.map((option) => `<option value="${escapeHtml(option.value)}" ${option.value === value ? "selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}</select>`
      : `<input ${shared} value="${escapeHtml(value)}" ${field.maxLength ? `maxlength="${field.maxLength}"` : ""} ${field.placeholder ? `placeholder="${escapeHtml(field.placeholder)}"` : ""} ${field.suggestions?.length ? `list="traits-field-${escapeHtml(feature.id)}-${escapeHtml(field.id)}"` : ""}/>${field.suggestions?.length ? `<datalist id="traits-field-${escapeHtml(feature.id)}-${escapeHtml(field.id)}">${field.suggestions.map((suggestion) => `<option value="${escapeHtml(suggestion)}"></option>`).join("")}</datalist>` : ""}`;
    return `<label class="form-field"><span>${escapeHtml(field.label)}</span>${control}${field.help ? `<small>${escapeHtml(field.help)}</small>` : ""}</label>`;
  }).join("");
  return `<article class="class-choice-card" data-character-field-source="${escapeHtml(feature.id)}"><header><h3>${escapeHtml(feature.name)}</h3><p>${escapeHtml(feature.summary)}</p></header><dl class="class-choice-values" data-character-field-view>${displayValues}</dl><button type="button" class="sf-action sf-action--secondary" data-character-field-action="edit">${escapeHtml(editLabel ?? (hasValues ? "Editar escolhas" : "Definir escolhas"))}</button><div class="class-choice-editor" data-character-field-editor hidden><div class="form-grid">${fields}</div><p class="form-error" role="alert" tabindex="-1" data-character-field-error hidden></p><div class="class-choice-actions"><button type="button" class="sf-action sf-action--secondary" data-character-field-action="cancel">Cancelar</button><button type="button" class="sf-action sf-action--primary" data-character-field-action="save">Salvar</button></div></div></article>`;
}
