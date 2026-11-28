import type { Definition, PackBundle, PackManifest } from "../domain/types";
import { ensureSyncStores } from "./syncRepository";

const databaseName = "soulforge";
const databaseVersion = 6;
const packStoreName = "installedPacks";
const definitionStoreName = "customDefinitions";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, databaseVersion);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("characters")) database.createObjectStore("characters", { keyPath: "id" });
      if (!database.objectStoreNames.contains(definitionStoreName)) database.createObjectStore(definitionStoreName, { keyPath: "id" });
      if (!database.objectStoreNames.contains(packStoreName)) database.createObjectStore(packStoreName, { keyPath: "id" });
      if (!database.objectStoreNames.contains("definitionOverrides")) database.createObjectStore("definitionOverrides", { keyPath: "id" });
      ensureSyncStores(database);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

export async function loadInstalledPacks(): Promise<PackManifest[]> {
  const database = await openDatabase();
  const packs = await new Promise<PackManifest[]>((resolve, reject) => {
    const request = database.transaction(packStoreName, "readonly").objectStore(packStoreName).getAll();
    request.onsuccess = () => resolve(request.result as PackManifest[]);
    request.onerror = () => reject(request.error);
  });
  database.close();
  return packs;
}

export async function installLocalPack(manifest: PackManifest, definitions: Definition[]): Promise<void> {
  await installLocalPacks([{ format: "soulforge-pack-v1", manifest, definitions }]);
}

/** Instala ou atualiza um lote inteiro dentro de uma unica transacao. */
export async function installLocalPacks(packs: PackBundle[]): Promise<void> {
  await installPacks(packs, "local");
}

/** Instala bundles recebidos da biblioteca privada sem misturá-los à autoria local. */
export async function installLibraryPacks(packs: Array<{ bundle: PackBundle; checksum: string; previous?: PackManifest }>): Promise<void> {
  await installPacks(packs.map(({ bundle, checksum }) => ({ ...bundle, manifest: { ...bundle.manifest, installationSource: "library", libraryChecksum: checksum } })), "library", new Map(packs.map(({ bundle, previous }) => [bundle.manifest.id, previous])));
}

async function installPacks(packs: PackBundle[], source: "local" | "library", expected?: Map<string, PackManifest | undefined>): Promise<void> {
  if (!packs.length) return;
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction([packStoreName, definitionStoreName], "readwrite");
      const packsStore = transaction.objectStore(packStoreName);
      const definitionsStore = transaction.objectStore(definitionStoreName);
      const importedPackIds = new Set(packs.map((pack) => pack.manifest.id));
      const incomingIds = new Set(packs.flatMap((pack) => pack.definitions.map((definition) => definition.id)));

      function writePacks(): void {
        packs.forEach((pack) => packsStore.put({ ...pack.manifest, installationSource: source, ...(source === "local" ? { libraryChecksum: undefined } : {}) }));

        const cursorRequest = definitionsStore.openCursor();
        cursorRequest.onsuccess = () => {
          const cursor = cursorRequest.result;
          if (!cursor) return;
          const definition = cursor.value as Definition;
          if (importedPackIds.has(definition.packId) && !incomingIds.has(definition.id)) cursor.delete();
          cursor.continue();
        };
        packs.forEach((pack) => pack.definitions.forEach((definition) => definitionsStore.put(definition)));
      }
      let failure: Error | undefined;
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(failure ?? transaction.error);
      if (!expected) { writePacks(); return; }
      const definitions = packs.flatMap((pack) => pack.definitions);
      if (definitions.length !== incomingIds.size) {
        failure = new Error("O lote contém Definitions com IDs duplicados.");
        transaction.abort();
        return;
      }
      let remaining = packs.length + definitions.length;
      const verify = (matches: boolean) => {
        if (!matches) {
          failure = new Error("O conteúdo instalado mudou ou contém um ID em conflito. Verifique a Biblioteca novamente.");
          transaction.abort();
        } else if (--remaining === 0) writePacks();
      };
      packs.forEach(({ manifest }) => {
        const request = packsStore.get(manifest.id);
        request.onsuccess = () => {
          const current = request.result as PackManifest | undefined;
          const previous = expected.get(manifest.id);
          verify(current?.version === previous?.version && current?.installationSource === previous?.installationSource && current?.libraryChecksum === previous?.libraryChecksum);
        };
      });
      definitions.forEach((definition) => {
        const request = definitionsStore.get(definition.id);
        request.onsuccess = () => verify(!request.result || request.result.packId === definition.packId);
      });
    });
  } finally {
    database.close();
  }
}

export async function removeLocalPack(packId: string): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction([packStoreName, definitionStoreName], "readwrite");
    transaction.objectStore(packStoreName).delete(packId);
    const definitionsStore = transaction.objectStore(definitionStoreName);
    const cursorRequest = definitionsStore.openCursor();
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (!cursor) return;
      const definition = cursor.value as Definition;
      if (definition.packId === packId) cursor.delete();
      cursor.continue();
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
  database.close();
}

/** Remove todos os Packs importados e suas Definitions em uma unica transacao. */
export async function removeAllLocalPacks(): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction([packStoreName, definitionStoreName], "readwrite");
    transaction.objectStore(packStoreName).clear();
    const cursorRequest = transaction.objectStore(definitionStoreName).openCursor();
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (!cursor) return;
      const definition = cursor.value as Definition;
      if (definition.packId !== "local") cursor.delete();
      cursor.continue();
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
  database.close();
}
