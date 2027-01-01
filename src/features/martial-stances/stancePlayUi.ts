import type { Catalog } from "../../domain/catalog";
import { endMartialStance, resolveMartialStance } from "../../domain/martialStance";
import type { Attribute, Character, MartialStanceEnd } from "../../domain/types";
import { assumeMartialStance, getStancePlay, recoverMartialFocus } from "./stancePlay";

const endedLabels: Record<MartialStanceEnd, string> = {
  "scene-end": "Fim da cena",
  "severe-damage": "Dano severo sofrido",
  "last-hp": "Último PV marcado"
};

export function renderMartialStanceEffect(character: Character, catalog: Catalog, escapeHtml: (value: string) => string) {
  const resolved = resolveMartialStance(character, catalog);
  if (!resolved) return undefined;
  const { stance, state, active } = resolved;
  const defense = stance?.defenseModifiers;
  const bonus = [defense?.evasion && `${defense.evasion > 0 ? "+" : ""}${defense.evasion} Evasão`,
    defense?.minor && `${defense.minor > 0 ? "+" : ""}${defense.minor} Limiar menor`,
    defense?.major && `${defense.major > 0 ? "+" : ""}${defense.major} Limiar maior`].filter(Boolean).join(" · ");
  const status = state.endedBy ? `Encerrada · ${endedLabels[state.endedBy]}` : !stance ? "Postura indisponível · confira o Pack e as escolhas" : `Ativa${bonus ? ` · ${bonus}` : ""}`;
  const actions = !state.endedBy ? `<div class="sf-modal-actions"><button type="button" class="sf-action sf-action--secondary sf-action--compact" data-stance-play="scene-end">Fim da cena</button><button type="button" class="sf-action sf-action--secondary sf-action--compact" data-stance-play="severe-damage">Sofri dano severo</button></div>` : "";
  return { active, markup: `<article class="active-effect active-sheet-effect ${active ? "is-active" : "is-inactive"}"><div class="active-effect-title"><span>Postura marcial</span><h3>${escapeHtml(stance?.name ?? "Postura guardada")}</h3></div><div class="active-effect-details"><strong data-martial-stance-status tabindex="-1">${escapeHtml(status)}</strong>${active ? `<p>${escapeHtml(stance!.description)}</p><small>Termina ao trocar de postura, no fim da cena, ao sofrer dano severo ou ao marcar o último PV.</small>` : ""}${actions}</div></article>` };
}

type Dependencies = {
  state: { character?: Character };
  catalog: Catalog;
  resolveCharacterSheet(character: Character, catalog: Catalog): { attributes: Attribute[] };
  save(previous: Character, next: Character, onSyncError?: () => void): Promise<boolean>;
  render(options: { preserveMainScroll: boolean }): void;
};

const pendingStanceSaves = new WeakSet<Dependencies["state"]>();

async function assumeStanceFromCard(trigger: HTMLButtonElement, previous: Character, deps: Dependencies): Promise<void> {
  const card = trigger.closest<HTMLElement>("[data-stance-id]");
  const stanceId = card?.dataset.stanceId;
  const feedback = card?.querySelector<HTMLElement>("[data-stance-feedback]");
  if (!card || !stanceId || !feedback) return;
  const report = (message: string) => {
    feedback.hidden = false;
    feedback.textContent = message;
  };
  const select = card.querySelector<HTMLSelectElement>("select[data-stance-cost]");
  const cost = select?.value ?? trigger.dataset.stanceCost;
  if (cost !== "focus" && cost !== "stress") {
    report("Escolha como pagar o custo da troca.");
    select?.focus({ preventScroll: true });
    return;
  }
  const result = assumeMartialStance(previous, deps.catalog, stanceId, cost);
  if ("error" in result) { report(result.error); return; }

  pendingStanceSaves.add(deps.state);
  trigger.setAttribute("aria-disabled", "true");
  feedback.hidden = true;
  try {
    if (!await deps.save(previous, result.character, () => {})) {
      report("A ficha mudou. Confira a postura e tente novamente.");
      return;
    }
    if (deps.state.character !== previous) return;
    const restoreFocus = card.contains(document.activeElement);
    deps.state.character = result.character;
    deps.render({ preserveMainScroll: true });
    if (restoreFocus) {
      document.querySelector<HTMLElement>(`[data-known-stances] [data-stance-id="${CSS.escape(stanceId)}"] h3`)?.focus({ preventScroll: true });
    }
  } catch {
    report("Não foi possível salvar a postura. Nenhum custo foi aplicado.");
  } finally {
    pendingStanceSaves.delete(deps.state);
    trigger.removeAttribute("aria-disabled");
  }
}

export function handleMartialStanceAction(target: HTMLElement, deps: Dependencies): boolean {
  const trigger = target.closest<HTMLButtonElement>("button[data-stance-play]");
  if (!trigger) return false;
  const previous = deps.state.character;
  if (!previous || trigger.disabled || pendingStanceSaves.has(deps.state)) return true;
  const action = trigger.dataset.stancePlay;
  if (action === "assume") {
    void assumeStanceFromCard(trigger, previous, deps);
    return true;
  }
  const play = getStancePlay(previous, deps.catalog);
  const reason = action === "scene-end" || action === "severe-damage" ? action : undefined;
  const recovery = action === "recover";
  if (recovery ? !play?.focus || play.used : !reason || !previous.martialStance?.stanceId) return true;

  const instinct = recovery ? deps.resolveCharacterSheet(previous, deps.catalog).attributes.find(({ id }) => id === "wil")?.value ?? 0 : 0;
  const canRoll = recovery && Number.isSafeInteger(instinct) && instinct > 0 && instinct <= 100;
  const minimum = instinct > 0 ? 1 : 0;
  const title = recovery ? "Recuperar Foco" : "Encerrar postura";
  const recoveryMarkup = `<p>Recupere Foco em um momento de calma, uma vez por descanso. O resultado substitui seu Foco atual (${play?.focus?.value ?? 0}/6).</p>
    <p>${instinct > 0 ? `Instinto ${instinct} · use o maior resultado de ${instinct}d6.` : "Com Instinto zero ou negativo, combine o resultado com a mesa."}</p>
    ${canRoll ? '<button type="button" class="sf-action sf-action--secondary" data-stance-dialog="roll">Rolar no SoulForge</button>' : ""}
    <p data-stance-roll role="status" hidden></p><label class="form-field">${instinct > 0 ? "Maior resultado da rolagem" : "Foco decidido pela mesa"}<input type="number" data-stance-result min="${minimum}" max="6" step="1" inputmode="numeric" required></label>`;
  const body = reason ? `<p>${endedLabels[reason]}. Os efeitos contínuos serão removidos da ficha.</p>` : recoveryMarkup;
  document.body.insertAdjacentHTML("beforeend", `<dialog class="beastform-dialog stance-play-dialog" data-stance-dialog-root aria-labelledby="stance-play-title"><header class="beastform-dialog-heading"><h2 id="stance-play-title">${title}</h2><button type="button" class="sf-action sf-action--secondary sf-action--icon" data-stance-dialog="close" aria-label="Fechar" title="Fechar">×</button></header><div class="beastform-dialog-body sf-scroll-region" tabindex="0">${body}</div><div class="beastform-dialog-footer"><p role="status" data-stance-feedback hidden></p><footer class="sf-modal-footer"><div class="sf-modal-actions"><button type="button" class="sf-action sf-action--secondary" data-stance-dialog="close">Cancelar</button><button type="button" class="sf-action sf-action--primary" data-stance-dialog="confirm">Confirmar</button></div></footer></div></dialog>`);
  const dialog = document.querySelector<HTMLDialogElement>("[data-stance-dialog-root]")!;
  const resultInput = dialog.querySelector<HTMLInputElement>("[data-stance-result]");
  const rollStatus = dialog.querySelector<HTMLElement>("[data-stance-roll]");
  const feedback = dialog.querySelector<HTMLElement>("[data-stance-feedback]")!;
  const report = (message: string) => { feedback.hidden = false; feedback.textContent = message; };
  let busy = false;
  const catalogAtOpen = deps.catalog;
  dialog.addEventListener("cancel", (event) => { if (busy) event.preventDefault(); });
  dialog.addEventListener("keydown", (event) => { if (event.key === "Escape") event.stopPropagation(); });
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (trigger.isConnected) trigger.focus({ preventScroll: true });
  }, { once: true });
  dialog.addEventListener("click", async (event) => {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("button[data-stance-dialog]") : undefined;
    if (!button || busy) return;
    switch (button.dataset.stanceDialog) {
      case "close": dialog.close(); return;
      case "roll": {
        if (!canRoll || !resultInput || !rollStatus) return;
        const rolls = Array.from({ length: instinct }, () => 1 + Math.floor(Math.random() * 6));
        const highest = Math.max(...rolls);
        resultInput.value = String(highest);
        rollStatus.textContent = `Dados: ${rolls.join(", ")} · maior resultado: ${highest}.`;
        rollStatus.hidden = false;
        button.disabled = true;
        return;
      }
      case "confirm": break;
      default: return;
    }
    if (deps.state.character !== previous || deps.catalog !== catalogAtOpen) {
      report("A ficha ou o catálogo mudou. Feche e abra este diálogo novamente.");
      return;
    }
    const result = reason ? { character: endMartialStance(previous, reason) }
      : recoverMartialFocus(previous, deps.catalog, resultInput?.valueAsNumber ?? NaN, instinct);
    if ("error" in result) { report(result.error); return; }
    busy = true;
    button.disabled = true;
    dialog.ariaBusy = "true";
    try {
      if (!await deps.save(previous, result.character, () => {})) {
        report("A ficha mudou. Feche e abra este diálogo novamente.");
        return;
      }
      if (deps.state.character === previous) {
        deps.state.character = result.character;
        deps.render({ preserveMainScroll: true });
      }
      dialog.close();
      document.querySelector<HTMLElement>(recovery ? "[data-stance-recovery-status]" : "[data-martial-stance-status]")?.focus({ preventScroll: true });
    } catch {
      report("Não foi possível salvar. Nenhum custo foi confirmado.");
    } finally {
      busy = false;
      button.disabled = false;
      dialog.ariaBusy = "false";
    }
  });
  dialog.showModal();
  (resultInput ?? dialog.querySelector<HTMLElement>(".beastform-dialog-body"))?.focus();
  return true;
}
