import { activateBeastform, canUseBeastformEvolution, endBeastform, getBeastformCatalog, getBeastformTier, resolveActiveBeastform, resolveBeastformProfile } from "../../domain/beastform";
import type { Catalog } from "../../domain/catalog";
import type { Attribute, Character } from "../../domain/types";
import type { Page } from "../../app/types";
import { beastformAttributeLabel, renderBeastformDetails, renderBeastformDialog } from "./beastformView";
import { readBeastformComposition, renderBeastformBaseChoices, synchronizeCompositionControls, updateBeastformBenefits } from "./beastformCompositionView";

type Mode = "standard" | "evolution";
const deferredRefreshes = new WeakMap<HTMLDialogElement, () => void>();
type Dependencies = {
  root: HTMLElement;
  state: { character?: Character; page: Page };
  catalog: () => Catalog;
  escapeHtml: (value: string) => string;
  save: (previous: Character, next: Character) => Promise<boolean>;
  render: (options: { preserveMainScroll: boolean }) => void;
};

export function refreshAfterBeastformDialog(root: HTMLElement, render: () => void): void {
  const dialog = root.querySelector<HTMLDialogElement>("[data-beastform-dialog][open]");
  if (!dialog) { render(); return; }
  deferredRefreshes.set(dialog, render);
  dialog.dispatchEvent(new Event("change"));
}

export function handleBeastformAction(target: HTMLElement, deps: Dependencies): boolean {
  const trigger = target.closest<HTMLButtonElement>("button[data-beastform]");
  if (!trigger) return false;
  const action = trigger.dataset.beastform;
  const character = deps.state.character;
  if (!character || deps.root.querySelector("[data-beastform-dialog]")) return true;
  if (action === "open") openSelector(character, trigger, deps);
  if (action === "details" || action === "end") openActiveForm(character, trigger, deps, action === "end");
  return true;
}

function openSelector(character: Character, trigger: HTMLButtonElement, deps: Dependencies): void {
  const { escapeHtml: escape } = deps;
  const feature = getBeastformCatalog(character, deps.catalog());
  if (!feature) return;
  const canEvolve = canUseBeastformEvolution(character, deps.catalog(), feature.id);
  const tier = getBeastformTier(character.identity.level);
  const groups = ([1, 2, 3, 4] as const).map((itemTier) => {
    const forms = feature.beastform.forms.filter(({ tier }) => tier === itemTier);
    if (!forms.length) return "";
    return `<optgroup label="Tier ${itemTier}">${forms.map((form) => `<option value="${escape(form.id)}">${escape(form.name)}${form.tier > tier || (form.kind === "composite" && !form.composition) ? " · consulta" : ""}</option>`).join("")}</optgroup>`;
  }).join("");
  const body = `<div class="beastform-choice">
    ${canEvolve ? '<div class="beastform-modes" role="group" aria-label="Modo de ativação"><button type="button" class="sf-tab is-active" data-beastform="standard" aria-pressed="true">Forma Bestial</button><button type="button" class="sf-tab" data-beastform="evolution" aria-pressed="false">Evolução</button></div>' : ""}
    <div class="beastform-selection-context"><span>Seu tier: ${tier}</span><p data-beastform-cost aria-live="polite"></p></div>
    <label class="form-field"><span>Forma</span><select data-beastform-field="form"><option value="">Escolha uma forma</option>${groups}</select></label>
    <p id="beastform-availability" class="beastform-availability" data-beastform-availability role="alert" hidden></p>
    <label class="form-field" data-beastform-attribute hidden><span>Atributo com +1 temporário</span><select data-beastform-field="attribute"><option value="">Escolha um atributo</option>${character.attributes.map(({ id }) => `<option value="${escape(id)}">${escape(beastformAttributeLabel(id))}</option>`).join("")}</select></label>
    <div data-beastform-composition></div>
    <div data-beastform-preview></div>
  </div>`;
  const dialog = mountDialog(renderBeastformDialog("Assumir Forma Bestial", body, "Assumir forma"), trigger, deps);
  const formField = dialog.querySelector<HTMLSelectElement>('[data-beastform-field="form"]')!;
  const attributeField = dialog.querySelector<HTMLSelectElement>('[data-beastform-field="attribute"]')!;
  const preview = dialog.querySelector<HTMLElement>("[data-beastform-preview]")!;
  const availability = dialog.querySelector<HTMLElement>("[data-beastform-availability]")!;
  const cost = dialog.querySelector<HTMLElement>("[data-beastform-cost]")!;
  const confirm = dialog.querySelector<HTMLButtonElement>('[data-beastform="confirm"]')!;
  const composition = dialog.querySelector<HTMLElement>("[data-beastform-composition]")!;
  let mode: Mode = "standard";
  let baseMarkup = "";

  const evaluate = () => {
    const latest = deps.state.character;
    if (!latest || latest.id !== character.id) return { error: "A ficha mudou. Abra novamente a Forma Bestial." };
    const form = getBeastformCatalog(latest, deps.catalog())?.beastform.forms.find(({ id }) => id === formField.value);
    if (!form) return { error: "Escolha uma forma." };
    if (form.tier > getBeastformTier(latest.identity.level)) return { error: `Esta forma exige Tier ${form.tier}; sua ficha está no Tier ${getBeastformTier(latest.identity.level)}.` };
    if (form.kind === "composite" && !form.composition) return { error: "Atualize o Pack Core de Classes para compor esta forma." };
    if (mode === "evolution" && !attributeField.value) return { error: "Escolha o atributo que receberá +1 por Evolução." };
    return activateBeastform(latest, deps.catalog(), { featureId: feature.id, formId: form.id, evolvedAttributeId: mode === "evolution" ? attributeField.value as Attribute["id"] : undefined, composition: readBeastformComposition(composition) });
  };

  const refresh = (event?: Event) => {
    if (dialog.ariaBusy === "true") return;
    const latest = deps.state.character ?? character;
    const forms = getBeastformCatalog(latest, deps.catalog())?.beastform.forms ?? [];
    const form = forms.find(({ id }) => id === formField.value);
    const currentTier = getBeastformTier(latest.identity.level);
    const unavailableReason = form?.tier && form.tier > currentTier
      ? `Tier ${form.tier} necessário. Sua ficha está no Tier ${currentTier}. Você pode consultar os detalhes desta forma, mas ainda não assumi-la.`
      : form?.kind === "composite" && !form.composition ? "Atualize o Pack Core de Classes para compor esta forma." : "";
    availability.textContent = unavailableReason;
    availability.hidden = !unavailableReason;
    if (unavailableReason) formField.setAttribute("aria-describedby", availability.id);
    else formField.removeAttribute("aria-describedby");
    const extraStress = form?.kind === "composite" && form.composition?.kind === "hybrid" ? form.composition.extraStress : 0;
    cost.textContent = mode === "evolution"
      ? `Gaste 3 Esperanças${extraStress ? ` e marque ${extraStress} Estresse.` : " e"} ${extraStress ? "Escolha" : "escolha"} um atributo para +1`
      : `Marque ${1 + extraStress} Estresse`;
    const compositionKey = form?.kind === "composite" && !unavailableReason ? form.id : "";
    const nextBaseMarkup = form && compositionKey ? renderBeastformBaseChoices(form, forms, escape) : "";
    if (composition.dataset.form !== compositionKey || baseMarkup !== nextBaseMarkup) {
      const draft = composition.dataset.form === compositionKey ? readBeastformComposition(composition) : undefined;
      const currentBases = [...composition.querySelectorAll<HTMLSelectElement>("[data-beastform-base]")];
      const draftBases = draft ? currentBases.map(({ value }) => value) : [];
      const focusedBase = currentBases.findIndex((base) => base === document.activeElement);
      const focusedBenefit = composition.contains(document.activeElement) && document.activeElement instanceof HTMLInputElement ? document.activeElement : undefined;
      composition.dataset.form = compositionKey;
      baseMarkup = nextBaseMarkup;
      composition.innerHTML = baseMarkup;
      if (draft) composition.querySelectorAll<HTMLSelectElement>("[data-beastform-base]").forEach((base, index) => {
        base.value = draftBases[index] ?? "";
      });
      if (form) updateBeastformBenefits(composition, form, forms, escape, draft && { ...draft,
        baseFormIds: readBeastformComposition(composition)?.baseFormIds ?? [] });
      if (focusedBase >= 0) (composition.querySelectorAll<HTMLSelectElement>("[data-beastform-base]")[focusedBase] ?? formField).focus({ preventScroll: true });
      if (focusedBenefit) ([...composition.querySelectorAll<HTMLInputElement>("[data-beastform-benefit]")].find((choice) =>
        choice.value === focusedBenefit.value && choice.dataset.beastformBenefit === focusedBenefit.dataset.beastformBenefit) ?? formField).focus({ preventScroll: true });
    } else if (form && (event?.target === dialog || (event?.target instanceof Element
      && event.target.matches("[data-beastform-base], [data-beastform-inner-base], [data-beastform-inner-benefit]")))) {
      updateBeastformBenefits(composition, form, forms, escape);
    }
    synchronizeCompositionControls(composition);
    const projected = form && resolveBeastformProfile(form, forms, readBeastformComposition(composition));
    preview.innerHTML = form ? renderBeastformDetails(projected ?? form, latest, escape, true, false, feature.id) : "";
    attributeField.closest<HTMLElement>("label")!.hidden = mode !== "evolution";
    dialog.querySelectorAll<HTMLButtonElement>('[data-beastform="standard"], [data-beastform="evolution"]').forEach((button) => {
      const selected = button.dataset.beastform === mode;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    const result = evaluate();
    confirm.disabled = Boolean(result.error);
    feedback(dialog, formField.value && !unavailableReason ? result.error : undefined);
  };

  dialog.addEventListener("change", refresh);
  dialog.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("button[data-beastform]") : undefined;
    if (button?.dataset.beastform === "standard" || button?.dataset.beastform === "evolution") {
      mode = button.dataset.beastform;
      refresh();
    } else if (button === confirm && !confirm.disabled) {
      const previous = deps.state.character;
      const result = evaluate();
      if (!previous || !result.character) feedback(dialog, result.error);
      else void saveChange(dialog, deps, previous, result.character, true);
    }
  });
  refresh();
  formField.focus();
}

function openActiveForm(character: Character, trigger: HTMLButtonElement, deps: Dependencies, ending: boolean): void {
  const active = resolveActiveBeastform(character, deps.catalog());
  if (!active) return;
  const { form, state } = active;
  const baseNames = active.available ? (state.composition?.baseFormIds ?? []).flatMap((id) => {
    const base = active.feature.beastform.forms.find((option) => option.id === id);
    if (!base) return [];
    const innerNames = state.composition?.baseCompositions?.[id]?.baseFormIds.flatMap((innerId) => {
      const inner = active.feature.beastform.forms.find((option) => option.id === innerId);
      return inner ? [deps.escapeHtml(inner.name)] : [];
    }) ?? [];
    return [`${deps.escapeHtml(base.name)}${innerNames.length ? ` (${innerNames.join(" + ")})` : ""}`];
  }) : [];
  const body = ending ? `<p>Encerrar ${form ? deps.escapeHtml(form.name) : "a Forma Bestial guardada"} e remover seus bônus temporários?</p>`
    : form ? `${renderBeastformDetails(form, character, deps.escapeHtml, false, true)}${state.evolvedAttributeId ? `<p>Evolução · +1 ${deps.escapeHtml(beastformAttributeLabel(state.evolvedAttributeId))}</p>` : ""}${baseNames.length ? `<p>Formas-base · ${baseNames.join(", ")}</p>` : ""}` : "";
  if (!body) return;
  const dialog = mountDialog(renderBeastformDialog(ending ? "Encerrar Forma Bestial" : "Forma Bestial ativa", body, ending ? "Encerrar forma" : "", !ending, state.featureId, form?.id), trigger, deps);
  dialog.querySelector('[data-beastform="confirm"]')?.addEventListener("click", () => {
    const previous = deps.state.character;
    if (!previous || previous.id !== character.id || JSON.stringify(previous.activeBeastform) !== JSON.stringify(state)) {
      feedback(dialog, "A forma mudou. Abra o diálogo novamente.");
      return;
    }
    void saveChange(dialog, deps, previous, endBeastform(previous), false);
  });
}

function mountDialog(markup: string, trigger: HTMLButtonElement, deps: Dependencies): HTMLDialogElement {
  deps.root.insertAdjacentHTML("beforeend", markup);
  const dialog = deps.root.querySelector<HTMLDialogElement>("[data-beastform-dialog]")!;
  dialog.addEventListener("cancel", (event) => { if (dialog.ariaBusy === "true") event.preventDefault(); });
  dialog.addEventListener("keydown", (event) => { if (event.key === "Escape") event.stopPropagation(); });
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (dialog.returnValue === "saved") return;
    deferredRefreshes.get(dialog)?.();
    const action = trigger.dataset.beastform;
    const replacement = action ? deps.root.querySelector<HTMLElement>(`[data-beastform="${CSS.escape(action)}"]`) : undefined;
    (trigger.isConnected ? trigger : replacement ?? deps.root.querySelector<HTMLElement>('[data-action="open-character-sheet"]'))?.focus({ preventScroll: true });
  }, { once: true });
  dialog.querySelectorAll('[data-beastform="close"]').forEach((button) => button.addEventListener("click", () => {
    if (dialog.ariaBusy !== "true") dialog.close();
  }));
  dialog.showModal();
  return dialog;
}

function feedback(dialog: HTMLDialogElement, message?: string): void {
  const status = dialog.querySelector<HTMLElement>("[data-beastform-feedback]")!;
  status.textContent = message ?? "";
  status.hidden = !message;
}

async function saveChange(dialog: HTMLDialogElement, deps: Dependencies, previous: Character, next: Character, activating: boolean): Promise<void> {
  if (dialog.ariaBusy === "true") return;
  dialog.ariaBusy = "true";
  const controls = [...dialog.querySelectorAll<HTMLButtonElement | HTMLSelectElement | HTMLInputElement>("button:not(:disabled), select:not(:disabled), input:not(:disabled)")];
  for (const control of controls) control.disabled = true;
  feedback(dialog, "Salvando a ficha…");
  let saved: boolean;
  try {
    saved = await deps.save(previous, next);
  } catch {
    dialog.ariaBusy = "false";
    for (const control of controls) control.disabled = false;
    feedback(dialog, "Não foi possível salvar. Tente novamente.");
    return;
  }
  if (!saved) {
    dialog.ariaBusy = "false";
    for (const control of controls) control.disabled = control.dataset.beastform !== "close";
    feedback(dialog, "A ficha foi alterada enquanto o diálogo estava aberto. Feche-o e confira a ficha antes de tentar novamente.");
    return;
  }
  if (deps.state.character !== previous) { dialog.close(); return; }
  dialog.close("saved");
  deps.state.character = next;
  if (activating) deps.state.page = "overview";
  deps.render({ preserveMainScroll: !activating });
  deps.root.querySelector<HTMLElement>(activating ? '[data-beastform="details"]' : '[data-action="open-character-sheet"]')?.focus();
}
