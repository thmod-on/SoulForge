import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { CardDefinition } from "../domain/types";
import { getCardArtwork } from "./cardArtwork";

const card: CardDefinition = {
  id: "card.hope-fear.dread.voice-of-dread",
  type: "card",
  packId: "test",
  name: "Voz do Pavor",
  summary: "",
  domainId: "domain.hope-fear.dread",
  tier: 1,
  cardType: "acao",
  effect: ""
};

describe("card artwork", () => {
  it.each([
    ["card.core.arcana.p1-1", "rune-ward.webp"],
    ["card.core.arcana.p1-2", "unleash-chaos.webp"],
    ["card.core.arcana.p1-3", "wall-walk.webp"],
    ["card.core.arcana.p4-1", "cinder-grasp.webp"],
    ["card.core.arcana.p4-2", "floating-eye.webp"],
    ["card.core.blade.p1-4", "get-back-up.webp"],
    ["card.core.blade.p1-5", "not-good-enough.webp"],
    ["card.core.blade.p1-6", "whirlwind.webp"],
    ["card.core.blade.p4-4", "reckless.webp"],
    ["card.core.bone.p1-7", "deft-maneuvers.webp"],
    ["card.core.bone.p1-8", "i-see-it-coming.webp"],
    ["card.core.bone.p1-9", "untouchable.webp"],
    ["card.core.bone.p4-5", "ferocity.webp"],
    ["card.core.bone.p4-6", "strategic-approach.webp"],
    ["card.core.codex.p2-1", "book-of-ava.webp"],
    ["card.core.codex.p2-2", "book-of-illiat.webp"],
    ["card.core.codex.p2-3", "book-of-tyfar.webp"],
    ["card.core.codex.p4-7", "book-of-sitil.webp"],
    ["card.core.codex.p4-8", "book-of-vagras.webp"],
    ["card.core.grace.p2-4", "deft-deceiver.webp"],
    ["card.core.grace.p2-5", "enrapture.webp"],
    ["card.core.grace.p2-6", "inspirational-words.jpg"],
    ["card.core.grace.p5-1", "troublemaker.webp"],
    ["card.core.midnight.p2-7", "pick-and-pull.webp"],
    ["card.core.midnight.p2-8", "rain-of-blades.webp"],
    ["card.core.sage.p3-1", "gifted-tracker.webp"],
    ["card.core.sage.p3-2", "natures-tongue.webp"],
    ["card.core.sage.p3-3", "vicious-entangle.webp"],
    ["card.core.splendor.p3-4", "bolt-beacon.webp"],
    ["card.core.splendor.p3-5", "mending-touch.webp"],
    ["card.core.splendor.p3-6", "reassurance.webp"],
    ["card.core.splendor.p5-6", "final-words.webp"],
    ["card.core.valor.p3-7", "barebones.webp"],
    ["card.core.valor.p3-8", "forceful-push.webp"],
    ["card.core.valor.p3-9", "i-am-your-shield.webp"],
    ["card.core.valor.p5-8", "body-basher.webp"],
    ["card.hope-fear.dread.voice-of-dread", "voice-of-dread.jpg"],
    ["card.hope-fear.dread.blighting-strike", "blighting-strike.webp"],
    ["card.hope-fear.dread.hideous-retribution", "hideous-retribution.webp"],
    ["card.hope-fear.dread.umbral-veil", "umbral-veil.webp"],
    ["card.hope-fear.dread.siphon-essence", "siphon-essence.jpg"],
    ["card.core.grace.p6-9", "hypnotic-shimmer.jpg"],
    ["card.hope-fear.dread.chains-of-affliction", "chains-of-affliction.jpg"],
    ["card.hope-fear.dread.spectral-mist", "spectral-mist.jpg"]
  ])("resolves %s to an existing original asset", (id, file) => {
    expect(getCardArtwork({ ...card, id })).toContain(file);
    expect(existsSync(new URL(`../../public/assets/cards/generic/${file}`, import.meta.url))).toBe(true);
  });

  it.each([
    ["card.core.arcana.p1-1", "20261026-r2"],
    ["card.core.arcana.p1-3", "20261026-r2"],
    ["card.core.arcana.p4-1", "cinder-grasp-r1"],
    ["card.core.arcana.p4-2", "floating-eye-r1"],
    ["card.core.blade.p1-4", "20261026-r2"],
    ["card.core.blade.p1-5", "20261026-r3"],
    ["card.core.blade.p1-6", "20261027-r8"],
    ["card.core.blade.p4-4", "reckless-r1"],
    ["card.core.bone.p1-7", "20261027-r1"],
    ["card.core.bone.p1-8", "20261027-r1"],
    ["card.core.bone.p1-9", "20261027-r1"],
    ["card.core.bone.p4-5", "ferocity-r1"],
    ["card.core.bone.p4-6", "strategic-approach-r1"],
    ["card.core.codex.p4-7", "20261027-r1"],
    ["card.core.codex.p4-8", "20261027-r1"],
    ["card.core.codex.p2-1", "20261011-r2"],
    ["card.core.midnight.p2-7", "20261108-r1"],
    ["card.core.midnight.p2-8", "20261108-r1"],
    ["card.core.grace.p5-1", "troublemaker-r1"],
    ["card.core.splendor.p3-6", "20261011-r3"],
    ["card.core.splendor.p5-6", "final-words-r1"],
    ["card.core.valor.p3-7", "20261017-r3"],
    ["card.core.valor.p5-8", "body-basher-r1"],
    ["card.core.sage.p3-1", "20261027-r3"],
    ["card.core.sage.p3-2", "20261027-r2"],
    ["card.core.sage.p3-3", "20261027-r2"],
    ["card.hope-fear.dread.blighting-strike", "20261027-r1"],
    ["card.hope-fear.dread.hideous-retribution", "hideous-retribution-r1"],
    ["card.hope-fear.dread.umbral-veil", "20261027-r2"]
  ])("versions the revised fallback artwork for %s", (id, revision) => {
    expect(getCardArtwork({ ...card, id })).toContain(`?v=${revision}`);
  });

  it("preserves artwork provided by a definition", () => {
    expect(getCardArtwork({ ...card, image: "custom.webp" })).toBe("custom.webp");
    expect(getCardArtwork({ ...card, image: "custom.webp" }, "thumbnail")).toBe("custom.webp");
  });

  it("uses the Body Basher thumbnail while preserving custom artwork", () => {
    const bodyBasher = { ...card, id: "card.core.valor.p5-8" };
    expect(getCardArtwork(bodyBasher, "thumbnail")).toContain("body-basher.thumb.webp?v=body-basher-r1");
    expect(getCardArtwork({ ...bodyBasher, image: "custom.webp" }, "thumbnail")).toBe("custom.webp");
  });

  it("uses the Hideous Retribution thumbnail while preserving custom artwork", () => {
    const retribution = { ...card, id: "card.hope-fear.dread.hideous-retribution" };
    expect(getCardArtwork(retribution, "thumbnail")).toContain("hideous-retribution.thumb.webp?v=hideous-retribution-r1");
    expect(getCardArtwork({ ...retribution, image: "custom.webp" }, "thumbnail")).toBe("custom.webp");
  });

  it("uses the Troublemaker thumbnail while preserving custom artwork", () => {
    const troublemaker = { ...card, id: "card.core.grace.p5-1" };
    expect(getCardArtwork(troublemaker, "thumbnail")).toContain("troublemaker.thumb.webp?v=troublemaker-r1");
    expect(getCardArtwork({ ...troublemaker, image: "custom.webp" }, "thumbnail")).toBe("custom.webp");
  });

  it("uses the Reckless thumbnail while preserving custom artwork", () => {
    const reckless = { ...card, id: "card.core.blade.p4-4" };
    expect(getCardArtwork(reckless, "thumbnail")).toContain("reckless.thumb.webp?v=reckless-r1");
    expect(getCardArtwork({ ...reckless, image: "custom.webp" }, "thumbnail")).toBe("custom.webp");
  });

  it("uses the smaller image for a materialized fallback without changing the detail", () => {
    const fallback = getCardArtwork(card);
    expect(fallback).toContain("voice-of-dread.jpg");
    expect(getCardArtwork({ ...card, image: fallback }, "thumbnail")).toContain("voice-of-dread.thumb.webp");
    expect(getCardArtwork({ ...card, image: fallback })).toBe(fallback);
  });

  it("does not assign artwork to an unrelated card", () => {
    expect(getCardArtwork({ ...card, id: "card.other" })).toBeUndefined();
  });
});
