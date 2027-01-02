import assert from "node:assert/strict";
import { test } from "node:test";
import { checksum, objectKey, planPackPublication, publishPackBatch } from "./pack-library-publication.mjs";
import { validateOfficialItemProfiles } from "./validate-official-item-profiles.ts";

test("exige perfis de arma e armadura válidos na publicação de itens oficiais", () => {
  const weapon = { type: "item", name: "Arma de teste", category: "arma",
    weaponProfile: { category: "primaria", attackTrait: "dex", range: "muito-longe", damage: "d10+3", damageType: "magico", burden: 2 } };
  const armor = { type: "item", name: "Armadura de teste", category: "armadura",
    armorProfile: { armor: 2, minorThreshold: 5, majorThreshold: 10 } };
  assert.doesNotThrow(() => validateOfficialItemProfiles([weapon, armor]));
  assert.throws(() => validateOfficialItemProfiles([{ ...weapon, weaponProfile: { ...weapon.weaponProfile, attackTrait: "agi" } }]), /perfil de arma inválido/);
  assert.throws(() => validateOfficialItemProfiles([{ ...weapon, weaponProfile: undefined }]), /perfil de arma inválido/);
  assert.throws(() => validateOfficialItemProfiles([{ ...armor, armorProfile: { ...armor.armorProfile, majorThreshold: 4 } }]), /perfil de armadura inválido/);
});

function bundle(id, version, body = version) {
  const bytes = Buffer.from(body);
  return { bytes, entry: { id, version, checksum: checksum(bytes) } };
}

const previous = bundle("core", "1.0.0-local");
const unrelated = bundle("items", "1.0.0-local");
const core = bundle("core", "2.0.0-local");
const hope = bundle("hope", "2.0.1-local");
const catalog = { packs: [previous.entry, unrelated.entry] };
const original = Buffer.from(JSON.stringify(catalog));

function storage(failure) {
  const objects = new Map([["catalog.json", original]]);
  const writes = [];
  return { objects, writes, get: async (key) => objects.get(key), put: async (key, bytes) => {
    if (key === failure) throw new Error("falha do bucket");
    writes.push(key);
    objects.set(key, bytes);
  } };
}

test("publica lote parcial, verifica arquivos e torna a repetição uma operação sem escritas", async () => {
  const target = storage();
  const plan = planPackPublication(catalog, [core, hope]);
  assert.deepEqual(await publishPackBatch(target, original, plan, { dryRun: true }), [objectKey(core.entry), objectKey(hope.entry)]);
  assert.deepEqual(target.writes, []);
  await publishPackBatch(target, original, plan);
  assert.deepEqual(target.writes, [objectKey(core.entry), objectKey(hope.entry), "catalog.json"]);
  const published = target.objects.get("catalog.json");
  const next = JSON.parse(published);
  assert.deepEqual(next.packs, [core.entry, unrelated.entry, hope.entry]);
  const repeated = planPackPublication(next, [core, hope]);
  assert.equal(repeated.identical.length, 2);
  await publishPackBatch(target, published, repeated);
  assert.equal(target.writes.length, 3);
});

test("rejeita versão reutilizada, downgrade e objeto divergente", async () => {
  assert.throws(() => planPackPublication(catalog, [bundle("core", previous.entry.version, "outro")]), /versão nova/);
  assert.throws(() => planPackPublication(catalog, [bundle("core", "0.9.0-local")]), /versão nova/);
  const target = storage();
  target.objects.set(objectKey(core.entry), Buffer.from("conteúdo diferente"));
  await assert.rejects(publishPackBatch(target, original, planPackPublication(catalog, [core])), /outro conteúdo/);
  assert.deepEqual(target.writes, []);
});

test("preserva catálogo anterior em caso de falha no segundo envio", async () => {
  const target = storage(objectKey(hope.entry));
  await assert.rejects(publishPackBatch(target, original, planPackPublication(catalog, [core, hope])), /falha do bucket/);
  assert.equal(target.objects.get("catalog.json"), original);
});
