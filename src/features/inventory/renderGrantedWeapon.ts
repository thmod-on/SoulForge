import type { Character } from "../../domain/types";
import { renderCharacterFieldCard } from "../feature-fields/renderCharacterFieldCard";
import { getAttributeLabel } from "../player/attributeDetails";
import type { getGrantedWeapons } from "./grantedWeapons";

export function renderGrantedWeaponModalView(character: Character, weapon: ReturnType<typeof getGrantedWeapons>[number], escapeHtml: (value: string) => string): string {
  const { profile, damage, attackTrait, feature } = weapon;
  const range = { "corpo-a-corpo": "Corpo a corpo", "muito-proximo": "Muito próximo", proximo: "Próximo", longe: "Longe", "muito-longe": "Muito longe" }[profile.range];
  const damageType = { fisico: "Físico", magico: "Mágico", "fisico-ou-magico": "Físico ou mágico" }[profile.damageType];
  const category = profile.category === "primaria" ? "Arma primária" : "Arma secundária";
  const modifier = attackTrait ? `${attackTrait.value >= 0 ? "+" : ""}${attackTrait.value}` : "";
  const trait = attackTrait ? `${getAttributeLabel(attackTrait.label)} (${modifier})` : "Atributo pendente";
  return `<div class="modal-backdrop" data-modal-backdrop>
    <section class="container-modal sf-scroll-region" role="dialog" aria-modal="true" aria-labelledby="granted-weapon-title">
      <div class="container-modal-heading">
        <h2 id="granted-weapon-title">${escapeHtml(profile.name)}</h2>
        <button class="modal-close modal-close-inline" type="button" data-modal-close aria-label="Fechar arma">x</button>
      </div>
      <p>Concedida pela classe · ${category}</p>
      <dl class="detail-list">
        <div><dt>Teste</dt><dd>${escapeHtml(trait)}</dd></div>
        <div><dt>Alcance</dt><dd>${range}</dd></div>
        <div><dt>Dano</dt><dd>${escapeHtml(damage)} · ${damageType}</dd></div>
      </dl>
      ${renderCharacterFieldCard(character, feature, escapeHtml, attackTrait ? "Editar atributo" : "Escolher atributo")}
    </section>
  </div>`;
}
