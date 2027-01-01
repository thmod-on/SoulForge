import type { Character, CharacterNote, CharacterNoteCategory } from "./types";
import { migrateLegacyCustomResources } from "./customResources";
import { normalizeBeastform } from "./beastform";
import { normalizeMartialStance } from "./martialStance";

type LegacyCharacterNote = Omit<CharacterNote, "category"> & { category: CharacterNoteCategory | "item" };

/** Converte categorias retiradas sem alterar conteúdo ou metadados da anotação. */
export function migrateLegacyCharacterNotes(character: Character): Character {
  let changed = false;
  const notes = (character.notes as LegacyCharacterNote[]).map((note): CharacterNote => {
    if (note.category !== "item") return note as CharacterNote;
    changed = true;
    return { ...note, category: "lore" };
  });
  return changed ? { ...character, notes } : character;
}

/** Aplica em sequência todas as migrações compatíveis da ficha. */
export function migrateCharacter(character: Character): Character {
  return normalizeMartialStance(normalizeBeastform(migrateLegacyCustomResources(migrateLegacyCharacterNotes(character))));
}
