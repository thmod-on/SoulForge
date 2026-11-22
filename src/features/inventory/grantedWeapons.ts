import type { Catalog } from "../../domain/catalog";
import type { Character } from "../../domain/types";
import { getDefinitionSelectionValues } from "../feature-fields/featureFields";
import { getActiveClassFeatures, getActiveMulticlassFeatures, isSheetModifierConditionMet } from "../player/sheetModifiers";

export function getGrantedWeapons(character: Character, catalog: Catalog) {
  const features = new Map([...getActiveClassFeatures(character, catalog), ...getActiveMulticlassFeatures(character, catalog)].map((feature) => [feature.id, feature]));
  return [...features.values()].flatMap((feature) => {
    const profile = feature.grantedWeapon;
    if (!profile || !isSheetModifierConditionMet(character, catalog, profile.condition)) return [];
    const selected = getDefinitionSelectionValues(character.definitionSelections, feature.id)[profile.attackTraitFieldId];
    const field = feature.characterFields?.find(({ id }) => id === profile.attackTraitFieldId);
    const attackTrait = field?.kind === "select" && field.options.some(({ value }) => value === selected)
      ? character.attributes.find(({ id }) => id === selected)
      : undefined;
    const damage = profile.damageDicePerProficiency.map((die) => `${character.proficiency}d${die}`).join(" + ");
    return [{ id: `granted:${feature.id}`, feature, profile, attackTrait, damage }];
  });
}
