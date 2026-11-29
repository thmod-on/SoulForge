import { beforeEach, describe, expect, it, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { demoCharacter } from "../../domain/demoCharacter";
import { loadCharacter, saveCharacter } from "../../storage/characterRepository";

const coordinator = vi.hoisted(() => ({
  deleteCloudAccount: vi.fn(),
  dismissSessionExpiredNotice: vi.fn(),
  getSyncViewModel: vi.fn(),
  grantPrivateAccess: vi.fn(),
  initializeSyncCoordinator: vi.fn(),
  markForSync: vi.fn(),
  mountGoogleSignIn: vi.fn(),
  queueLocalSnapshot: vi.fn(),
  refreshAccessGrants: vi.fn(),
  removeCloudAccount: vi.fn(),
  resolveConflict: vi.fn(),
  revokePrivateAccess: vi.fn(),
  runSync: vi.fn(),
  signOut: vi.fn()
}));

vi.mock("../../sync/syncCoordinator", () => coordinator);

import { handleCloudAction, persistReconciledCharacter } from "./cloudIntegration";

beforeEach(() => {
  vi.resetAllMocks();
});

describe("cloud account actions", () => {
  it("does not disconnect when the preservation explanation is cancelled", () => {
    const confirm = vi.fn(() => false);
    vi.stubGlobal("window", { confirm });

    expect(handleCloudAction(targetFor("cloud-sign-out"))).toBe(true);
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("alterações locais continuarão neste dispositivo"));
    expect(coordinator.signOut).not.toHaveBeenCalled();
  });

  it("disconnects only after confirmation and can dismiss the global notice", () => {
    vi.stubGlobal("window", { confirm: vi.fn(() => true) });
    handleCloudAction(targetFor("cloud-sign-out"));
    handleCloudAction(targetFor("continue-cloud-offline"));
    expect(coordinator.signOut).toHaveBeenCalledOnce();
    expect(coordinator.dismissSessionExpiredNotice).toHaveBeenCalledOnce();
  });
});

it("salva o máximo calculado localmente e sincroniza somente a mudança real de marcas", async () => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  const original = { ...demoCharacter, id: "armor-reconciliation", resources: [{ id: "armor-slots", label: "Armadura", tone: "focus" as const, value: 4, baseMax: 6, max: 6 }] };
  await saveCharacter(original);
  const cached = { ...original, resources: [{ ...original.resources[0], baseMax: 5, max: 5 }] };
  await persistReconciledCharacter(original, cached);
  expect(coordinator.markForSync).not.toHaveBeenCalled();
  expect((await loadCharacter(original.id))?.resources[0]).toMatchObject({ value: 4, max: 5 });

  const clamped = { ...cached, resources: [{ ...cached.resources[0], value: 3, baseMax: 3, max: 3 }] };
  await persistReconciledCharacter(original, clamped);
  expect(coordinator.markForSync).not.toHaveBeenCalled();
  await persistReconciledCharacter(cached, clamped);
  await persistReconciledCharacter(cached, clamped);
  expect(coordinator.markForSync).toHaveBeenCalledExactlyOnceWith("character", clamped.id, clamped);
  expect((await loadCharacter(clamped.id))?.resources[0]).toMatchObject({ value: 3, max: 3 });
});

function targetFor(action: string): HTMLElement {
  return { closest: (selector: string) => selector.includes(`data-action=\"${action}\"`) ? {} : null } as unknown as HTMLElement;
}
