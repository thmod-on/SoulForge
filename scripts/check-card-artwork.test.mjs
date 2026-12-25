import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { validateCardArtworkManifest } from "./check-card-artwork.mjs";

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const exampleImage = fs.readFileSync(path.join(root, "public/assets/cards/generic/rune-ward.webp"));

function fixture(context) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "soulforge-artwork-check-"));
  context.after(() => {
    if (!path.resolve(directory).startsWith(path.resolve(os.tmpdir()) + path.sep) || !path.basename(directory).startsWith("soulforge-artwork-check-")) {
      throw new Error("Diretório temporário inesperado.");
    }
    fs.rmSync(directory, { recursive: true, force: true });
  });
  fs.mkdirSync(path.join(directory, "public/assets/cards/generic"), { recursive: true });
  fs.mkdirSync(path.join(directory, "docs"));
  fs.writeFileSync(path.join(directory, "public/assets/cards/generic/example.webp"), exampleImage);
  fs.writeFileSync(path.join(directory, "docs/source.md"), "Arte sintética para card.synthetic.valid.\n");
  const asset = {
    path: "assets/cards/generic/example.webp",
    width: 960,
    height: 960,
    bytes: exampleImage.length,
    mimeType: "image/webp",
    sha256: createHash("sha256").update(exampleImage).digest("hex")
  };
  const entry = {
    cardId: "card.synthetic.valid",
    thumbnail: { ...asset },
    detail: { ...asset },
    legacyShared: true,
    origin: "original-soulforge",
    distribution: "soulforge-public",
    sourceRecord: "docs/source.md",
    authorization: "approved-for-soulforge"
  };
  return { manifest: { schemaVersion: 1, artworks: [entry] }, options: { publicRoot: path.join(directory, "public"), sourceRoot: directory, verifiedIds: new Set([entry.cardId]) } };
}

test("aceita um arquivo legado validado e vinculado a um ID conferido", (context) => {
  const { manifest, options } = fixture(context);
  assert.deepEqual(validateCardArtworkManifest(manifest, options), []);
});

test("rejeita ID desconhecido, repetido e uma coleção acima do estágio atual", (context) => {
  const { manifest, options } = fixture(context);
  manifest.artworks[0].cardId = "card.synthetic.unknown";
  assert.match(validateCardArtworkManifest(manifest, options).join(" "), /não consta da lista conferida/);
  manifest.artworks[0].cardId = "card.synthetic.valid";
  manifest.artworks.push({ ...manifest.artworks[0] });
  assert.match(validateCardArtworkManifest(manifest, options).join(" "), /ID duplicado/);
  manifest.artworks = Array.from({ length: 41 }, (_, index) => ({ ...manifest.artworks[0], cardId: `card.synthetic.${index}` }));
  assert.match(validateCardArtworkManifest(manifest, options).join(" "), /Mais de 40 artes exigem miniaturas distintas/);
});

test("rejeita arquivo ausente, caminho inseguro e MIME incorreto", (context) => {
  const { manifest, options } = fixture(context);
  const entry = manifest.artworks[0];
  entry.detail.path = "assets/cards/generic/missing.webp";
  assert.match(validateCardArtworkManifest(manifest, options).join(" "), /arquivo ausente/);
  entry.detail.path = "../example.webp";
  assert.match(validateCardArtworkManifest(manifest, options).join(" "), /caminho de detalhe inválido/);
  entry.detail.path = entry.thumbnail.path;
  entry.detail.mimeType = "image/jpeg";
  assert.match(validateCardArtworkManifest(manifest, options).join(" "), /MIME declarado inválido/);
});

test("rejeita peso, dimensões e hash diferentes dos bytes reais", (context) => {
  const { manifest, options } = fixture(context);
  const entry = manifest.artworks[0];
  entry.detail.bytes += 1;
  entry.detail.width -= 1;
  entry.detail.sha256 = "0".repeat(64);
  const errors = validateCardArtworkManifest(manifest, options).join(" ");
  assert.match(errors, /peso divergente/);
  assert.match(errors, /dimensões divergentes/);
  assert.match(errors, /SHA-256 divergente/);
});

test("rejeita ausência de origem, autorização e registro de fonte", (context) => {
  const { manifest, options } = fixture(context);
  const entry = manifest.artworks[0];
  entry.authorization = "";
  entry.sourceRecord = "docs/missing.md";
  const errors = validateCardArtworkManifest(manifest, options).join(" ");
  assert.match(errors, /origem ou autorização ausente/);
  assert.match(errors, /referência de origem ausente/);
});
