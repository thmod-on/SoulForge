import { migrateCharacter } from "../domain/characterMigrations";
import { normalizeBeastform } from "../domain/beastform";
import { normalizeMartialStance } from "../domain/martialStance";
import type { Character } from "../domain/types";
import { ensureSyncStores } from "./syncRepository";

const databaseName = "soulforge";
const storeName = "characters";
const databaseVersion = 6;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, databaseVersion);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(storeName)) {
        database.createObjectStore(storeName, { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains("customDefinitions")) {
        database.createObjectStore("customDefinitions", { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains("installedPacks")) {
        database.createObjectStore("installedPacks", { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains("definitionOverrides")) {
        database.createObjectStore("definitionOverrides", { keyPath: "id" });
      }
      ensureSyncStores(database);
    };

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

export async function saveCharacter(character: Character): Promise<void> {
  const database = await openDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, "readwrite");
    transaction.objectStore(storeName).put(normalizeMartialStance(normalizeBeastform(character)));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });

  database.close();
}

/** Evita sobrescrever uma edição ou sincronização posterior ao cálculo da ficha. */
export async function saveCharacterIfUnchanged(previous: Character, next: Character): Promise<boolean> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, "readwrite");
      const store = transaction.objectStore(storeName);
      const request = store.get(previous.id);
      let saved = false;
      request.onsuccess = () => {
        if (JSON.stringify(request.result) !== JSON.stringify(previous)) return;
        store.put(normalizeMartialStance(normalizeBeastform(next)));
        saved = true;
      };
      transaction.oncomplete = () => resolve(saved);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function loadCharacter(characterId: string): Promise<Character | undefined> {
  const database = await openDatabase();

  const character = await new Promise<Character | undefined>((resolve, reject) => {
    const transaction = database.transaction(storeName, "readonly");
    const request = transaction.objectStore(storeName).get(characterId);

    request.onsuccess = () => resolve(request.result as Character | undefined);
    request.onerror = () => reject(request.error);
  });

  database.close();
  if (!character) return undefined;
  const migrated = migrateCharacter(character);
  if (migrated !== character) await saveCharacter(migrated);
  return migrated;
}

export async function listCharacters(): Promise<Character[]> {
  const database = await openDatabase();

  const characters = await new Promise<Character[]>((resolve, reject) => {
    const transaction = database.transaction(storeName, "readonly");
    const request = transaction.objectStore(storeName).getAll();

    request.onsuccess = () => resolve(request.result as Character[]);
    request.onerror = () => reject(request.error);
  });

  database.close();
  const migrated = characters.map(migrateCharacter);
  await Promise.all(migrated.map((character, index) => character === characters[index] ? Promise.resolve() : saveCharacter(character)));
  return migrated;
}

/** Remove uma ficha local e todo o estado salvo associado a ela. */
export async function deleteCharacter(characterId: string): Promise<void> {
  const database = await openDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, "readwrite");
    transaction.objectStore(storeName).delete(characterId);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });

  database.close();
}
