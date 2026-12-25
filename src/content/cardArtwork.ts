import type { CardDefinition, GameMarkerDefinition } from "../domain/types";
import { getOfficialCardMarkers } from "./officialCardMarkers";
import { cardArtworkById } from "./cardArtwork.generated";

/** Presentation-only fallback for original SoulForge artwork; never persists it in imported definitions. */
export function getCardArtwork(card: CardDefinition): string | undefined {
  if (card.image?.trim()) return card.image;
  const artwork = cardArtworkById[card.id];
  if (!artwork) return undefined;
  const revision = artwork.revision ? "?v=" + artwork.revision : "";
  return import.meta.env.BASE_URL + artwork.detail + revision;
}

export function applyCardContentDefaults(card: CardDefinition, markerOverride?: GameMarkerDefinition[]): CardDefinition {
  return {
    ...card,
    image: getCardArtwork(card),
    gameMarkers: markerOverride ?? getOfficialCardMarkers(card) ?? card.gameMarkers
  };
}
