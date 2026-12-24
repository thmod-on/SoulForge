import { describe, expect, it } from "vitest";
import type { CardDefinition } from "../../domain/types";
import { renderCardEffect } from "./renderCardEffect";

const escapeHtml = (value: string): string => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const grimorio = (effect: string): CardDefinition => ({
  id: "card.test.grimorio", type: "card", packId: "test", name: "Grimório de teste",
  summary: "Resumo compacto", domainId: "domain.test", tier: 1, cardType: "grimório", effect
});

describe("apresentação dos efeitos de grimório", () => {
  it("separa dois ou três efeitos por título e preserva o texto de cada regra", () => {
    const html = renderCardEffect(grimorio("Primeira Magia: faça um teste. Em sucesso, cause dano. Segunda de Gelo: gaste Esperança para proteger. Terceira Magia: encerre o efeito."), escapeHtml);
    expect(html).toContain('<ul class="card-effect-list">');
    expect(html.match(/<li>/g)).toHaveLength(3);
    expect(html).toContain("<strong>Segunda de Gelo</strong><p>gaste Esperança para proteger.</p>");
    expect(html).toContain("<p>faça um teste. Em sucesso, cause dano.</p>");
  });

  it("mantém um parágrafo quando os títulos não são identificáveis", () => {
    const html = renderCardEffect(grimorio("Uma magia longa: faça algo. Depois continue a mesma regra."), escapeHtml);
    expect(html).toBe("<p>Uma magia longa: faça algo. Depois continue a mesma regra.</p>");
  });

  it("não divide outras cartas nem interpreta HTML do Pack", () => {
    const card = { ...grimorio("Ataque: <script>. Defesa: proteja-se."), cardType: "magia" as const };
    expect(renderCardEffect(card, escapeHtml)).toBe("<p>Ataque: &lt;script&gt;. Defesa: proteja-se.</p>");
    expect(renderCardEffect(grimorio(card.effect), escapeHtml)).toContain("&lt;script&gt;");
  });
});
