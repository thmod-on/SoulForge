import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const manifestPath = path.join(root, "src/content/cardArtworkManifest.json");
const verifiedIdsPath = path.join(root, "scripts/card-artwork-verified-ids.json");
const runtimePath = path.join(root, "src/content/cardArtwork.generated.ts");
const imagePathPattern = /^assets\/cards\/[a-z0-9-]+\/[a-z0-9-]+\.(?:webp|jpe?g|png)$/;
const imageMimeTypes = { ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png" };

function imageInfo(bytes) {
  if (bytes.length >= 30 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
    const chunk = bytes.toString("ascii", 12, 16);
    if (chunk === "VP8X") return { mimeType: "image/webp", width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
    if (chunk === "VP8L") {
      const value = bytes.readUInt32LE(21);
      return { mimeType: "image/webp", width: (value & 0x3fff) + 1, height: ((value >>> 14) & 0x3fff) + 1 };
    }
    if (chunk === "VP8 ") return { mimeType: "image/webp", width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  if (bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) {
    return { mimeType: "image/png", width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    for (let offset = 2; offset + 9 < bytes.length;) {
      if (bytes[offset] !== 0xff) { offset += 1; continue; }
      const marker = bytes[offset + 1];
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) { offset += 2; continue; }
      const length = bytes.readUInt16BE(offset + 2);
      if (length < 2 || offset + 2 + length > bytes.length) break;
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        return { mimeType: "image/jpeg", width: bytes.readUInt16BE(offset + 7), height: bytes.readUInt16BE(offset + 5) };
      }
      offset += 2 + length;
    }
  }
  return undefined;
}

export function validateCardArtworkManifest(manifest, { publicRoot, sourceRoot, verifiedIds }) {
  const errors = [];
  if (manifest?.schemaVersion !== 1 || !Array.isArray(manifest.artworks)) return ["Formato do manifesto inválido."];
  const ids = new Set();
  const paths = new Map();
  const hashes = new Map();
  if (manifest.artworks.length > 40 && manifest.artworks.some((entry) => entry.legacyShared)) {
    errors.push("Mais de 40 artes exigem miniaturas distintas antes da incorporação.");
  }
  const checkAsset = (asset, role, cardId, legacyShared) => {
    if (!asset || typeof asset !== "object" || typeof asset.path !== "string" || !imagePathPattern.test(asset.path)) {
      errors.push(`${cardId}: caminho de ${role} inválido.`);
      return;
    }
    const previousPath = paths.get(asset.path);
    if (previousPath && previousPath !== cardId) errors.push(`${cardId}: arquivo duplicado com ${previousPath}.`);
    paths.set(asset.path, cardId);
    const extension = path.extname(asset.path);
    if (asset.mimeType !== imageMimeTypes[extension]) errors.push(`${cardId}: MIME declarado inválido em ${role}.`);
    if (!Number.isInteger(asset.bytes) || asset.bytes < 1 || !/^[0-9a-f]{64}$/.test(asset.sha256 ?? "")) {
      errors.push(`${cardId}: tamanho ou SHA-256 inválido em ${role}.`);
    }
    if (!Number.isInteger(asset.width) || !Number.isInteger(asset.height) || asset.width < 1 || asset.height < 1) {
      errors.push(`${cardId}: dimensões declaradas inválidas em ${role}.`);
    }
    const file = path.join(publicRoot, ...asset.path.split("/"));
    if (!fs.existsSync(file)) { errors.push(`${cardId}: arquivo ausente em ${role}: ${asset.path}.`); return; }
    const bytes = fs.readFileSync(file);
    const actual = imageInfo(bytes);
    if (!actual || actual.mimeType !== asset.mimeType || actual.width !== asset.width || actual.height !== asset.height) {
      errors.push(`${cardId}: formato ou dimensões divergentes em ${role}.`);
    }
    if (bytes.length !== asset.bytes) errors.push(`${cardId}: peso divergente em ${role}.`);
    const hash = createHash("sha256").update(bytes).digest("hex");
    if (hash !== asset.sha256) errors.push(`${cardId}: SHA-256 divergente em ${role}.`);
    const previousHash = hashes.get(hash);
    if (previousHash && previousHash !== cardId) errors.push(`${cardId}: conteúdo duplicado com ${previousHash}.`);
    hashes.set(hash, cardId);
    const largestSide = Math.max(actual?.width ?? 0, actual?.height ?? 0);
    if (role === "detalhe" && (largestSide < 768 || largestSide > 960 || bytes.length > 220 * 1024)) {
      errors.push(`${cardId}: detalhe acima dos limites ou fora da faixa de dimensões.`);
    }
    if (role === "miniatura" && !legacyShared && (largestSide > 384 || bytes.length > 70 * 1024)) {
      errors.push(`${cardId}: miniatura acima dos limites.`);
    }
  };
  for (const entry of manifest.artworks) {
    const id = entry?.cardId;
    if (typeof id !== "string" || !/^card\.[a-z0-9.-]+$/.test(id)) { errors.push("ID de carta inválido."); continue; }
    if (ids.has(id)) errors.push(`${id}: ID duplicado.`);
    ids.add(id);
    if (!verifiedIds.has(id)) errors.push(`${id}: ID não consta da lista conferida.`);
    if (entry.origin !== "original-soulforge" || entry.distribution !== "soulforge-public" || entry.authorization !== "approved-for-soulforge") {
      errors.push(`${id}: origem ou autorização ausente.`);
    }
    if (typeof entry.sourceRecord !== "string" || !/^(?:docs\/[A-Za-z0-9/_-]+\.md|CHANGELOG\.md#[A-Za-z0-9.-]+)$/.test(entry.sourceRecord)) {
      errors.push(`${id}: referência de origem inválida.`);
    } else {
      const sourceFile = path.join(sourceRoot, entry.sourceRecord.split("#")[0]);
      if (!fs.existsSync(sourceFile)) errors.push(`${id}: referência de origem ausente.`);
      else if (entry.sourceRecord.startsWith("docs/") && !fs.readFileSync(sourceFile, "utf8").includes(id)) {
        errors.push(`${id}: ID ausente do registro de origem.`);
      }
    }
    if (entry.revision !== undefined && (typeof entry.revision !== "string" || !/^[A-Za-z0-9-]+$/.test(entry.revision))) {
      errors.push(`${id}: revisão de URL inválida.`);
    }
    if (typeof entry.legacyShared !== "boolean") errors.push(`${id}: indicador de representação legada ausente.`);
    if (entry.legacyShared && entry.thumbnail?.path !== entry.detail?.path) errors.push(`${id}: representação legada deve usar o mesmo arquivo.`);
    if (!entry.legacyShared && entry.thumbnail?.path === entry.detail?.path) errors.push(`${id}: miniatura e detalhe precisam ser distintos.`);
    checkAsset(entry.detail, "detalhe", id, entry.legacyShared);
    checkAsset(entry.thumbnail, "miniatura", id, entry.legacyShared);
  }
  return errors;
}

export function renderCardArtworkRuntime(manifest) {
  const lines = manifest.artworks.map(({ cardId, thumbnail, detail, revision }) =>
    `  ${JSON.stringify(cardId)}: { thumbnail: ${JSON.stringify(thumbnail.path)}, detail: ${JSON.stringify(detail.path)}${revision ? `, revision: ${JSON.stringify(revision)}` : ""} }`);
  return `/** Gerado por scripts/check-card-artwork.mjs; edite cardArtworkManifest.json. */\nexport const cardArtworkById: Readonly<Record<string, { thumbnail: string; detail: string; revision?: string }>> = {\n${lines.join(",\n")}\n};\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const verifiedIdList = JSON.parse(fs.readFileSync(verifiedIdsPath, "utf8"));
  const verifiedIds = new Set(verifiedIdList);
  const errors = validateCardArtworkManifest(manifest, { publicRoot: path.join(root, "public"), sourceRoot: root, verifiedIds });
  if (verifiedIdList.length !== verifiedIds.size || verifiedIdList.some((id) => typeof id !== "string" || !/^card\.[a-z0-9.-]+$/.test(id))) {
    errors.push("Lista de IDs conferidos inválida ou duplicada.");
  }
  const privatePackNames = ["daggerheart-core-domains-and-cards", "daggerheart-hope-and-fear-domains-and-cards"];
  const privatePackPaths = privatePackNames.map((name) => path.join(root, "local-packs/imports", `${name}.soulforge-pack.json`));
  if (privatePackPaths.every((file) => fs.existsSync(file))) {
    const privateIds = new Set(privatePackPaths.flatMap((file) => JSON.parse(fs.readFileSync(file, "utf8")).definitions.filter((definition) => definition.type === "card").map((definition) => definition.id)));
    for (const id of verifiedIds) if (!privateIds.has(id)) errors.push(`${id}: ID não existe nos Packs privados conferidos.`);
  }
  if (errors.length) {
    console.error("Manifesto de artes inválido:\n- " + errors.join("\n- "));
    process.exitCode = 1;
  } else {
    const expected = renderCardArtworkRuntime(manifest);
    if (process.argv.includes("--write-runtime")) {
      fs.writeFileSync(runtimePath, expected);
      console.log(`Índice de execução gerado para ${manifest.artworks.length} cartas.`);
    } else if (!fs.existsSync(runtimePath) || fs.readFileSync(runtimePath, "utf8") !== expected) {
      console.error("Índice de execução desatualizado; rode pnpm run artwork:manifest:generate.");
      process.exitCode = 1;
    } else {
      const assetPaths = new Set(manifest.artworks.flatMap((entry) => [entry.thumbnail.path, entry.detail.path]));
      const totalBytes = [...assetPaths].reduce((sum, assetPath) => sum + fs.statSync(path.join(root, "public", ...assetPath.split("/"))).size, 0);
      console.log(`Manifesto validado: ${manifest.artworks.length} cartas, ${assetPaths.size} arquivos, ${totalBytes} bytes de arte.`);
    }
  }
}
