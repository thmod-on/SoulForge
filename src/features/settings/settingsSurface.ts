import type { SettingsTab } from "./renderSettings";

let selectedTab: SettingsTab = "packs";

export function getSettingsTab(): SettingsTab {
  return selectedTab;
}

export function handleSettingsTab(target: HTMLElement): boolean {
  const button = target.closest<HTMLElement>("[data-settings-tab], [data-settings-go]");
  const settings = button?.closest<HTMLElement>("[data-settings]");
  const tab = button?.dataset.settingsTab ?? button?.dataset.settingsGo;
  if (!settings || !tab) return false;
  const settingsTab = settings.querySelector<HTMLButtonElement>(`#settings-tab-${tab}`);
  if (!settingsTab) return false;
  const changedTab = selectedTab !== tab;
  selectedTab = tab as SettingsTab;
  for (const item of settings.querySelectorAll<HTMLButtonElement>("[data-settings-tab]")) {
    const active = item === settingsTab;
    item.setAttribute("aria-selected", String(active));
    item.tabIndex = active ? 0 : -1;
    const panel = settings.querySelector<HTMLElement>(`#${item.getAttribute("aria-controls")}`);
    if (panel) panel.hidden = !active;
  }
  if (changedTab) settings.scrollTop = 0;
  settingsTab.focus({ preventScroll: true });
  return true;
}

export function handleSettingsKeydown(event: KeyboardEvent): boolean {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return false;
  const tablist = target.closest('[role="tablist"]');
  if (!tablist || !target.matches("[data-settings-tab]")) return false;
  const tabs = [...tablist.querySelectorAll<HTMLButtonElement>("[data-settings-tab]")];
  const index = tabs.indexOf(target as HTMLButtonElement);
  const next = { ArrowLeft: (index - 1 + tabs.length) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
  if (next === undefined) return false;
  event.preventDefault();
  return handleSettingsTab(tabs[next]);
}

const cloudMarkup = new WeakMap<HTMLElement, string>();

export function mountSettings(root: HTMLElement, cancelReview: () => void): void {
  const settings = root.querySelector<HTMLElement>("[data-settings]");
  if (!settings) return;
  const cloud = settings.querySelector<HTMLElement>(".cloud-settings");
  if (cloud) cloudMarkup.set(cloud, cloud.innerHTML);
  const dialog = settings.querySelector<HTMLDialogElement>("[data-pack-review]");
  if (dialog) toggleReview(settings, dialog, Boolean(dialog.dataset.reviewId), cancelReview);
}

export function updateSettingsSurface(root: HTMLElement, markup: string, cancelReview: () => void, updateCloud = false): void {
  const settings = root.querySelector<HTMLElement>("[data-settings]");
  if (!settings) return;
  const template = document.createElement("template");
  template.innerHTML = markup;
  const fresh = template.content;
  const scrollTop = settings.scrollTop;
  const anchor = getVisiblePackAnchor(settings);
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
  const focusedRow = active?.closest<HTMLElement>("[data-settings-row]");
  const action = active?.dataset.libraryAction;
  const rowId = focusedRow?.dataset.settingsRow;
  const regionKey = active?.closest<HTMLElement>("[data-pack-region]")?.dataset.packRegion;

  for (const region of settings.querySelectorAll<HTMLElement>("[data-pack-region]")) {
    const next = fresh.querySelector<HTMLElement>(`[data-pack-region="${region.dataset.packRegion}"]`);
    if (!next) continue;
    if (region.dataset.packRegion === "library-actions" && region.firstElementChild?.matches('[data-library-action="refresh"]') && next.firstElementChild?.matches('[data-library-action="refresh"]')) {
      const currentRefresh = region.firstElementChild;
      currentRefresh.setAttribute("aria-disabled", next.firstElementChild.getAttribute("aria-disabled") ?? "false");
      const extra = next.children[1];
      if (extra && !region.children[1]) region.append(extra);
      if (!extra) region.children[1]?.remove();
    } else if (region.innerHTML !== next.innerHTML) {
      region.innerHTML = next.innerHTML;
    }
    region.hidden = next.hidden;
  }
  for (const list of settings.querySelectorAll<HTMLElement>("[data-pack-rows]")) {
    const next = fresh.querySelector<HTMLElement>(`[data-pack-rows="${list.dataset.packRows}"]`);
    if (next) patchPackRows(list, next);
  }
  const available = settings.querySelector<HTMLDetailsElement>("[data-pack-available]")!;
  available.hidden = fresh.querySelector<HTMLDetailsElement>("[data-pack-available]")!.hidden;

  if (updateCloud && !active?.matches("#settings-panel-cloud input, #settings-panel-cloud textarea, #settings-panel-cloud select")) {
    const current = settings.querySelector<HTMLElement>(".cloud-settings");
    const next = fresh.querySelector<HTMLElement>(".cloud-settings");
    if (current && next && cloudMarkup.get(current) !== next.innerHTML) {
      cloudMarkup.set(current, next.innerHTML);
      const accessOpen = current.querySelector<HTMLDetailsElement>("[data-cloud-access]")?.open;
      const nextAccess = next.querySelector<HTMLDetailsElement>("[data-cloud-access]");
      if (nextAccess && accessOpen) nextAccess.open = true;
      current.replaceChildren(...next.childNodes);
    }
  }

  const dialog = settings.querySelector<HTMLDialogElement>("[data-pack-review]")!;
  const nextDialog = fresh.querySelector<HTMLDialogElement>("[data-pack-review]")!;
  const previousReview = dialog.dataset.reviewId;
  const nextReview = nextDialog.dataset.reviewId ?? "";
  if (dialog.open && !nextReview) dialog.close();
  if (nextReview) {
    const body = dialog.querySelector<HTMLElement>(".pack-review-body");
    const nextBody = nextDialog.querySelector<HTMLElement>(".pack-review-body");
    if (!dialog.open || previousReview !== nextReview || body?.innerHTML !== nextBody?.innerHTML) {
      dialog.replaceChildren(...nextDialog.childNodes);
      if (dialog.open) dialog.querySelector<HTMLElement>('[data-library-action="cancel"]')?.focus({ preventScroll: true });
    } else {
      const footer = dialog.querySelector<HTMLElement>(".pack-review-footer")!;
      const nextFooter = nextDialog.querySelector<HTMLElement>(".pack-review-footer")!;
      const status = footer.querySelector('[role="status"]')!;
      const nextStatus = nextFooter.querySelector('[role="status"]')!.innerHTML;
      if (status.innerHTML !== nextStatus) status.innerHTML = nextStatus;
      for (const button of footer.querySelectorAll<HTMLElement>("[data-library-action]")) {
        const disabled = nextFooter.querySelector(`[data-library-action="${button.dataset.libraryAction}"]`)!.getAttribute("aria-disabled");
        if (disabled !== null) button.setAttribute("aria-disabled", disabled);
      }
    }
  } else if (previousReview) {
    dialog.replaceChildren();
  }
  dialog.dataset.reviewId = nextReview;
  toggleReview(settings, dialog, Boolean(nextReview), cancelReview);

  if (!dialog.open && previousReview && !nextReview) {
    focusPack(settings, previousReview, "review");
  } else if (!dialog.open && active && !active.isConnected) {
    if (rowId) focusPack(settings, rowId, action);
    else if (regionKey) {
      const region = settings.querySelector<HTMLElement>(`[data-pack-region="${regionKey}"]`);
      (region?.querySelector("button") ?? settings.querySelector<HTMLElement>("#settings-packs-heading"))?.focus({ preventScroll: true });
    }
  }
  settings.scrollTop = scrollTop;
  if (anchor) {
    const row = findPackRow(settings, anchor.id);
    if (row?.getClientRects().length) settings.scrollTop += row.getBoundingClientRect().top - anchor.top;
  }
}

function patchPackRows(list: HTMLElement, next: HTMLElement): void {
  const existing = new Map([...list.children].map((element) => [(element as HTMLElement).dataset.settingsRow, element]));
  let cursor = list.firstElementChild;
  for (const row of [...next.children]) {
    const key = (row as HTMLElement).dataset.settingsRow;
    const current = existing.get(key);
    existing.delete(key);
    const item = current?.outerHTML === row.outerHTML ? current : row;
    if (item !== cursor) list.insertBefore(item, cursor);
    if (current && current !== item) current.remove();
    cursor = item.nextElementSibling;
  }
  for (const stale of existing.values()) stale.remove();
}

function findPackRow(settings: HTMLElement, id: string): HTMLElement | undefined {
  return [...settings.querySelectorAll<HTMLElement>("[data-settings-row]")].find((element) => element.dataset.settingsRow === id);
}

function getVisiblePackAnchor(settings: HTMLElement): { id: string; top: number } | undefined {
  if (!settings.scrollTop || selectedTab !== "packs") return;
  const viewport = settings.getBoundingClientRect();
  for (const row of settings.querySelectorAll<HTMLElement>("[data-settings-row]")) {
    const bounds = row.getBoundingClientRect();
    if (row.dataset.settingsRow && bounds.bottom > viewport.top && bounds.top < viewport.bottom) {
      return { id: row.dataset.settingsRow, top: bounds.top };
    }
  }
}

function focusPack(settings: HTMLElement, id: string, action?: string): void {
  const row = findPackRow(settings, id);
  const control = action ? row?.querySelector<HTMLElement>(`[data-library-action="${action}"]`) : undefined;
  (control ?? row ?? settings.querySelector<HTMLElement>("#settings-packs-heading"))?.focus({ preventScroll: true });
}

function toggleReview(settings: HTMLElement, dialog: HTMLDialogElement, visible: boolean, cancelReview: () => void): void {
  if (!visible || dialog.open) return;
  dialog.oncancel = (event) => {
    event.preventDefault();
    cancelReview();
  };
  const scrollTop = settings.scrollTop;
  dialog.showModal();
  settings.scrollTop = scrollTop;
}
