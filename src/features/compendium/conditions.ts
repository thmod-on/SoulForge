import { hasDuplicateEditorName, readEditorValue, renderCompendiumEditor, renderEditorOptions, renderEditorTextField, renderEditorTextarea, showEditorError } from "./compendiumEditor";
import type { Catalog } from "../../domain/catalog";
import type { ConditionDefinition } from "../../domain/types";
import { getConditionArtwork } from "../../content/conditionArtwork";
import type { CompendiumChapter } from "./renderCompendiumIndex";

export type ConditionFeatureState = {
  compendiumConditionSearch: string;
  conditionModalOpen: boolean;
  editingCompendiumConditionId?: string;
  deletingCompendiumConditionId?: string;
  compendiumConditionPreviewId?: string;
};

export type ConditionFeatureDependencies = {
  state: ConditionFeatureState;
  catalog: Catalog;
  escapeHtml: (value: string) => string;
  getPackDisplayName: (packId: string) => string;
  saveCustomDefinition: (definition: ConditionDefinition) => Promise<void>;
  deleteCustomDefinition: (id: string) => Promise<void>;
  refreshCatalog: () => Promise<void>;
  render: () => void;
};

const categoryLabels: Record<ConditionDefinition["category"], string> = {
  standard: "Condição padrão",
  special: "Condição especial"
};

export function renderCompendiumConditionsManager(deps: ConditionFeatureDependencies): string {
  const query = deps.state.compendiumConditionSearch.trim().toLocaleLowerCase("pt-BR");
  const all = [...deps.catalog.conditions].sort((left, right) => left.name.localeCompare(right.name, "pt-BR"));
  const entries = all.filter((entry) => !query || [entry.name, entry.summary, entry.effect, entry.clearing, categoryLabels[entry.category], ...(entry.rulesNotes ?? [])].join(" ").toLocaleLowerCase("pt-BR").includes(query));
  return `<main class="content compendium-content"><div class="screen-title compendium-index-heading"><div><div class="compendium-index-title-row"><h1>Condições</h1><span class="compendium-index-count">${all.length} ${all.length === 1 ? "condição" : "condições"}</span></div><p>Estados temporários e especiais, com seus efeitos e formas de encerramento.</p></div><div class="compendium-index-heading-actions"><button class="sf-action sf-action--primary primary-action" type="button" data-action="new-compendium-condition">Nova condição</button><button class="sf-action sf-action--secondary secondary-action screen-title-action" type="button" data-action="back-compendium-index">Voltar ao índice</button></div></div><section class="compendium-book-index compendium-condition-index"><label class="sf-search-field search-box compendium-index-search"><span aria-hidden="true">⌕</span><input type="search" data-compendium-condition-search value="${deps.escapeHtml(deps.state.compendiumConditionSearch)}" placeholder="Pesquisar condição" aria-label="Pesquisar condição" /></label><div class="compendium-dynamic" data-compendium-dynamic>${entries.length ? `<div class="compendium-ancestry-results condition-results">${entries.map((entry) => renderConditionResult(entry, deps)).join("")}</div>` : `<div class="empty-state"><h2>Nenhuma condição encontrada</h2><p>${all.length ? "Altere os termos da busca." : "Importe um Pack de condições ou adicione uma condição local."}</p></div>`}</div></section></main>${renderConditionFormModal(deps)}${renderConditionDeleteModal(deps)}${renderConditionPreviewModal(deps)}`;
}

export function createCompendiumConditionChapter(catalog: Catalog): CompendiumChapter {
  return { title: "Condições", summary: "Estados que alteram temporariamente como uma criatura age ou é afetada durante a ficção.", count: catalog.conditions.length, countLabel: "Condições cadastradas", primaryAction: "Nova condição", primaryActionId: "new-compendium-condition", secondaryAction: "Pesquisar e gerenciar", secondaryActionId: "manage-compendium-conditions", details: ["A mesma Condição não se acumula, salvo quando uma regra disser o contrário.", "Ao marcar o último Estresse, uma personagem fica Vulnerável até limpar ao menos 1 Estresse.", "O detalhe identifica a origem do conteúdo e preserva condições locais."], emphasized: true };
}

export function handleConditionAction(target: HTMLElement, deps: ConditionFeatureDependencies): boolean {
  const preview = target.closest<HTMLElement>("[data-condition-preview-id]");
  if (preview) { deps.state.compendiumConditionPreviewId = preview.dataset.conditionPreviewId; deps.render(); return true; }
  if (target.closest('[data-action="new-compendium-condition"]')) { deps.state.conditionModalOpen = true; deps.state.editingCompendiumConditionId = undefined; deps.render(); return true; }
  const edit = target.closest<HTMLElement>('[data-action="edit-compendium-condition"]');
  if (edit) { deps.state.conditionModalOpen = true; deps.state.editingCompendiumConditionId = edit.dataset.conditionId; deps.render(); return true; }
  if (target.closest('[data-action="cancel-compendium-condition"]')) { deps.state.conditionModalOpen = false; deps.state.editingCompendiumConditionId = undefined; deps.render(); return true; }
  if (target.closest('[data-action="save-compendium-condition"]')) { void saveCondition(deps); return true; }
  const remove = target.closest<HTMLElement>('[data-action="delete-compendium-condition"]');
  if (remove) { deps.state.deletingCompendiumConditionId = remove.dataset.conditionId; deps.render(); return true; }
  if (target.closest('[data-action="cancel-delete-compendium-condition"]')) { deps.state.deletingCompendiumConditionId = undefined; deps.render(); return true; }
  if (target.closest('[data-action="confirm-delete-compendium-condition"]')) { void deleteCondition(deps); return true; }
  return false;
}

function renderConditionResult(entry: ConditionDefinition, deps: ConditionFeatureDependencies): string {
  const local = entry.packId === "local";
  const artworkUrl = getConditionArtwork(entry);
  const artwork = artworkUrl ? `<span class="compendium-class-image condition-art" style="background-image: url('${deps.escapeHtml(artworkUrl)}')" aria-hidden="true"></span>` : `<span class="compendium-class-image class-image-placeholder condition-glyph" aria-hidden="true">${entry.category === "standard" ? "◈" : "✦"}</span>`;
  return `<article class="compendium-class-result compendium-condition-result"><button class="compendium-class-result-open" type="button" data-condition-preview-id="${deps.escapeHtml(entry.id)}" aria-label="Ver detalhes de ${deps.escapeHtml(entry.name)}">${artwork}<span class="compendium-class-body"><span>${deps.escapeHtml(local ? "Local" : deps.getPackDisplayName(entry.packId))} · ${deps.escapeHtml(categoryLabels[entry.category])}</span><h2>${deps.escapeHtml(entry.name)}</h2><p>${deps.escapeHtml(entry.summary)}</p><span class="condition-result-rules"><span><b>Efeito</b><small>${deps.escapeHtml(entry.effect)}</small></span><span><b>Encerramento</b><small>${deps.escapeHtml(entry.clearing)}</small></span></span></span></button><div class="compendium-card-result-actions">${local ? `<button class="sf-action sf-action--secondary sf-action--compact" type="button" data-action="edit-compendium-condition" data-condition-id="${deps.escapeHtml(entry.id)}">Editar</button><button class="sf-action sf-action--danger sf-action--compact" type="button" data-action="delete-compendium-condition" data-condition-id="${deps.escapeHtml(entry.id)}">Excluir</button>` : '<span class="readonly-label">Conteúdo não editável</span>'}</div></article>`;
}

function renderConditionPreviewModal(deps: ConditionFeatureDependencies): string {
  const entry = deps.catalog.conditions.find((condition) => condition.id === deps.state.compendiumConditionPreviewId);
  if (!entry) return "";
  const artworkUrl = getConditionArtwork(entry);
  const artwork = artworkUrl ? `<div class="compendium-entry-detail-art has-image condition-art" style="background-image: url('${deps.escapeHtml(artworkUrl)}')" aria-hidden="true"></div>` : `<div class="compendium-entry-detail-art condition-glyph" aria-hidden="true">${entry.category === "standard" ? "◈" : "✦"}</div>`;
  return `<div class="modal-backdrop" data-modal-backdrop><section class="compendium-entry-detail-modal condition-detail-modal" role="dialog" aria-modal="true" aria-labelledby="condition-detail-title"><button class="modal-close" type="button" data-modal-close aria-label="Fechar detalhes da condição">x</button>${artwork}<div class="compendium-entry-detail-body"><span class="resource-modal-label">${deps.escapeHtml(categoryLabels[entry.category])}</span><h2 id="condition-detail-title">${deps.escapeHtml(entry.name)}</h2><p class="compendium-entry-detail-summary">${deps.escapeHtml(entry.summary)}</p><section class="compendium-entry-detail-section"><h3>Efeito</h3><p>${deps.escapeHtml(entry.effect)}</p></section><section class="compendium-entry-detail-section"><h3>Como encerrar</h3><p>${deps.escapeHtml(entry.clearing)}</p></section>${entry.rulesNotes?.length ? `<section class="compendium-entry-detail-section"><h3>Observações de regra</h3><ul class="transformation-question-list">${entry.rulesNotes.map((note) => `<li>${deps.escapeHtml(note)}</li>`).join("")}</ul></section>` : ""}<p class="condition-detail-source">Fonte: ${deps.escapeHtml(entry.packId === "local" ? "Conteúdo local" : deps.getPackDisplayName(entry.packId))}</p></div></section></div>`;
}

export function renderConditionFormModal(deps: ConditionFeatureDependencies): string {
  if (!deps.state.conditionModalOpen) return "";
  const entry = deps.catalog.conditions.find((condition) => condition.id === deps.state.editingCompendiumConditionId);
  return renderCompendiumEditor({
    kind: "condition",
    className: "modal form-modal condition-form-modal",
    title: entry ? "Editar condição" : "Nova condição",
    description: "Registre o significado, o efeito e quando a condição termina.",
    headingStyle: "wrapped",
    form: true,
    saveText: "Salvar condição"
  }, `${renderEditorTextField("Nome", "data-condition-name", deps.escapeHtml(entry?.name ?? ""), "required")}<label class="form-field"><span>Categoria</span><select data-condition-category>${renderEditorOptions({ standard: "Padrão", special: "Especial" }, entry?.category ?? "")}</select></label>${renderEditorTextarea("Descrição", "data-condition-summary", deps.escapeHtml(entry?.summary ?? ""), "required")}${renderEditorTextarea("Efeito", "data-condition-effect", deps.escapeHtml(entry?.effect ?? ""), "required")}${renderEditorTextarea("Como encerrar", "data-condition-clearing", deps.escapeHtml(entry?.clearing ?? ""), "required")}${renderEditorTextarea("Observações de regra", "data-condition-rules", deps.escapeHtml(entry?.rulesNotes?.join("\n") ?? ""), "placeholder=\"Uma observação por linha\"")}`);
}

function renderConditionDeleteModal(deps: ConditionFeatureDependencies): string {
  const entry = deps.catalog.conditions.find((condition) => condition.id === deps.state.deletingCompendiumConditionId);
  return entry ? `<div class="modal-backdrop" data-modal-backdrop><section class="container-modal danger-modal" role="dialog" aria-modal="true" aria-labelledby="delete-compendium-condition-title"><button class="modal-close" type="button" data-action="cancel-delete-compendium-condition" aria-label="Cancelar exclusão">×</button><span class="resource-modal-label">Compendium</span><h2 id="delete-compendium-condition-title">Excluir condição?</h2><p>“${deps.escapeHtml(entry.name)}” será removida deste dispositivo.</p><div class="danger-summary"><strong>!</strong><span>Esta ação não pode ser desfeita.</span></div><div class="confirmation-actions"><button class="sf-action sf-action--secondary secondary-action" type="button" data-action="cancel-delete-compendium-condition">Cancelar</button><button class="sf-action sf-action--danger danger-action" type="button" data-action="confirm-delete-compendium-condition">Excluir condição</button></div></section></div>` : "";
}

async function saveCondition(deps: ConditionFeatureDependencies): Promise<void> {
  const name = readEditorValue("[data-condition-name]"), summary = readEditorValue("[data-condition-summary]"), effect = readEditorValue("[data-condition-effect]"), clearing = readEditorValue("[data-condition-clearing]");
  const category = readEditorValue("[data-condition-category]") as ConditionDefinition["category"];
  const rulesNotes = readEditorValue("[data-condition-rules]").split("\n").map((note) => note.trim()).filter(Boolean);
  const error = document.querySelector<HTMLElement>("[data-condition-error]");
  const existing = deps.catalog.conditions.find((condition) => condition.id === deps.state.editingCompendiumConditionId);
  const duplicate = hasDuplicateEditorName(deps.catalog.conditions, name, existing?.id);
  if (!name || !summary || !effect || !clearing || !["standard", "special"].includes(category) || duplicate) { showEditorError(error, duplicate ? "Já existe uma condição com este nome." : "Preencha nome, descrição, efeito e encerramento."); return; }
  await deps.saveCustomDefinition({ id: existing?.id ?? `condition.local.${crypto.randomUUID()}`, type: "condition", packId: "local", name, summary, category, effect, clearing, ...(rulesNotes.length ? { rulesNotes } : {}) });
  await deps.refreshCatalog(); deps.state.conditionModalOpen = false; deps.state.editingCompendiumConditionId = undefined; deps.render();
}

async function deleteCondition(deps: ConditionFeatureDependencies): Promise<void> {
  const entry = deps.catalog.conditions.find((condition) => condition.id === deps.state.deletingCompendiumConditionId);
  if (!entry || entry.packId !== "local") return;
  await deps.deleteCustomDefinition(entry.id); await deps.refreshCatalog(); deps.state.deletingCompendiumConditionId = undefined; deps.render();
}
