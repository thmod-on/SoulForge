import { readLocalImage } from "../../app/media";

type EditorOptions = {
  kind: "ancestry" | "card" | "class" | "community" | "condition" | "domain" | "item" | "transformation";
  className: string;
  title: string;
  description: string;
  titleId?: string;
  headingStyle?: "wrapped" | "label";
  form?: boolean;
  closeLabel?: string;
  saveAction?: "save-pack-card-marker";
  saveText?: string;
  saveLabel?: string;
};

// As opções vêm dos renderizadores do Compendium. Valores fornecidos pelo usuário
// já chegam escapados, inclusive na descrição e no conteúdo dos campos.
export function renderCompendiumEditor(options: EditorOptions, body: string): string {
  const { kind, className, title, description, titleId, headingStyle, form, closeLabel, saveAction = `save-compendium-${kind}`, saveText = "Salvar", saveLabel } = options;
  const element = form ? "form" : "section";
  const titleReference = titleId ? ` aria-labelledby="${titleId}"` : "";
  const close = form && kind !== "ancestry" ? `data-action="cancel-compendium-${kind}"` : "data-modal-close";
  const errorAttribute = `data-${kind === "card" || kind === "class" || kind === "item" ? "compendium-" : ""}${kind}-error`;
  const closeAttributes = closeLabel ? ` aria-label="${closeLabel}"` : "";
  const cancelLabels = saveLabel ? ' aria-label="Cancelar" title="Cancelar"' : "";
  const saveLabels = saveLabel ? ` aria-label="${saveLabel}" title="${saveLabel}"` : "";
  const titleMarkup = `<h2${titleId ? ` id="${titleId}"` : ""}>${title}</h2><p>${description}</p>`;
  const heading = headingStyle === "wrapped" ? `<div class="modal-title"><span>Compendium</span>${titleMarkup}</div>`
    : headingStyle === "label" ? `<span class="resource-modal-label">Compendium</span>${titleMarkup}` : titleMarkup;

  return `<div class="modal-backdrop" data-modal-backdrop><${element} class="${className} compendium-form-modal" ${form ? 'onsubmit="return false;"' : 'role="dialog" aria-modal="true"'}${titleReference}><button class="modal-close"${form ? ' type="button"' : ""} ${close}${closeAttributes}>${form ? "×" : "x"}</button><header class="compendium-form-header">${heading}</header><div class="compendium-form-body">${body}</div><footer class="compendium-form-footer"><p class="form-error" ${errorAttribute} hidden></p><div class="modal-actions"><button class="sf-action sf-action--secondary secondary-action" type="button" ${close}${cancelLabels}>Cancelar</button><button class="sf-action sf-action--primary primary-action" type="button" data-action="${saveAction}"${saveLabels}>${saveText}</button></div></footer></${element}></div>`;
}

export function renderEditorTextField(label: string, attribute: string, value: string, options = ""): string {
  return `<label class="form-field"><span>${label}</span><input ${attribute} value="${value}"${options ? ` ${options}` : ""} /></label>`;
}

export function renderEditorTextarea(label: string, attribute: string, value: string, options = ""): string {
  return `<label class="form-field"><span>${label}</span><textarea ${attribute}${options ? ` ${options}` : ""}>${value}</textarea></label>`;
}

export function readEditorValue(selector: string): string {
  return document.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(selector)?.value.trim() ?? "";
}

export function renderEditorOptions(labels: Readonly<Record<string, string>>, selected: string): string {
  return Object.entries(labels).map(([value, label]) => `<option value="${value}" ${value === selected ? "selected" : ""}>${label}</option>`).join("");
}

export function showEditorError(element: HTMLElement | null, message: string): void {
  if (!element) return;
  element.hidden = false;
  element.textContent = message;
}

export function readEditorImage(selector: string): Promise<string | undefined> {
  return readLocalImage(document.querySelector<HTMLInputElement>(selector)?.files?.[0]);
}

export function hasDuplicateEditorName(entries: readonly { id: string; name: string }[], name: string, currentId?: string): boolean {
  const normalized = name.toLocaleLowerCase("pt-BR");
  return entries.some((entry) => entry.id !== currentId && entry.name.toLocaleLowerCase("pt-BR") === normalized);
}
