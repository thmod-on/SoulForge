import { mkdtemp, readFile, readdir, rmdir, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { parseArgs } from "node:util";
import { validatePackBundle } from "../src/features/packs/packValidation.ts";
import { comparePackVersions } from "../src/features/packs/packVersion.ts";
import { checksum, planPackPublication, publishPackBatch } from "./pack-library-publication.mjs";
import { validateOfficialItemProfiles } from "./validate-official-item-profiles.ts";

const { values } = parseArgs({ options: {
  "dry-run": { type: "boolean" },
  pack: { type: "string", multiple: true },
  "app-version": { type: "string" }
} });
const sourceDirectory = resolve(process.env.SOULFORGE_PACK_SOURCE ?? "local-packs/imports");
const releasePath = resolve(process.env.SOULFORGE_PACK_RELEASE ?? "local-packs/library-release.json");
const bucket = process.env.SOULFORGE_PACK_BUCKET ?? "soulforge-pack-library";
const production = process.env.SOULFORGE_PRODUCTION_URL ?? "https://soulforge.guitojoker-cloudflare.workers.dev/";
const wrangler = join(dirname(createRequire(import.meta.url).resolve("wrangler/package.json")), "bin", "wrangler.js");
const release = JSON.parse(await readFile(releasePath, "utf8"));

if (release.assetDeclaration !== "original-or-licensed" || !release.changes || typeof release.changes !== "object") {
  throw new Error("O release precisa declarar assetDeclaration: 'original-or-licensed' e uma nota por Pack.");
}
const requested = new Set(values.pack ?? []);
const bundles = [];
for (const name of (await readdir(sourceDirectory)).filter((name) => name.endsWith(".soulforge-pack.json")).sort()) {
  const bytes = await readFile(join(sourceDirectory, name));
  const input = JSON.parse(bytes.toString("utf8").replace(/^\uFEFF/, ""));
  if (requested.size && !requested.has(input?.manifest?.id)) continue;
  const { manifest, definitions } = validatePackBundle(input);
  if (["pack.local.core-items", "pack.local.hope-and-fear-items"].includes(manifest.id)) validateOfficialItemProfiles(definitions);
  const safeKey = (value) => /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(value);
  if (!safeKey(manifest.id) || !safeKey(manifest.version) || comparePackVersions(manifest.version, manifest.version) !== 0 || !(manifest.source || input.manifest.sources?.length) || manifest.distribution !== "private-local-only") {
    throw new Error(`${name} não atende ao contrato da Biblioteca privada.`);
  }
  const changes = release.changes[manifest.id];
  if (typeof changes !== "string" || !changes.trim()) throw new Error(`Falta uma nota de atualização para ${manifest.id}.`);
  bundles.push({ bytes, entry: { id: manifest.id, name: manifest.name, version: manifest.version, checksum: checksum(bytes), changes, definitionCount: definitions.length } });
}
if (!bundles.length || [...requested].some((id) => !bundles.some(({ entry }) => entry.id === id))) throw new Error("O lote está vazio ou contém um ID sem arquivo local.");

const storage = { get: getRemote, put: putRemote };
const original = await storage.get("catalog.json");
if (!original) throw new Error("Catálogo remoto ausente. Confirme o bucket antes de publicar.");
const current = JSON.parse(original.toString("utf8"));
if (current.format !== "soulforge-private-library-v1" || !Array.isArray(current.packs) || !current.packs.length || new Set(current.packs.map(({ id }) => id)).size !== current.packs.length) throw new Error("Catálogo remoto inválido.");
const planned = planPackPublication(current, bundles);
const uploads = await publishPackBatch(storage, original, planned, { dryRun: true });
console.log(JSON.stringify({ bucket, changed: planned.changed.map(({ entry }) => entry), identical: planned.identical.map(({ id }) => id), uploads }, null, 2));
if (!values["dry-run"] && planned.changed.length) {
  const version = values["app-version"];
  if (!version || !await hasProductionVersion(version)) throw new Error("A versão compatível ainda não foi confirmada em produção. Informe --app-version após o deploy.");
  await publishPackBatch(storage, original, planned);
  console.log("Biblioteca privada publicada e conferida.");
}

async function hasProductionVersion(version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) return false;
  const url = new URL(production);
  url.searchParams.set("pack-release", Date.now().toString());
  const page = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!page.ok) return false;
  const asset = /<script[^>]+src=["'](\/assets\/[^"']+\.js)["']/i.exec(await page.text())?.[1];
  if (!asset) return false;
  const bundle = await fetch(new URL(asset, url), { signal: AbortSignal.timeout(15000) });
  const source = bundle.ok ? await bundle.text() : "";
  return ["`", '"', "'"].some((quote) => source.includes(`version:${quote}${version}${quote}`));
}

async function getRemote(key) {
  const result = await run(["r2", "object", "get", `${bucket}/${key}`, "--remote", "--pipe"]);
  if (result.code === 0) return result.stdout;
  if (result.stderr.includes("The specified key does not exist.")) return undefined;
  throw new Error(`Não foi possível ler ${key}: ${result.stderr.trim()}`);
}

async function putRemote(key, bytes) {
  const directory = await mkdtemp(join(tmpdir(), "soulforge-pack-library-"));
  const path = join(directory, "upload.json");
  try {
    await writeFile(path, bytes, { flag: "wx" });
    const result = await run(["r2", "object", "put", `${bucket}/${key}`, "--file", path, "--content-type", "application/json", "--remote"]);
    if (result.code !== 0) throw new Error(`Não foi possível enviar ${key}: ${result.stderr.trim()}`);
  } finally {
    await unlink(path).catch((error) => { if (error.code !== "ENOENT") throw error; });
    await rmdir(directory);
  }
}

function run(args) {
  return new Promise((accept, reject) => {
    const child = spawn(process.execPath, [wrangler, ...args], { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    const stdout = [], stderr = [];
    child.stdout.on("data", (chunk) => stdout.push(chunk));
    child.stderr.on("data", (chunk) => stderr.push(chunk));
    child.on("error", reject);
    child.on("close", (code) => accept({ code, stdout: Buffer.concat(stdout), stderr: Buffer.concat(stderr).toString("utf8") }));
  });
}
