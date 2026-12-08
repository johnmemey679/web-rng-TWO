import { describe, expect, it } from "vitest";
import {
  AURAS,
  GLOBAL_MIN_CHANCE,
  GLOBAL_TOP_N,
  ROLLABLE_BY_RARITY,
  getAura,
  isGlobalRoll,
  oddsLabel,
  rarityRank,
} from "./auras";
import { EMPTY_SERVER, rareMessage, readRares } from "./server";
import { RARE_HISTORY, rareEventFor, reportRoll } from "./store.server";

const NOW = 1_700_000_000_000;
const base = () => ({ ...EMPTY_SERVER, rares: [] });

const byName = (name: string) => AURAS.find((a) => a.name === name)!;

describe("global rare rolls", () => {
  it("announces the ten rarest auras", () => {
    const top = ROLLABLE_BY_RARITY.slice(0, GLOBAL_TOP_N).map((a) => a.name);
    expect(top).toEqual([
      "Apex of All",
      "The Unwritten",
      "Genesis Prime",
      "Infinite Dawn",
      "Zenith Prime",
      "Finality",
      "Creation",
      "Astral Apex",
      "Omni",
      "Endless Night",
    ]);
    expect(top.every((name) => isGlobalRoll(byName(name)))).toBe(true);
  });

  it("keeps everything below the top ten quiet", () => {
    const eleventh = ROLLABLE_BY_RARITY[GLOBAL_TOP_N];
    expect(eleventh).toBeDefined();
    expect(isGlobalRoll(eleventh!)).toBe(false);
    expect(isGlobalRoll(getAura("common"))).toBe(false);
    expect(isGlobalRoll(getAura("omega"))).toBe(false);
  });

  it("announces 1 in a quadrillion even without a rank", () => {
    const synthetic = { ...getAura("common"), id: "synthetic", name: "Synthetic", chance: GLOBAL_MIN_CHANCE };
    expect(isGlobalRoll(synthetic)).toBe(true);
    expect(rarityRank(synthetic)).toBeNull();
  });

  it("leaves fusion-only auras out", () => {
    const fusion = getAura("fusion-boundless");
    expect(fusion.fusionOnly).toBe(true);
    expect(isGlobalRoll(fusion)).toBe(false);
  });

  it("prints readable odds", () => {
    expect(oddsLabel(30_000_000_000)).toBe("1 in 30 billion");
    expect(oddsLabel(1_638_400_000_000_000)).toBe("1 in 1.64 quadrillion");
    expect(oddsLabel(500_000)).toBe("1 in 500,000");
    expect(oddsLabel(1_600)).toBe("1 in 1,600");
  });

  it("builds the chat line with player, aura, odds and rank", () => {
    const event = rareEventFor(base(), { player: "bob", aura: "apex-of-all" }, NOW);
    expect(event).not.toBeNull();
    expect(event!.rank).toBe(1);
    expect(rareMessage(event!)).toBe("[GLOBAL] bob HAS GOTTEN Apex of All (1 in 3.28 quadrillion · #1 RAREST)");
  });

  it("refuses common rolls and unknown auras", () => {
    expect(rareEventFor(base(), { player: "bob", aura: "common" }, NOW)).toBeNull();
    expect(rareEventFor(base(), { player: "bob", aura: "not-an-aura" }, NOW)).toBeNull();
    expect(rareEventFor(base(), { player: "bob", aura: "" }, NOW)).toBeNull();
    expect(rareEventFor(base(), {}, NOW)).toBeNull();
  });

  it("cleans the player name", () => {
    const messy = rareEventFor(base(), { player: `  <${"x".repeat(40)}>  `, aura: "omni" }, NOW);
    expect(messy!.player.length).toBeLessThanOrEqual(20);
    expect(messy!.player).not.toContain("<");
    expect(rareEventFor(base(), { player: "", aura: "omni" }, NOW)!.player).toBe("A player");
  });

  it("does not repeat the same roll twice in a row", () => {
    const first = rareEventFor(base(), { player: "bob", aura: "omni" }, NOW)!;
    const s = { ...base(), rares: [first] };
    expect(rareEventFor(s, { player: "bob", aura: "omni" }, NOW + 200)).toBeNull();
    expect(rareEventFor(s, { player: "bob", aura: "omni" }, NOW + 5_000)).not.toBeNull();
    expect(rareEventFor(s, { player: "amy", aura: "omni" }, NOW + 200)).not.toBeNull();
  });

  it("publishes reports through the shared state and caps the history", () => {
    const first = reportRoll({ player: "Zed", aura: "apex-of-all" });
    expect(first.rares.length).toBeGreaterThan(0);
    expect(first.rares[first.rares.length - 1]!.player).toBe("Zed");

    const dup = reportRoll({ player: "Zed", aura: "apex-of-all" });
    expect(dup.rares.length).toBe(first.rares.length);

    const common = reportRoll({ player: "Zed", aura: "common" });
    expect(common.rares.length).toBe(first.rares.length);

    for (let i = 0; i < RARE_HISTORY + 3; i++) {
      reportRoll({ player: `p${i}`, aura: ROLLABLE_BY_RARITY[i % GLOBAL_TOP_N]!.id });
    }
    expect(reportRoll({ player: "last", aura: "omni" }).rares.length).toBe(RARE_HISTORY);
  });

  it("ignores malformed rare history", () => {
    expect(readRares(null)).toEqual([]);
    expect(readRares([{ id: "x" }, null, { id: "y", aura: "Omni", chance: 2.56e13 }]).length).toBe(1);
  });
});
