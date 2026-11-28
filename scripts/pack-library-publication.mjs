import { createHash } from "node:crypto";
import { comparePackVersions } from "../src/features/packs/packVersion.ts";

export const checksum = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const objectKey = (entry) => `packs/${entry.id}/${entry.version}.soulforge-pack.json`;

export function planPackPublication(catalog, bundles) {
  const published = new Map(catalog.packs.map((entry) => [entry.id, entry]));
  const selected = new Set();
  const changed = [], identical = [];
  for (const bundle of bundles) {
    const { entry } = bundle;
    if (selected.has(entry.id)) throw new Error(`Pack repetido: ${entry.id}.`);
    selected.add(entry.id);
    const previous = published.get(entry.id);
    if (previous?.version === entry.version && previous.checksum === entry.checksum) {
      identical.push(entry);
      continue;
    }
    if (previous && comparePackVersions(entry.version, previous.version) !== 1) {
      throw new Error(`${entry.id}: publique uma versão nova, superior a ${previous.version}.`);
    }
    published.set(entry.id, entry);
    changed.push(bundle);
  }
  return { changed, identical, packs: [...published.values()] };
}

/** Prepara/verifica todos os objetos antes de trocar o único catálogo ativo. */
export async function publishPackBatch(storage, original, planned, { dryRun = false, now = new Date() } = {}) {
  const pending = [];
  for (const bundle of planned.changed) {
    const key = objectKey(bundle.entry);
    const remote = await storage.get(key);
    if (remote && checksum(remote) !== bundle.entry.checksum) throw new Error(`Objeto já existente com outro conteúdo: ${key}.`);
    if (!remote) pending.push(bundle);
  }
  if (dryRun || !planned.changed.length) return pending.map(({ entry }) => objectKey(entry));
  for (const { entry, bytes } of pending) await storage.put(objectKey(entry), bytes);
  for (const { entry } of planned.changed) {
    const remote = await storage.get(objectKey(entry));
    if (!remote || checksum(remote) !== entry.checksum) throw new Error(`Verificação do envio falhou para ${entry.id}.`);
  }
  const current = await storage.get("catalog.json");
  if (!current || checksum(current) !== checksum(original)) throw new Error("O catálogo mudou durante a publicação. Refazer o dry-run.");
  const catalog = { format: "soulforge-private-library-v1", publishedAt: now.toISOString(), packs: planned.packs };
  const bytes = Buffer.from(JSON.stringify(catalog, null, 2) + "\n");
  await storage.put("catalog.json", bytes);
  const published = await storage.get("catalog.json");
  if (!published || checksum(published) !== checksum(bytes)) throw new Error("Não foi possível confirmar o catálogo após o envio.");
  return pending.map(({ entry }) => objectKey(entry));
}
