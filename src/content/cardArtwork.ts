import type { CardDefinition, GameMarkerDefinition } from "../domain/types";
import { getOfficialCardMarkers } from "./officialCardMarkers";
import { cardArtworkById } from "./cardArtwork.generated";

/** Presentation-only fallback for original SoulForge artwork; never persists it in imported definitions. */
export function getCardArtwork(card: CardDefinition, size: "detail" | "thumbnail" = "detail"): string | undefined {
  const artwork = cardArtworkById[card.id];
  if (!artwork) return card.image?.trim() ? card.image : undefined;
  const revision = artwork.revision ? "?v=" + artwork.revision : "";
  const fallbackDetail = import.meta.env.BASE_URL + artwork.detail + revision;
  const fallbackThumbnail = import.meta.env.BASE_URL + artwork.thumbnail + revision;
  if (card.image?.trim() && card.image !== fallbackDetail && card.image !== fallbackThumbnail) return card.image;
  return size === "thumbnail" ? fallbackThumbnail : fallbackDetail;
}

export function applyCardContentDefaults(card: CardDefinition, markerOverride?: GameMarkerDefinition[]): CardDefinition {
  return {
    ...card,
    image: getCardArtwork(card),
    gameMarkers: markerOverride ?? getOfficialCardMarkers(card) ?? card.gameMarkers
  };
}
