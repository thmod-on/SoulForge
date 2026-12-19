import type { Character, Definition, GameMarkerDefinition } from "../../domain/types";
import { deleteCharacter, listCharacters, loadCharacter, saveCharacter, saveCharacterIfUnchanged } from "../../storage/characterRepository";
import { getArmorResource } from "../inventory/combatModifiers";
import { deleteDefinitionOverride, deleteCustomDefinition, loadCardMarkerOverrides, loadDefinitionOverrides, loadCustomDefinitions, putDefinitionOverride, saveCardMarkerOverride, saveCustomDefinition, type CardMarkerOverride, type DefinitionOverride } from "../../storage/compendiumRepository";
import { loadLocalDataSnapshot } from "../../storage/localDataRepository";
import { dismissSessionExpiredNotice, getSyncViewModel, grantPrivateAccess, initializeSyncCoordinator, markForSync, mountGoogleSignIn, queueLocalSnapshot, refreshAccessGrants, removeCloudAccount, resolveConflict, revokePrivateAccess, runSync, signOut } from "../../sync/syncCoordinator";

export { getSyncViewModel, mountGoogleSignIn, queueLocalSnapshot };
export { mountCloudSignInIfPresent, renderCloudSessionNotice, updateCloudSessionNotice } from "./renderCloudSessionNotice";

export async function saveSyncedCharacter(character: Character, onSyncError?: () => void): Promise<void> {
  await saveCharacter(character);
  await markCharacterForSync(character, onSyncError);
}

/** Só enfileira a alteração quando a revisão local esperada foi efetivamente gravada. */
export async function saveSyncedCharacterIfUnchanged(previous: Character, character: Character, onSyncError?: () => void): Promise<boolean> {
  if (previous.id !== character.id || !await saveCharacterIfUnchanged(previous, character)) return false;
  await markCharacterForSync(character, onSyncError);
  return true;
}

async function markCharacterForSync(character: Character, onSyncError?: () => void): Promise<void> {
  try {
    await markForSync("character", character.id, character);
  } catch (error) {
    if (!onSyncError) throw error;
    onSyncError();
  }
}

export async function persistReconciledCharacter(previous: Character, character: Character): Promise<void> {
  if (!await saveCharacterIfUnchanged(previous, character)) return;
  const armor = getArmorResource(character);
  const previousArmor = getArmorResource(previous);
  const withoutArmorProjectionChange = armor && previousArmor && armor.id === previousArmor.id
    ? { ...character, resources: character.resources.map((resource) => resource === armor ? {
      ...resource, baseMax: previousArmor.baseMax, max: previousArmor.max,
      value: character.inventory.armorTracking ? previousArmor.value : resource.value
    } : resource) }
    : character;
  if (JSON.stringify(withoutArmorProjectionChange) !== JSON.stringify(previous)) {
    await markForSync("character", character.id, character);
  }
}

export async function deleteSyncedCharacter(id: string): Promise<void> {
  await deleteCharacter(id);
  await markForSync("character", id, undefined, true);
}

export async function saveSyncedDefinition(definition: Definition): Promise<void> {
  await saveCustomDefinition(definition);
  if (definition.packId === "local") await markForSync("definition", definition.id, definition);
}

export async function deleteSyncedDefinition(id: string): Promise<void> {
  await deleteCustomDefinition(id);
  await markForSync("definition", id, undefined, true);
}

export async function saveSyncedCardMarkerOverride(definitionId: string, gameMarkers: GameMarkerDefinition[]): Promise<void> {
  await saveCardMarkerOverride(definitionId, gameMarkers);
  await markForSync("override", `card-marker:${definitionId}`, { id: `card-marker:${definitionId}`, kind: "card-marker", definitionId, gameMarkers } satisfies CardMarkerOverride);
}

export async function saveSyncedDefinitionOverride(override: DefinitionOverride): Promise<void> {
  await putDefinitionOverride(override);
  await markForSync("override", override.id, override);
}

export async function deleteSyncedDefinitionOverride(id: string): Promise<void> {
  await deleteDefinitionOverride(id);
  await markForSync("override", id, undefined, true);
}

export function handleCloudAction(target: HTMLElement): boolean {
  if (target.closest('[data-action="sync-now"]')) void runSync();
  else if (target.closest('[data-action="cloud-sign-out"]')) {
    const confirmed = window.confirm("Desconectar a conta deste dispositivo? Seus personagens e alterações locais continuarão neste dispositivo, e os dados já enviados à nuvem não serão excluídos.");
    if (confirmed) void signOut();
  } else if (target.closest('[data-action="continue-cloud-offline"]')) {
    dismissSessionExpiredNotice();
  } else if (target.closest('[data-action="delete-cloud-account"]')) {
    if (window.confirm("Excluir permanentemente todas as fichas, criações e imagens da nuvem? Os dados deste dispositivo serão preservados.")) void removeCloudAccount();
  } else if (target.closest('[data-action="refresh-private-access"]')) {
    void refreshAccessGrants();
  } else if (target.closest('[data-action="grant-private-access"]')) {
    const input = document.querySelector<HTMLInputElement>("[data-private-access-email]");
    if (!input) return true;
    void grantPrivateAccess(input.value).then(() => { input.value = ""; }).catch(() => undefined);
  } else {
    const revoke = target.closest<HTMLElement>("[data-action='revoke-private-access']");
    if (revoke?.dataset.email) {
      if (window.confirm(`Revogar o acesso de ${revoke.dataset.email}? A pessoa precisará de uma nova autorização para entrar novamente.`)) void revokePrivateAccess(revoke.dataset.email).catch(() => undefined);
      return true;
    }
    const button = target.closest<HTMLElement>("[data-sync-conflict]");
    const key = button?.dataset.syncConflict;
    const choice = button?.dataset.syncChoice;
    if (!key || (choice !== "local" && choice !== "remote" && choice !== "copy")) return false;
    void resolveConflict(key, choice);
  }
  return true;
}

export async function initializeCloudIntegration(options: { afterRemoteChange(): Promise<void>; afterAuthenticated?(): Promise<void>; afterSessionRevalidated?(trigger: "foreground" | "online"): Promise<void>; stateChanged(): void }): Promise<void> {
  await initializeSyncCoordinator({
    snapshot: async () => {
      const snapshot = await loadLocalDataSnapshot();
      return { characters: snapshot.characters, definitions: snapshot.definitions.filter((definition) => definition.packId === "local"), overrides: snapshot.overrides };
    },
    saveCharacter,
    deleteCharacter,
    saveDefinition: saveCustomDefinition,
    deleteDefinition: deleteCustomDefinition,
    saveOverride: putDefinitionOverride,
    deleteOverride: deleteDefinitionOverride,
    afterRemoteChange: options.afterRemoteChange,
    afterAuthenticated: options.afterAuthenticated,
    afterSessionRevalidated: options.afterSessionRevalidated,
    stateChanged: options.stateChanged
  });
}

export async function refreshCloudAppliedState(activeCharacterId: string | undefined, refreshCatalog: () => Promise<void>): Promise<{ characters: Character[]; character?: Character }> {
  await refreshCatalog();
  return { characters: await listCharacters(), character: activeCharacterId ? await loadCharacter(activeCharacterId) : undefined };
}

export { deleteCharacter as deleteLocalCharacter, saveCharacter as saveLocalCharacter };
export { deleteCustomDefinition as deleteLocalDefinition, loadCardMarkerOverrides, loadDefinitionOverrides, loadCustomDefinitions, putDefinitionOverride, saveCustomDefinition as saveLocalDefinition };
