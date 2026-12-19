import { describe, expect, it } from "vitest";
import { demoCharacter } from "../domain/demoCharacter";
import type { SyncEnvelope } from "../sync/types";
import { loadCharacter } from "./characterRepository";
import { applyRemoteSyncPage, beginSyncSnapshot, commitSyncSnapshot, loadSyncCursor, stageSyncSnapshot } from "./syncRepository";

const activeBeastform = { featureId: "feature.test.shape", formId: "shape.test" };

function createPage(name: string): SyncEnvelope[] {
  const malformedId = `${name}.malformed`;
  const validId = `${name}.valid`;
  const header = { type: "character", revision: 1, updatedAt: "2026-12-16T00:00:00.000Z" } as const;
  return [
    { ...header, id: malformedId, payload: { ...demoCharacter, id: malformedId, activeBeastform, resources: [null] } },
    { ...header, id: validId, payload: { ...demoCharacter, id: validId, activeBeastform } }
  ];
}

describe("sincronização de Forma Bestial", () => {
  it("aplica os outros envelopes e grava o cursor de uma página mesmo com trilha malformada", async () => {
    const page = createPage("beastform.incremental");
    await expect(applyRemoteSyncPage(page, 31)).resolves.toEqual({ changed: true });
    expect(await loadSyncCursor()).toBe(31);
    expect(await loadCharacter(page[1].id)).toMatchObject({ activeBeastform });
  });

  it("aplica os outros envelopes e grava o cursor de um snapshot mesmo com trilha malformada", async () => {
    const page = createPage("beastform.snapshot");
    await beginSyncSnapshot("snapshot.beastform", 53);
    await stageSyncSnapshot(page);
    await expect(commitSyncSnapshot(53)).resolves.toEqual({ changed: true });
    expect(await loadSyncCursor()).toBe(53);
    expect(await loadCharacter(page[1].id)).toMatchObject({ activeBeastform });
  });

  it("persiste as escolhas de composição de um envelope mesmo sem o Pack", async () => {
    const id = "beastform.incremental.composition";
    const composed = { ...activeBeastform, composition: {
      baseFormIds: ["shape.one", "shape.two"],
      advantageIds: ["shape.one:chase", "shape.one:explore", "shape.two:swim", "shape.two:bypass"],
      featureIds: ["shape.one:track", "shape.two:dive"]
    } };
    await expect(applyRemoteSyncPage([{
      type: "character", id, revision: 1, updatedAt: "2026-12-17T00:00:00.000Z",
      payload: { ...demoCharacter, id, activeBeastform: composed }
    }], 54)).resolves.toEqual({ changed: true });
    expect((await loadCharacter(id))?.activeBeastform).toEqual(composed);
    expect(await loadSyncCursor()).toBe(54);
  });
});
