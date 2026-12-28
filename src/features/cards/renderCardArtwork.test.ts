import { describe, expect, it } from "vitest";
import type { CardDefinition } from "../../domain/types";
import { getCardArtwork } from "../../content/cardArtwork";
import { renderCardDetailArtwork, renderCardThumbnailImage } from "./renderCardArtwork";

const card: CardDefinition = {
  id: "card.core.arcana.p1-1",
  type: "card",
  packId: "test",
  name: "Carta de teste",
  summary: "",
  domainId: "domain.core.arcana",
  tier: 1,
  cardType: "acao",
  effect: ""
};

describe("miniatura de carta", () => {
  it("usa a miniatura também quando o fallback de detalhe já foi aplicado ao catálogo", () => {
    const html = renderCardThumbnailImage({ ...card, image: getCardArtwork(card) }, (value) => value);
    expect(html).toContain("rune-ward.thumb.webp");
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('alt=""');
  });

  it("preserva imagens próprias e do Pack", () => {
    expect(renderCardThumbnailImage({ ...card, image: "my-card.webp" }, (value) => value)).toContain("my-card.webp");
  });

  it("usa o símbolo do SoulForge para carta sem arte", () => {
    const html = renderCardThumbnailImage({ ...card, id: "card.local.unknown" }, (value) => value);
    expect(html).toContain("soulforge-symbol.png");
    expect(html).not.toContain("data-card-artwork-image");
  });

  it("mantém símbolo e texto de apoio no detalhe se a arte falhar", () => {
    const html = renderCardDetailArtwork({ ...card, image: "my-card.webp" }, (value) => value);
    expect(html).toContain("soulforge-symbol.png");
    expect(html).toContain('src="my-card.webp"');
    expect(html).toContain("data-card-artwork-status");
  });
});
