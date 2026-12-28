// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { bindCardArtworkImageEvents, renderCardDetailArtwork } from "./renderCardArtwork";
import type { CardDefinition } from "../../domain/types";

const card: CardDefinition = {
  id: "card.local.test",
  type: "card",
  packId: "local",
  name: "Carta de teste",
  summary: "Regra preservada.",
  domainId: "domain.test",
  tier: 1,
  cardType: "acao",
  effect: "Regra preservada.",
  image: "/unvisited.webp"
};

describe("falha de arte de carta", () => {
  it("mostra símbolo e motivo offline, recuperando a imagem quando carrega", () => {
    const previous = Object.getOwnPropertyDescriptor(navigator, "onLine");
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
    bindCardArtworkImageEvents(document);
    const host = document.createElement("div");
    host.innerHTML = renderCardDetailArtwork(card, String);
    document.body.append(host);
    const frame = host.querySelector<HTMLElement>("[data-card-artwork]")!;
    const image = host.querySelector<HTMLImageElement>("[data-card-artwork-image]")!;
    const status = host.querySelector<HTMLElement>("[data-card-artwork-status]")!;
    image.dispatchEvent(new Event("error"));
    expect(frame.classList.contains("is-image-missing")).toBe(true);
    expect(status.textContent).toBe("Arte ainda não disponível offline");
    expect(status.hidden).toBe(false);
    expect(host.innerHTML).toContain("soulforge-symbol.png");
    image.dispatchEvent(new Event("load"));
    expect(frame.classList.contains("is-image-missing")).toBe(false);
    expect(status.hidden).toBe(true);
    host.remove();
    if (previous) Object.defineProperty(navigator, "onLine", previous);
    else Reflect.deleteProperty(navigator, "onLine");
  });
});
