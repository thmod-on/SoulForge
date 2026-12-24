import type { CardDefinition } from "../../domain/types";

type EffectSection = { title: string; description: string };

/** Grimórios antigos guardam os títulos das magias no próprio texto do efeito. */
function grimorioSections(effect: string): EffectSection[] | undefined {
  const heading = /(?:^|\.\s+)([\p{Lu}][\p{L}]*(?:\s+(?:[\p{Lu}][\p{L}]*|de|da|do|dos|das|e)){0,4}):\s+/gu;
  const matches = [...effect.matchAll(heading)];
  if (matches.length < 2 || matches.length > 3 || matches[0].index !== 0) return undefined;

  const sections = matches.map((match, index) => ({
    title: match[1],
    description: effect.slice(match.index! + match[0].length, index + 1 < matches.length ? matches[index + 1].index! + 1 : undefined).trim()
  }));
  return sections.every((section) => section.description) ? sections : undefined;
}

export function renderCardEffect(card: CardDefinition, escapeHtml: (value: string) => string): string {
  const effect = card.effect?.trim() || card.summary?.trim() || "Nenhuma descrição disponível.";
  const sections = card.cardType === "grimório" ? grimorioSections(effect) : undefined;
  if (!sections) return `<p>${escapeHtml(effect)}</p>`;

  return `<ul class="card-effect-list">${sections.map(({ title, description }) => `<li><strong>${escapeHtml(title)}</strong><p>${escapeHtml(description)}</p></li>`).join("")}</ul>`;
}
