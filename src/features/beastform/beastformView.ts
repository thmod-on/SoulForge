import { getBeastformCatalog, resolveActiveBeastform } from "../../domain/beastform";
import type { Catalog } from "../../domain/catalog";
import type { BeastformOption, Character } from "../../domain/types";
import { getAttributeReference } from "../player/attributeDetails";

type Escape = (value: string) => string;
type FixedForm = Extract<BeastformOption, { kind: "fixed" }> & { additionalAttackAttributeBonus?: number };
const ranges = { "corpo-a-corpo": "Corpo a corpo", "muito-proximo": "Muito próximo", proximo: "Próximo", longe: "Longe", "muito-longe": "Muito longe" };
const damageTypes = { fisico: "físico", magico: "mágico", "fisico-ou-magico": "físico ou mágico" };

export const beastformAttributeLabel = (id: string): string => getAttributeReference(id)?.label ?? id;
const signed = (value: number): string => value < 0 ? `−${Math.abs(value)}` : `+${value}`;
const restrictions = "Use o ataque da forma. Armas e novas magias de cartas de Domínio ficam indisponíveis. A armadura, suas marcas e as magias anteriores continuam em uso conforme suas regras.";
export const beastformAdvantageHint = "Cada opção concede vantagem nas rolagens relacionadas à ação indicada. Com vantagem, role 1d6 e some o resultado ao total.";
const artworkByFormId: Readonly<Record<string, string>> = {
  "agile-scout": "agile-scout", "household-friend": "household-friend", "nimble-grazer": "nimble-grazer",
  "pack-predator": "pack-predator", "aquatic-scout": "aquatic-scout", "stalking-arachnid": "stalking-arachnid"
};
const beastformArtwork = (size: "scene" | "preview" | "detail", featureId?: string, formId?: string): string => {
  const slug = featureId === "feature.core.druida.class" && formId ? artworkByFormId[formId] : undefined;
  const image = slug ? `/assets/beastform/core/${slug}${size === "detail" ? "" : ".thumb"}.webp` : undefined;
  return `<span class="beastform-art beastform-art--${size}"${image ? ` style="--beastform-image: url('${image}')"` : ""} aria-hidden="true">✦</span>`;
};

function bonusDescription(form: FixedForm): string {
  return [`${signed(form.attributeBonus)} ${beastformAttributeLabel(form.attributeId)}`,
    form.additionalAttackAttributeBonus ? `${signed(form.additionalAttackAttributeBonus)} ${beastformAttributeLabel(form.attack.attributeId)}` : "",
    `${signed(form.evasionBonus)} Evasão`, form.thresholdBonus ? `${signed(form.thresholdBonus)} Limiares` : ""].filter(Boolean).join(" · ");
}

function attackDescription(form: FixedForm, character: Character): string {
  const { attack } = form;
  return `${ranges[attack.range]} · ${beastformAttributeLabel(attack.attributeId)} · ${attack.damage} ${damageTypes[attack.damageType]} · Proficiência ${character.proficiency}`;
}

export function renderBeastformTrait(character: Character, catalog: Catalog, escape: Escape): string {
  const feature = getBeastformCatalog(character, catalog);
  if (!feature) return "";
  const active = resolveActiveBeastform(character, catalog);
  return `<section class="band"><div class="section-heading"><h2>${escape(feature.name)}</h2></div>
    <p>${escape(feature.summary)}</p><button type="button" class="sf-action sf-action--secondary" data-beastform="${active?.available ? "details" : "open"}">${active?.available ? "Ver forma ativa" : "Escolher forma"}</button></section>`;
}

export function renderBeastformEffect(character: Character, catalog: Catalog, escape: Escape): string {
  const active = resolveActiveBeastform(character, catalog);
  if (!active) return "";
  const { form, state } = active;
  return `<article class="active-effect active-sheet-effect beastform-effect ${form ? "is-active" : "is-inactive"}">
    <div class="beastform-effect-identity">${beastformArtwork("scene", state.featureId, state.formId)}<div class="active-effect-title"><span>${state.evolvedAttributeId ? "Forma Bestial · Evolução" : "Forma Bestial"}</span><h3>${form ? escape(form.name) : "Forma indisponível"}</h3></div></div>
    <div class="active-effect-details">${form ? `<strong>${escape(bonusDescription(form))}${state.evolvedAttributeId ? ` · Evolução +1 ${escape(beastformAttributeLabel(state.evolvedAttributeId))}` : ""}</strong><small>${escape(attackDescription(form, character))}</small>` : "<small>Reinstale o Pack de origem para recuperar a forma e seus bônus, ou encerre a forma guardada.</small>"}</div>
    <div class="beastform-effect-actions">${form ? '<button type="button" class="sf-action sf-action--secondary" data-beastform="details">Detalhes</button>' : ""}<button type="button" class="sf-action sf-action--secondary" data-beastform="end">Encerrar forma</button></div></article>`;
}

export function renderBeastformDetails(form: BeastformOption, character: Character, escape: Escape, showArtwork = true, showAdvantageHint = false, featureId?: string): string {
  const profile = form.kind === "fixed" ? `<dl class="beastform-profile"><div><dt>Bônus em forma</dt><dd>${escape(bonusDescription(form))}</dd></div><div><dt>Ataque</dt><dd>${escape(attackDescription(form, character))}</dd></div><div><dt>Vantagem em</dt><dd>${escape(form.advantages.join(", "))}</dd></div></dl>
    ${showAdvantageHint && form.advantages.length ? `<p class="beastform-advantage-hint">${beastformAdvantageHint}</p>` : ""}
    ${form.features.length ? `<h4>Features da forma</h4><ul class="beastform-feature-list">${form.features.map(({ name, summary }) => `<li><strong>${escape(name)}</strong><p>${escape(summary)}</p></li>`).join("")}</ul>` : ""}<p class="beastform-note">${restrictions}</p>` : "";
  return `<div class="beastform-preview"><div class="beastform-preview-heading">${showArtwork ? beastformArtwork("preview", featureId, form.id) : ""}<div><h3>${escape(form.name)}</h3><p>${escape(form.summary)}</p></div></div>${profile}</div>`;
}

export function renderBeastformDialog(title: string, body: string, confirmation: string, artDetail = false, featureId?: string, formId?: string): string {
  return `<dialog class="beastform-dialog${artDetail ? " beastform-dialog--detail" : ""}" data-beastform-dialog aria-labelledby="beastform-dialog-title">
    <header class="beastform-dialog-heading"><h2 id="beastform-dialog-title">${title}</h2><button type="button" class="sf-action sf-action--secondary sf-action--icon" data-beastform="close" aria-label="Fechar">×</button></header>
    ${artDetail ? `<div class="beastform-dialog-body beastform-dialog-detail-body"><div class="beastform-dialog-detail-art">${beastformArtwork("detail", featureId, formId)}</div><div class="beastform-dialog-detail-content sf-scroll-region" tabindex="0" role="region" aria-label="Detalhes da Forma Bestial">${body}</div></div>`
      : `<div class="beastform-dialog-body sf-scroll-region" tabindex="0" role="region" aria-label="Detalhes da Forma Bestial">${body}</div>`}
    <div class="beastform-dialog-footer"><p data-beastform-feedback role="status" hidden></p><div class="sf-modal-footer"><div class="sf-modal-actions"><button type="button" class="sf-action sf-action--secondary" data-beastform="close">${confirmation ? "Cancelar" : "Fechar"}</button>${confirmation ? `<button type="button" class="sf-action sf-action--primary" data-beastform="confirm">${confirmation}</button>` : ""}</div></div></div>
  </dialog>`;
}
