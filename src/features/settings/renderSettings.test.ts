// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import type { PackBundle } from "../../domain/types";
import { renderSettings } from "./renderSettings";
import { getSettingsTab, handleSettingsKeydown, handleSettingsTab, mountSettings, updateSettingsSurface } from "./settingsSurface";

describe("renderSettings", () => {
  it("permite administrar dados locais sem uma ficha ativa", () => {
    const html = renderSettings({
      appVersion: "0.37.0",
      state: {
        installedPacks: [],
        packImportOpen: false,
        removeAllInstalledPacksOpen: false,
        privateLibrary: { loading: false, bootstrapComplete: false }
      },
      escapeHtml: (value) => value,
      getPackDisplayName: (packId) => packId,
      getPackDisplayDescription: () => "",
      sync: { session: { authenticated: false }, status: "local-only", conflicts: [], syncEnabled: false, pendingChanges: 0, sessionNoticeDismissed: false }
    });

    expect(html).toContain('data-action="open-pack-import"');
    expect(html).toContain('class="settings-app-status"');
    expect(html).toContain("Versão");
    expect(html).toContain("Offline/PWA");
    expect(html).toContain('class="installed-pack-list"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain("0 Packs instalados");
    expect(html).toContain("Biblioteca privada");
    expect(html).toContain("conta autorizada");
    expect(html).toContain('data-action="create-full-backup"');
    expect(html).not.toContain('data-action="open-character-import"');
    expect(html).not.toContain('data-action="export-character"');
    expect(html).not.toContain("Aparência");
    expect(html).not.toContain("Regras de Carga");
    expect(html).not.toContain("Progressão");
  });

  it("mostra a administração de acesso somente para a conta administradora", () => {
    const base = {
      appVersion: "0.42.4",
      state: { installedPacks: [], packImportOpen: false, removeAllInstalledPacksOpen: false, privateLibrary: { loading: false, bootstrapComplete: false } },
      escapeHtml: (value: string) => value,
      getPackDisplayName: (packId: string) => packId,
      getPackDisplayDescription: () => ""
    };
    const member = renderSettings({ ...base, sync: { session: { authenticated: true, user: { id: "member", email: "member@example.invalid", name: "Member" } }, status: "synced", conflicts: [], syncEnabled: true, pendingChanges: 0, sessionNoticeDismissed: false } });
    expect(member).not.toContain("Acesso privado");
    expect(member).toContain("Desconectar deste dispositivo");
    expect(member).toContain("única ação desta seção");
    const admin = renderSettings({ ...base, sync: { session: { authenticated: true, isAccessAdmin: true, user: { id: "admin", email: "admin@example.invalid", name: "Admin" } }, status: "synced", conflicts: [], syncEnabled: true, pendingChanges: 0, sessionNoticeDismissed: false, accessGrants: [{ email: "member@example.invalid", createdAt: "2026-10-27T00:00:00.000Z" }] } });
    expect(admin).toContain("Acesso privado");
    expect(admin).toContain('data-action="grant-private-access"');
    expect(admin).toContain("member@example.invalid");
  });

  it("explica a sessão expirada e mantém o caminho de novo login", () => {
    const html = renderSettings({
      appVersion: "0.43.1",
      state: { installedPacks: [], packImportOpen: false, removeAllInstalledPacksOpen: false, privateLibrary: { loading: false, bootstrapComplete: false } },
      escapeHtml: (value) => value,
      getPackDisplayName: (packId) => packId,
      getPackDisplayDescription: () => "",
      sync: { session: { authenticated: false }, status: "session-expired", message: "Sua sessão expirou. 2 alterações continuam salvas neste dispositivo.", conflicts: [], syncEnabled: true, googleClientId: "client", pendingChanges: 2, sessionNoticeDismissed: false }
    });
    expect(html).toContain("Sessão expirada");
    expect(html).toContain("2 alterações continuam salvas");
    expect(html).toContain("data-google-signin");
  });

  it("mostra versões, resultado da consulta e ações por Pack", () => {
    const html = renderSettings({
      appVersion: "0.46.0",
      state: {
        installedPacks: [
          { id: "core", name: "Core", description: "Core", version: "1.0.0-local" },
          { id: "hope", name: "Hope", description: "Hope", version: "1.0.0-local", installationSource: "library" }
        ],
        packImportOpen: false,
        removeAllInstalledPacksOpen: false,
        privateLibrary: {
          loading: false, bootstrapComplete: true, lastCheckedAt: "2026-11-28T12:00:00Z", reviewIds: ["hope"],
          catalog: { format: "soulforge-private-library-v1", publishedAt: "2026-11-28T12:00:00Z", packs: ["core", "hope"].map((id) => ({ id, name: id, version: "2.0.0-local", checksum: "a".repeat(64), changes: "Revisão", definitionCount: 1 })) }
        }
      },
      escapeHtml: (value) => value,
      getPackDisplayName: (packId) => packId,
      getPackDisplayDescription: () => "",
      sync: { session: { authenticated: true, user: { id: "member", email: "member@example.invalid", name: "Member" } }, status: "synced", conflicts: [], syncEnabled: true, pendingChanges: 0, sessionNoticeDismissed: false }
    });
    expect(html).toContain("Verificar agora");
    expect(html).toContain("Última verificação bem-sucedida");
    expect(html).toContain("v1.0.0-local · Arquivo local · Pack local");
    expect(html).toContain("Disponível v2.0.0-local");
    expect(html).toContain('data-pack-id="core">Usar versão da Biblioteca');
    expect(html).toContain("Revisão necessária");
    expect(html).toContain('data-pack-id="hope">Revisar atualização');
    expect(html).toContain("1 para revisar");
    expect(html.match(/data-settings-row="hope"/g)).toHaveLength(1);
  });

  it("navega pelas abas por teclado e lembra a seleção", () => {
    const root = mountFixture();
    const packs = root.querySelector<HTMLButtonElement>("#settings-tab-packs")!;
    packs.focus();
    packs.addEventListener("keydown", handleSettingsKeydown, { once: true });
    packs.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }));
    expect(root.querySelector("#settings-panel-packs")).toHaveProperty("hidden", true);
    expect(document.activeElement?.id).toBe("settings-tab-backup");
    expect(getSettingsTab()).toBe("backup");
    expect(renderFixture({ tab: getSettingsTab() })).toMatch(/id="settings-tab-backup"[^>]*aria-selected="true"/);
    handleSettingsTab(packs);
  });

  it("preserva a lista, o foco e a região aberta durante a consulta e a revisão", () => {
    const root = mountFixture();
    const disclosure = root.querySelector<HTMLDetailsElement>("[data-pack-available]")!;
    disclosure.open = true;
    const action = root.querySelector<HTMLButtonElement>('[data-library-action="review"]')!;
    action.focus();
    updateSettingsSurface(root, renderFixture({ loading: true }), vi.fn());
    expect(document.activeElement).toBe(action);
    expect(disclosure.open).toBe(true);

    const cancel = vi.fn(() => updateSettingsSurface(root, renderFixture(), cancel));
    updateSettingsSurface(root, renderFixture({ review: true }), cancel);
    const dialog = root.querySelector<HTMLDialogElement>("[data-pack-review]")!;
    expect(dialog.open).toBe(true);
    updateSettingsSurface(root, renderFixture({ review: true, error: "Falha temporária" }), cancel);
    expect(dialog.textContent).toContain("Falha temporária");
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    expect(cancel).toHaveBeenCalledOnce();
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(action);

    updateSettingsSurface(root, renderFixture({ review: true }), cancel);
    updateSettingsSurface(root, renderFixture({ updated: true }), cancel);
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(root.querySelector('[data-settings-row="core"]'));
    expect(disclosure.open).toBe(true);
  });

  it("fecha a revisão quando é necessário entrar novamente", () => {
    const root = mountFixture({ review: true });
    expect(root.querySelector("dialog")?.open).toBe(true);
    updateSettingsSurface(root, renderFixture({ review: true, expired: true }), vi.fn(), true);
    expect(root.querySelector("dialog")?.open).toBe(false);
    expect(root.textContent).toContain("Entre novamente para acessar a Biblioteca");
    expect(handleSettingsTab(root.querySelector<HTMLElement>("[data-settings-go]")!)).toBe(true);
    expect(document.activeElement?.id).toBe("settings-tab-cloud");
    handleSettingsTab(root.querySelector<HTMLElement>("#settings-tab-packs")!);
  });
});

function mountFixture(options?: Parameters<typeof renderFixture>[0]) {
  document.body.innerHTML = renderFixture(options);
  mountSettings(document.body, vi.fn());
  return document.body;
}

function renderFixture(options: { tab?: Parameters<typeof renderSettings>[0]["tab"]; review?: boolean; loading?: boolean; error?: string; updated?: boolean; expired?: boolean } = {}) {
  const previous = { id: "core", name: "Core", version: "1.0.0", description: "Core", installationSource: "library" as const };
  const entry = { id: "core", name: "Core", version: "2.0.0", changes: "Revisão", checksum: "a".repeat(64), definitionCount: 1 };
  const bundle: PackBundle = { format: "soulforge-pack-v1", manifest: { ...previous, version: entry.version }, definitions: [] };
  return renderSettings({
    appVersion: "0.47.0", tab: options.tab, escapeHtml: (value) => value, getPackDisplayName: () => "Core", getPackDisplayDescription: () => "Core",
    state: {
      installedPacks: [options.updated ? { ...bundle.manifest, libraryChecksum: entry.checksum } : previous],
      packImportOpen: false, removeAllInstalledPacksOpen: false,
      privateLibrary: {
        catalog: { format: "soulforge-private-library-v1", publishedAt: "2026-11-28", packs: [entry, { ...entry, id: "hope", name: "Hope" }] },
        loading: Boolean(options.loading), bootstrapComplete: true, reviewIds: ["core"], error: options.error,
        pendingUpdate: options.review ? { entry, bundle, previous, impact: { removedDefinitionIds: [], changedDefinitionIds: [], references: [] } } : undefined
      }
    },
    sync: {
      session: options.expired ? { authenticated: false } : { authenticated: true, user: { id: "member", name: "Member", email: "member@example.invalid" } },
      status: options.expired ? "session-expired" : "synced", conflicts: [], syncEnabled: true, pendingChanges: 0, sessionNoticeDismissed: false
    }
  });
}
