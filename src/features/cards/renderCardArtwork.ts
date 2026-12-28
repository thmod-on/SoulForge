import { getCardArtwork } from "../../content/cardArtwork";
import type { CardDefinition } from "../../domain/types";

const symbol = `${import.meta.env.BASE_URL}assets/brand/soulforge-symbol.png`;

function renderArtwork(image: string | undefined, escapeHtml: (value: string) => string, detail: boolean): string {
  const fallback = `<img class="sf-card-artwork-fallback" src="${escapeHtml(symbol)}" alt="" aria-hidden="true" />`;
  const artwork = image ? `<img class="sf-card-artwork-image" data-card-artwork-image src="${escapeHtml(image)}" alt="" ${detail ? 'decoding="async"' : 'loading="lazy" decoding="async" draggable="false"'} />` : "";
  const status = detail && image ? '<span class="sf-card-artwork-status" data-card-artwork-status role="status" hidden></span>' : "";
  return `<span class="sf-card-artwork ${detail ? "sf-card-artwork--detail" : ""}" data-card-artwork>${fallback}${artwork}${status}</span>`;
}

/** Decorative artwork for compact card surfaces; the complete rules remain text. */
export function renderCardThumbnailImage(card: CardDefinition, escapeHtml: (value: string) => string): string {
  const image = getCardArtwork(card, "thumbnail");
  return renderArtwork(image, escapeHtml, false);
}

/** The full image is requested only while the card detail is open. */
export function renderCardDetailArtwork(card: CardDefinition, escapeHtml: (value: string) => string): string {
  return renderArtwork(getCardArtwork(card), escapeHtml, true);
}

export function bindCardArtworkImageEvents(root: Document): void {
  window.addEventListener("online", () => {
    for (const image of root.querySelectorAll<HTMLImageElement>(".sf-card-artwork.is-image-missing [data-card-artwork-image]")) image.src = image.src;
  });
  root.addEventListener("error", (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.matches("[data-card-artwork-image]")) return;
    const frame = image.closest<HTMLElement>("[data-card-artwork]");
    frame?.classList.add("is-image-missing");
    const status = frame?.querySelector<HTMLElement>("[data-card-artwork-status]");
    if (status) {
      status.textContent = navigator.onLine ? "Não foi possível carregar a arte" : "Arte ainda não disponível offline";
      status.hidden = false;
    }
  }, true);
  root.addEventListener("load", (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.matches("[data-card-artwork-image]")) return;
    const frame = image.closest<HTMLElement>("[data-card-artwork]");
    frame?.classList.remove("is-image-missing");
    const status = frame?.querySelector<HTMLElement>("[data-card-artwork-status]");
    if (status) status.hidden = true;
  }, true);
}
