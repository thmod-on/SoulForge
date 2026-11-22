import type { AncestryDefinition, Attribute, ClassDefinition, CommunityDefinition, FeatureDefinition, SubclassDefinition } from "../../domain/types";
import { getClassDetailArtwork } from "../../content/classArtwork";
import { getClassDisplayName } from "../compendium/classPresentation";
import { characterCreationAttributes, formatCreationAttributeValue, getCreationAttributeTokens, normalizeCreationAttributeTokenAssignments, type CreationAttributeTokenAssignments } from "./attributeAllocation";
import type { CharacterFieldSource } from "../feature-fields/featureFields";
import { renderStanceCatalog } from "../martial-stances/renderMartialStances";

type EscapeHtml = (value: string) => string;

/** Prévia consultável das duas Features, usada antes de a ancestralidade ser escolhida. */
export function renderCreationAncestryFeaturePreview(ancestry: AncestryDefinition, features: FeatureDefinition[], escapeHtml: EscapeHtml): string {
  const top = features.find((feature) => feature.id === ancestry.topFeatureId);
  const bottom = features.find((feature) => feature.id === ancestry.bottomFeatureId);
  const renderFeature = (label: string, feature?: FeatureDefinition) => `<article><span>${label}</span><strong>${escapeHtml(feature?.name ?? "Feature indisponível")}</strong><p>${escapeHtml(feature?.summary ?? "Esta Feature não está disponível no Pack atual.")}</p></article>`;
  return `<details class="character-ancestry-feature-preview"><summary aria-label="Consultar Features Top e Bottom de ${escapeHtml(ancestry.name)}"><span class="character-ancestry-feature-preview-open">Ver Features</span><span class="character-ancestry-feature-preview-close">Ocultar Features</span><span aria-hidden="true">⌄</span></summary><div>${renderFeature("Feature Top", top)}${renderFeature("Feature Bottom", bottom)}</div></details>`;
}

export function renderCreationIdentityStep(state: { name: string; community: string; portraitImage?: string }, escapeHtml: EscapeHtml): string {
  return `<div class="form-grid character-creation-identity creation-step-panel" data-creation-panel="1"><label class="form-field"><span>Nome</span><input data-character-name required maxlength="60" value="${escapeHtml(state.name)}" placeholder="Nome do personagem" /></label><label class="form-field form-field-wide"><span>Origem narrativa <small>(opcional)</small></span><input data-character-community maxlength="80" value="${escapeHtml(state.community)}" placeholder="Ex.: Vigília de Tristelo" /><small>Um local, grupo ou história particular do personagem. A comunidade mecânica será escolhida em uma etapa própria.</small></label><label class="form-field form-field-wide character-portrait-upload"><span>Foto do personagem</span><input data-character-portrait type="file" accept="image/png,image/jpeg,image/webp" /><small>${state.portraitImage ? "Foto selecionada. Você pode escolher outra para substituí-la." : "Opcional. PNG, JPG ou WebP; até 1,5 MB."}</small>${state.portraitImage ? `<img src="${escapeHtml(state.portraitImage)}" alt="Prévia do retrato" />` : ""}</label></div>`;
}

export function renderCreationExperiencesStep(experiences: Array<{ name: string }>, escapeHtml: EscapeHtml): string {
  return `<section class="character-creation-experiences creation-step-panel" data-creation-panel="8"><div><span>História</span><h3>Defina duas Experiências</h3><p>Cada uma começa em +2. Escolha frases específicas que expressem vivências, aptidões ou traços do personagem.</p></div><div class="form-grid">${experiences.map((experience, index) => `<label class="form-field form-field-wide"><span>Experiência ${index + 1} · +2</span><input data-character-experience-name="${index}" maxlength="80" value="${escapeHtml(experience.name)}" placeholder="Ex.: Vigia de fronteira" /><small>Evite termos muito amplos ou que concedam um poder específico.</small></label>`).join("")}</div></section>`;
}

export function renderCreationAttributesStep(values: Record<Attribute["id"], number>, activeAttributeId: Attribute["id"] | undefined, tokenIds: CreationAttributeTokenAssignments, spellcastAttributeId?: Attribute["id"]): string {
  const assignments = normalizeCreationAttributeTokenAssignments(values, tokenIds);
  const activeAttribute = characterCreationAttributes.find((attribute) => attribute.id === activeAttributeId);
  const assignedCount = characterCreationAttributes.filter((attribute) => Number.isInteger(values[attribute.id])).length;
  const currentTokenId = activeAttribute ? assignments[activeAttribute.id] : undefined;
  const ownerByToken = new Map(Object.entries(assignments).map(([attributeId, tokenId]) => [tokenId, characterCreationAttributes.find((attribute) => attribute.id === attributeId)]));
  const remainingCount = characterCreationAttributes.length - assignedCount;
  const guidance = activeAttribute
    ? `Escolha o valor de ${activeAttribute.label}.`
    : remainingCount
      ? "Toque em um atributo para escolher o valor dele."
      : "Distribuição completa. Toque em um atributo para revisar seu valor.";
  const tokens = getCreationAttributeTokens().map((token) => {
    const owner = ownerByToken.get(token.id);
    const current = token.id === currentTokenId;
    const available = !owner || current;
    const status = current ? "Valor atual" : owner ? `Em ${owner.label}` : "Disponível";
    return `<button type="button" class="character-attribute-token ${current ? "is-selected" : ""} ${owner && !current ? "is-used" : ""}" data-character-attribute-allocation="assign-token" data-character-attribute-token-id="${token.id}" aria-pressed="${current}" aria-label="${formatCreationAttributeValue(token.value)} — ${status}" ${!activeAttribute || !available ? "disabled" : ""}><strong>${formatCreationAttributeValue(token.value)}</strong><small>${status}</small></button>`;
  }).join("");
  const release = activeAttribute && Number.isInteger(values[activeAttribute.id])
    ? `<button type="button" class="character-attribute-release" data-character-attribute-allocation="release">Liberar valor</button>`
    : "";
  const reset = assignedCount
    ? `<button type="button" class="character-attribute-reset" data-character-attribute-allocation="reset">Recomeçar distribuição</button>`
    : "";

  return `<section class="character-attributes-picker creation-step-panel" data-creation-panel="6"><div class="character-attribute-intro"><span>Traços</span><p>Escolha primeiro um atributo e depois defina o valor dele.</p></div><div class="character-attribute-progress" aria-live="polite"><strong>${assignedCount} de ${characterCreationAttributes.length} definidos</strong><i aria-hidden="true">·</i><span>${guidance}</span></div><div class="character-attribute-available ${activeAttribute ? "is-active" : ""}" id="character-attribute-value-picker"><div class="character-attribute-picker-heading"><small>${activeAttribute ? "Valor para" : "Distribuição"}</small><strong>${activeAttribute ? activeAttribute.label : "Pedras disponíveis"}</strong></div><div class="character-attribute-token-list" role="group" aria-label="${activeAttribute ? `Valores para ${activeAttribute.label}` : "Valores da distribuição"}">${tokens}</div><div class="character-attribute-picker-actions">${release}${reset}</div></div><div class="character-attribute-choice-grid">${characterCreationAttributes.map((attribute) => { const value = values[attribute.id]; const assigned = Number.isInteger(value); const active = attribute.id === activeAttribute?.id; const isSpellcast = attribute.id === spellcastAttributeId; const action = active ? "Selecionado" : assigned ? "Alterar valor" : "Escolher valor"; return `<button type="button" class="character-attribute-card ${assigned ? "is-assigned" : ""} ${active ? "is-active" : ""} ${isSpellcast ? "is-spellcast" : ""}" data-character-attribute-allocation="activate" data-character-attribute-id="${attribute.id}" aria-pressed="${active}" aria-expanded="${active}" aria-controls="character-attribute-value-picker" aria-label="${attribute.label}: ${assigned ? formatCreationAttributeValue(value) : "sem valor"}. ${action}"><span>${attribute.label}${isSpellcast ? '<em class="character-attribute-spellcast" title="Atributo de Conjuração">🪄 Conjuração</em>' : ""}</span><i class="character-attribute-slot" aria-hidden="true"><strong>${assigned ? formatCreationAttributeValue(value) : "—"}</strong></i><small>${attribute.description}</small><b class="character-attribute-card-action">${action}</b></button>`; }).join("")}</div></section>`;
}

export function renderCreationClassStep(model: { classes: ClassDefinition[]; selectedClass: ClassDefinition; subclasses: SubclassDefinition[]; selectedSubclassId?: string; features: FeatureDefinition[]; characterFieldSources?: CharacterFieldSource[]; definitionSelections?: Record<string, Record<string, string>> }, escapeHtml: EscapeHtml): string {
  const getFeature = (id: string) => model.features.find((feature) => feature.id === id);
  const selectedClassName = getClassDisplayName(model.selectedClass);
  const classArtwork = getClassDetailArtwork(model.selectedClass);
  const selectedSubclass = model.subclasses.find((subclass) => subclass.id === model.selectedSubclassId) ?? model.subclasses[0];
  const renderFeatures = (label: string, ids: string[]) => {
    const entries = ids.map((id) => {
    const feature = getFeature(id);
      return feature ? `<article><strong>${escapeHtml(feature.name)}</strong><p>${escapeHtml(feature.summary)}</p></article>` : "";
    }).join("");
    return entries ? `<section class="character-subclass-feature-group"><span>${label}</span><div>${entries}</div></section>` : "";
  };
  const subclassTabs = model.subclasses.map((subclass) => {
    const selected = subclass.id === selectedSubclass?.id;
    return `<label class="character-subclass-tab ${selected ? "is-selected" : ""}"><input type="radio" name="character-subclass" data-character-subclass-id="${escapeHtml(subclass.id)}" ${selected ? "checked" : ""}/><span>${escapeHtml(subclass.name)}</span></label>`;
  }).join("");
  const subclassPanel = selectedSubclass
    ? `<article class="character-subclass-panel"><header><strong>${escapeHtml(selectedSubclass.name)}</strong><small>${escapeHtml(selectedSubclass.summary)}</small>${selectedSubclass.spellcastAttributeId ? `<em>Conjuração: ${escapeHtml(characterCreationAttributes.find((attribute) => attribute.id === selectedSubclass.spellcastAttributeId)?.label ?? "")}</em>` : ""}</header><div class="character-subclass-features">${renderFeatures("Fundação", selectedSubclass.foundationFeatureIds)}${renderFeatures("Especialização", selectedSubclass.specializationFeatureIds)}${renderFeatures("Maestria", selectedSubclass.masteryFeatureIds)}</div></article>`
    : `<p class="form-error">Cadastre uma subclasse no Compendium.</p>`;
  const characterFields = (model.characterFieldSources ?? []).map(({ feature }) => {
    const values = model.definitionSelections?.[feature.id] ?? {};
    const fields = (feature.characterFields ?? []).map((field) => {
      const value = values[field.id] ?? "";
      const shared = `data-character-feature-field data-source-definition-id="${escapeHtml(feature.id)}" data-character-field-id="${escapeHtml(field.id)}"`;
      const control = field.kind === "select"
        ? `<select ${shared}><option value="">Selecione</option>${field.options.map((option) => `<option value="${escapeHtml(option.value)}" ${option.value === value ? "selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}</select>`
        : `<input ${shared} value="${escapeHtml(value)}" ${field.maxLength ? `maxlength="${field.maxLength}"` : ""} ${field.placeholder ? `placeholder="${escapeHtml(field.placeholder)}"` : ""} ${field.suggestions?.length ? `list="creation-field-${escapeHtml(feature.id)}-${escapeHtml(field.id)}"` : ""} />${field.suggestions?.length ? `<datalist id="creation-field-${escapeHtml(feature.id)}-${escapeHtml(field.id)}">${field.suggestions.map((suggestion) => `<option value="${escapeHtml(suggestion)}"></option>`).join("")}</datalist>` : ""}`;
      return `<label class="form-field"><span>${escapeHtml(field.label)}${field.required ? " *" : ""}</span>${control}${field.help ? `<small>${escapeHtml(field.help)}</small>` : ""}</label>`;
    }).join("");
    const stances = feature.martialStances?.filter(({ tier }) => tier === 1);
    return `<article class="character-class-field-source"><header><strong>${escapeHtml(feature.name)}</strong></header><div class="form-grid">${fields}</div>${stances?.length ? `<details><summary>Consultar posturas de Tier 1</summary>${renderStanceCatalog(stances, escapeHtml)}</details>` : ""}</article>`;
  }).join("");
  return `<section class="character-class-picker creation-step-panel" data-creation-panel="5"><div><span>Arquétipo</span><h3>Classe e subclasse</h3><p>Escolha a classe e compare todas as Features de cada subclasse antes de decidir.</p></div><div class="character-class-choice-layout"><aside class="character-class-banner ${classArtwork ? "has-image" : ""}" aria-label="Estandarte de ${escapeHtml(selectedClassName)}">${classArtwork ? `<img src="${escapeHtml(classArtwork)}" alt="" />` : '<span class="character-class-banner-placeholder" aria-hidden="true">CLASSE</span>'}<div><small>Estandarte</small><strong>${escapeHtml(selectedClassName)}</strong></div></aside><div class="character-class-choice-content"><label class="form-field"><span>Classe</span><select data-character-class>${model.classes.map((definition) => `<option value="${escapeHtml(definition.id)}" ${definition.id === model.selectedClass.id ? "selected" : ""}>${escapeHtml(getClassDisplayName(definition))}</option>`).join("")}</select><small>${escapeHtml(model.selectedClass.summary)}</small></label><p class="character-class-starting-stats">Evasão inicial <strong>${model.selectedClass.startingEvasion}</strong><span>·</span> PV inicial <strong>${model.selectedClass.startingHitPoints}</strong></p>${subclassTabs ? `<div class="character-subclass-tabs" role="radiogroup" aria-label="Subclasse">${subclassTabs}</div>` : ""}${subclassPanel}${characterFields ? `<section class="character-class-fields"><div><span>Escolhas da classe</span><p>Defina os detalhes pedidos pelas Features escolhidas.</p></div>${characterFields}</section>` : ""}</div></div></section>`;
}

export function renderCreationCommunityStep(model: { communities: CommunityDefinition[]; features: FeatureDefinition[]; selectedId?: string; search: string; packId: string; getPackDisplayName: (packId: string) => string }, escapeHtml: EscapeHtml): string {
  const selected = model.communities.find((community) => community.id === model.selectedId);
  const packs = [...new Set(model.communities.map((community) => community.packId))];
  const query = model.search.trim().toLocaleLowerCase("pt-BR");
  const visible = model.communities.filter((community) => (model.packId === "todos" || community.packId === model.packId) && (!query || `${community.name} ${community.summary} ${community.adjectives.join(" ")}`.toLocaleLowerCase("pt-BR").includes(query)));
  const renderChoice = (community: CommunityDefinition) => {
    const isSelected = community.id === selected?.id;
    const feature = isSelected ? model.features.find((entry) => entry.id === community.featureId) : undefined;
    return `<button type="button" class="character-community-choice ${isSelected ? "is-selected is-focused" : ""}" data-character-community-id="${escapeHtml(community.id)}" aria-pressed="${isSelected}"><strong>${escapeHtml(community.name)}</strong><small>${escapeHtml(community.summary)}</small>${isSelected ? `<span class="character-community-choice-benefit"><b>Benefício da comunidade</b><em>${escapeHtml(feature?.name ?? "Benefício indisponível")}</em><span>${escapeHtml(feature?.summary ?? "")}</span>${community.adjectives.length ? `<i>${community.adjectives.map((adjective) => escapeHtml(adjective)).join(" · ")}</i>` : ""}</span>` : ""}</button>`;
  };
  return `<section class="character-community-picker creation-step-panel" data-creation-panel="4"><div><span>Herança</span><p>Escolha a comunidade que moldou as relações, costumes e histórias do personagem.</p></div>${model.communities.length ? `<div class="character-community-filters"><label class="sf-search-field character-creation-search"><span aria-hidden="true">⌕</span><input type="search" data-character-community-search value="${escapeHtml(model.search)}" placeholder="Pesquisar comunidade" aria-label="Pesquisar comunidade" /></label><label class="form-field compact-select"><span>Pack</span><select data-character-community-pack-filter><option value="todos">Todos os Packs</option>${packs.map((packId) => `<option value="${escapeHtml(packId)}" ${packId === model.packId ? "selected" : ""}>${escapeHtml(packId === "local" ? "Local" : model.getPackDisplayName(packId))}</option>`).join("")}</select></label></div><div class="character-community-choice-grid">${visible.map(renderChoice).join("") || `<p class="form-error">Nenhuma comunidade encontrada.</p>`}</div>` : `<p class="form-error">Importe um Pack de comunidades antes de criar a ficha.</p>`}</section>`;
}

export function renderCreationReviewStep(model: { name: string; community: string; ancestries: string; topFeature?: string; bottomFeature?: string; attributes: Array<{ label: string; value: number }>; className: string; subclassName?: string; hitPoints: number; evasion: number; cards: string; experiences: string; classChoices?: string[] }, escapeHtml: EscapeHtml): string {
  const attributes = model.attributes.map((attribute) => `${attribute.label} ${attribute.value >= 0 ? "+" : ""}${attribute.value}`).join(" · ");
  return `<section class="character-creation-review creation-step-panel" data-creation-panel="9"><div><span>Pronto para começar</span><h3>${escapeHtml(model.name || "Sem nome")}</h3></div><div class="creation-review-grid"><article><span>Comunidade</span><strong>${escapeHtml(model.community || "Não definida")}</strong></article><article><span>Ancestralidades</span><strong>${escapeHtml(model.ancestries || "Não definida")}</strong></article><article><span>Top</span><strong>${escapeHtml(model.topFeature ?? "Não definida")}</strong></article><article><span>Bottom</span><strong>${escapeHtml(model.bottomFeature ?? "Não definida")}</strong></article><article><span>Atributos</span><strong>${escapeHtml(attributes)}</strong></article><article><span>Classe</span><strong>${escapeHtml(model.className)} · ${escapeHtml(model.subclassName ?? "Sem subclasse")}</strong><small>PV ${model.hitPoints} · Evasão ${model.evasion}</small></article>${model.classChoices?.length ? `<article><span>Escolhas de classe</span><strong>${model.classChoices.map(escapeHtml).join(" · ")}</strong></article>` : ""}<article><span>Cartas no Loadout</span><strong>${escapeHtml(model.cards || "Nenhuma carta")}</strong></article><article><span>Experiências +2</span><strong>${escapeHtml(model.experiences || "Não definidas")}</strong></article></div></section>`;
}
