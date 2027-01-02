import type { Definition } from "../src/domain/types.ts";

/** Regras editoriais dos Packs oficiais de itens durante a auditoria e a publicação. */
export function validateOfficialItemProfiles(definitions: readonly Definition[]): void {
  for (const item of definitions) {
    if (item.type !== "item") continue;
    const weapon = item.weaponProfile;
    const armor = item.armorProfile;
    if (item.category === "arma" || weapon !== undefined) {
      if (!weapon || item.category !== "arma" || !["primaria", "secundaria"].includes(weapon.category) ||
        !["dex", "for", "cha", "wil", "con", "int", "conjuracao"].includes(weapon.attackTrait) ||
        !["corpo-a-corpo", "muito-proximo", "proximo", "longe", "muito-longe"].includes(weapon.range) ||
        !["fisico", "magico", "fisico-ou-magico"].includes(weapon.damageType) ||
        typeof weapon.damage !== "string" || !weapon.damage.trim() || ![1, 2].includes(weapon.burden)) {
        throw new Error(`O item “${item.name}” possui perfil de arma inválido.`);
      }
    }
    if (item.category === "armadura" || armor !== undefined) {
      if (!armor || item.category !== "armadura" || ![armor.armor, armor.minorThreshold, armor.majorThreshold].every(Number.isFinite) ||
        armor.armor < 0 || armor.minorThreshold < 0 || armor.majorThreshold < armor.minorThreshold) {
        throw new Error(`O item “${item.name}” possui perfil de armadura inválido.`);
      }
    }
  }
}
