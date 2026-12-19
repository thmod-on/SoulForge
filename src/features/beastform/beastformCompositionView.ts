import { getBeastformCompositionChoices } from "../../domain/beastform";
import type { BeastformComposition, BeastformOption } from "../../domain/types";
import { beastformAdvantageHint } from "./beastformView";

type Escape = (value: string) => string;

export function readBeastformComposition(root: HTMLElement): BeastformComposition | undefined {
  const bases = [...root.querySelectorAll<HTMLSelectElement>("[data-beastform-base]")];
  if (!bases.length) return undefined;
  const selected = (kind: string) => [...root.querySelectorAll<HTMLInputElement>(`[data-beastform-benefit="${kind}"]:checked`)].map(({ value }) => value);
  const baseFormIds = bases.map(({ value }) => value).filter(Boolean);
  const baseCompositions = Object.fromEntries([...root.querySelectorAll<HTMLElement>("[data-beastform-inner]")]
    .filter(({ dataset }) => dataset.beastformInner && baseFormIds.includes(dataset.beastformInner))
    .map((group) => [group.dataset.beastformInner!, {
      baseFormIds: [...group.querySelectorAll<HTMLSelectElement>("[data-beastform-inner-base]")].map(({ value }) => value).filter(Boolean),
      advantageIds: [...group.querySelectorAll<HTMLInputElement>('[data-beastform-inner-benefit="advantage"]:checked')].map(({ value }) => value),
      featureIds: [...group.querySelectorAll<HTMLInputElement>('[data-beastform-inner-benefit="feature"]:checked')].map(({ value }) => value)
    }]));
  return { baseFormIds, advantageIds: selected("advantage"), featureIds: selected("feature"),
    ...(Object.keys(baseCompositions).length ? { baseCompositions } : {}) };
}

export function renderBeastformBaseChoices(form: BeastformOption, forms: BeastformOption[], escape: Escape): string {
  if (form.kind !== "composite" || !form.composition) return "";
  const rule = form.composition;
  const { bases } = getBeastformCompositionChoices(form, forms, []);
  const count = rule.kind === "upgrade" ? 1 : rule.baseCount;
  const options = bases.map((base) => `<option value="${escape(base.id)}">${escape(base.name)} · Tier ${base.tier}</option>`).join("");
  return `<fieldset class="beastform-composition"><legend>Formas-base</legend>
    <p>Escolha ${count === 1 ? "uma forma-base" : `${count} formas-base distintas`} até o Tier ${rule.maxBaseTier}. As opções têm benefícios próprios.</p>
    <div class="beastform-base-fields">${Array.from({ length: count }, (_, index) => `<label class="form-field"><span>Forma-base ${index + 1}</span><select data-beastform-base><option value="">Escolha uma forma</option>${options}</select></label>`).join("")}</div>
    <div data-beastform-nested></div>
    <div data-beastform-benefits></div>
  </fieldset>`;
}

function renderBenefitGroup(kind: string, name: string, count: number,
  entries: { key: string; name: string; baseName: string; summary?: string }[],
  checked: string[], escape: Escape, nested = false): string {
  const marker = nested ? "data-beastform-inner-benefit" : "data-beastform-benefit";
  return `<fieldset class="beastform-benefits" data-choice-limit="${count}"><legend>${name} · Escolha ${count}</legend>${kind === "advantage" ? `<p class="beastform-advantage-hint">${beastformAdvantageHint}</p>` : ""}<p data-beastform-choice-count></p>${entries.map((entry) =>
    `<label><input type="checkbox" ${marker}="${kind}" value="${escape(entry.key)}" ${checked.includes(entry.key) ? "checked" : ""}><span>${escape(entry.name)} <small>· ${escape(entry.baseName)}</small>${entry.summary ? `<small class="beastform-benefit-summary">${escape(entry.summary)}</small>` : ""}</span></label>`).join("") || "<p>Escolha as formas-base para ver as opções.</p>"}</fieldset>`;
}

function renderNestedChoices(forms: BeastformOption[], selection: BeastformComposition, escape: Escape): string {
  return selection.baseFormIds.flatMap((id) => {
    const base = forms.find((entry) => entry.id === id);
    if (base?.kind !== "composite" || !base.composition) return [];
    const inner = selection.baseCompositions?.[id];
    const count = base.composition.kind === "upgrade" ? 1 : base.composition.baseCount;
    const choices = getBeastformCompositionChoices(base, forms, [], undefined, false);
    const options = choices.bases.map((entry) => `<option value="${escape(entry.id)}">${escape(entry.name)} · Tier ${entry.tier}</option>`).join("");
    const fields = Array.from({ length: count }, (_, index) => `<label class="form-field"><span>Forma-base ${index + 1}</span><select data-beastform-inner-base><option value="">Escolha uma forma</option>${options}</select></label>`).join("");
    const innerChoices = base.composition.kind === "hybrid"
      ? getBeastformCompositionChoices(base, forms, inner?.baseFormIds ?? [], undefined, false) : undefined;
    const benefits = innerChoices && base.composition.kind === "hybrid"
      ? renderBenefitGroup("advantage", "Vantagens", base.composition.advantageCount, innerChoices.advantages, inner?.advantageIds ?? [], escape, true)
        + renderBenefitGroup("feature", "Features", base.composition.featureCount, innerChoices.features, inner?.featureIds ?? [], escape, true)
      : "";
    return [`<section class="beastform-inner" data-beastform-inner="${escape(id)}"><h4>${escape(base.name)} · composição da origem</h4>
      <p>Conclua esta forma para usar seus benefícios no Híbrido Mítico.</p><div class="beastform-base-fields">${fields}</div>${benefits}</section>`];
  }).join("");
}

export function updateBeastformBenefits(root: HTMLElement, form: BeastformOption, forms: BeastformOption[], escape: Escape, draft = readBeastformComposition(root)): void {
  const target = root.querySelector<HTMLElement>("[data-beastform-benefits]");
  const nestedTarget = root.querySelector<HTMLElement>("[data-beastform-nested]");
  const selection = draft;
  if (!target || !nestedTarget || !selection || form.kind !== "composite" || form.composition?.kind !== "hybrid") return;
  const nestedLayout = JSON.stringify([selection.baseFormIds, Object.entries(selection.baseCompositions ?? {})
    .map(([id, inner]) => [id, inner.baseFormIds])]);
  if (nestedTarget.dataset.layout !== nestedLayout) {
    const focused = nestedTarget.contains(document.activeElement) ? document.activeElement as HTMLElement : undefined;
    const focusedIndex = focused?.matches("[data-beastform-inner-base]")
      ? [...nestedTarget.querySelectorAll("[data-beastform-inner-base]")].indexOf(focused) : -1;
    const focusedBenefit = focused instanceof HTMLInputElement ? { value: focused.value, kind: focused.dataset.beastformInnerBenefit } : undefined;
    nestedTarget.dataset.layout = nestedLayout;
    nestedTarget.innerHTML = renderNestedChoices(forms, selection, escape);
    [...nestedTarget.querySelectorAll<HTMLElement>("[data-beastform-inner]")].forEach((group) => {
      const inner = selection.baseCompositions?.[group.dataset.beastformInner!];
      group.querySelectorAll<HTMLSelectElement>("[data-beastform-inner-base]").forEach((field, index) => { field.value = inner?.baseFormIds[index] ?? ""; });
    });
    if (focusedIndex >= 0) (nestedTarget.querySelectorAll<HTMLSelectElement>("[data-beastform-inner-base]")[focusedIndex] ?? root.querySelector<HTMLElement>("[data-beastform-base]"))?.focus({ preventScroll: true });
    if (focusedBenefit) [...nestedTarget.querySelectorAll<HTMLInputElement>("[data-beastform-inner-benefit]")]
      .find(({ value, dataset }) => value === focusedBenefit.value && dataset.beastformInnerBenefit === focusedBenefit.kind)?.focus({ preventScroll: true });
  }
  const { advantages, features } = getBeastformCompositionChoices(form, forms, selection.baseFormIds, selection.baseCompositions);
  const layout = JSON.stringify([form.composition.advantageCount, form.composition.featureCount, advantages, features]);
  if (target.dataset.layout === layout) return;
  target.dataset.layout = layout;
  const focused = target.contains(document.activeElement) && document.activeElement instanceof HTMLInputElement
    ? document.activeElement : undefined;
  target.innerHTML = renderBenefitGroup("advantage", "Vantagens", form.composition.advantageCount, advantages, selection.advantageIds ?? [], escape)
    + renderBenefitGroup("feature", "Features", form.composition.featureCount, features, selection.featureIds ?? [], escape);
  if (focused) [...target.querySelectorAll<HTMLInputElement>("[data-beastform-benefit]")]
    .find((choice) => choice.value === focused.value && choice.dataset.beastformBenefit === focused.dataset.beastformBenefit)?.focus({ preventScroll: true });
}

export function synchronizeCompositionControls(root: HTMLElement): void {
  const bases = [...root.querySelectorAll<HTMLSelectElement>("[data-beastform-base]")];
  for (const base of bases) {
    const others = new Set(bases.filter((entry) => entry !== base).map(({ value }) => value));
    for (const option of base.options) option.disabled = Boolean(option.value && option.value !== base.value && others.has(option.value));
  }
  for (const group of root.querySelectorAll<HTMLElement>("[data-beastform-inner]")) {
    const innerBases = [...group.querySelectorAll<HTMLSelectElement>("[data-beastform-inner-base]")];
    for (const base of innerBases) {
      const others = new Set(innerBases.filter((entry) => entry !== base).map(({ value }) => value));
      for (const option of base.options) option.disabled = Boolean(option.value && option.value !== base.value && others.has(option.value));
    }
  }
  for (const fieldset of root.querySelectorAll<HTMLElement>(".beastform-benefits")) {
    const choices = [...fieldset.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
    const selected = choices.filter(({ checked }) => checked);
    const selectedIds = new Set(selected.map(({ value }) => value.split(":").at(-1)));
    const limit = Number(fieldset.dataset.choiceLimit);
    for (const choice of choices) choice.disabled = !choice.checked && (selected.length >= limit || selectedIds.has(choice.value.split(":").at(-1)));
    const count = fieldset.querySelector("[data-beastform-choice-count]");
    const progress = `${selected.length} de ${limit} escolhas`;
    if (count && count.textContent !== progress) count.textContent = progress;
  }
}
