import { beforeEach, describe, expect, it } from "vitest";
import { AURAS, getAura } from "./auras";
import { BIOMES, biomeLuck, canRollInBiome, type BiomeId } from "./biomes";
import { initialState, loadState, rollAura, saveState } from "./engine";

const exclusives: [string, BiomeId, number][] = [
  ["leviathan", "sea", 500_000_000],
  ["permafrost", "sea", 3_000_000_000],
  ["ocean-sovereign", "sea", 30_000_000_000],
  ["hellfire", "rift", 500_000_000],
  ["ashen-king", "rift", 5_000_000_000],
  ["infernal-emperor", "rift", 30_000_000_000],
  ["stardust", "stellar", 750_000_000],
  ["pulsar", "stellar", 8_000_000_000],
  ["cosmic-monarch", "stellar", 40_000_000_000],
];

describe("biome rolling", () => {
  it.each(exclusives)("%s only rolls in %s with its exact catalogue odds", (id, home, chance) => {
    const aura = getAura(id);
    expect(aura.chance).toBe(chance);
    for (const biome of BIOMES) expect(canRollInBiome(aura, biome.id)).toBe(biome.id === home);
    const eligible = AURAS.filter((a) => canRollInBiome(a, home) && a.id !== "common").sort((a, b) => b.chance - a.chance);
    const targetIndex = eligible.findIndex((a) => a.id === id);
    let call = 0;
    expect(rollAura(1, () => call++ === targetIndex ? 0 : 0.999, home).id).toBe(id);
  });

  it("never evaluates exclusive aura RNG checks outside their biome", () => {
    for (const biome of BIOMES) {
      let calls = 0;
      expect(rollAura(1, () => { calls++; return 0.999; }, biome.id).id).toBe("common");
      expect(calls).toBe(AURAS.filter((a) => a.id !== "common" && !a.fusionOnly && (!a.biomeOnly || a.biomeOnly === biome.id)).length);
    }
  });

  it("doubles only matching theme odds, including at the RNG boundary", () => {
    const aura = getAura("ocean-sovereign");
    expect(biomeLuck(aura, "sea")).toBe(2);
    expect(biomeLuck(getAura("curse"), "sea")).toBe(1);
    expect(biomeLuck(aura, "void")).toBe(1);
    const pool = AURAS.filter((a) => canRollInBiome(a, "sea") && a.id !== "common").sort((a, b) => b.chance - a.chance);
    const index = pool.findIndex((a) => a.id === aura.id);
    let call = 0;
    expect(rollAura(1, () => call++ === index ? 1.5 / aura.chance : 0.999, "sea").id).toBe(aura.id);
    call = 0;
    expect(rollAura(1, () => call++ === index ? 2 / aura.chance : 0.999, "sea").id).toBe("common");
  });

  it("keeps normal auras available and fusion rewards excluded everywhere", () => {
    for (const biome of BIOMES) {
      expect(canRollInBiome(getAura("curse"), biome.id)).toBe(true);
      expect(canRollInBiome(getAura("fusion-boundless"), biome.id)).toBe(false);
    }
  });
});

describe("saved dimension", () => {
  beforeEach(() => localStorage.clear());
  it("starts in White Void and remembers travel after reload", () => {
    expect(initialState().biome).toBe("void");
    saveState({ ...initialState(), biome: "sea" });
    expect(loadState().biome).toBe("sea");
  });
  it("migrates old and invalid saves to White Void", () => {
    localStorage.setItem("aura-rng-save-v1", JSON.stringify({ coins: 42 }));
    expect(loadState().biome).toBe("void");
    expect(loadState().coins).toBe(42);
    localStorage.setItem("aura-rng-save-v1", JSON.stringify({ biome: "invalid" }));
    expect(loadState().biome).toBe("void");
  });
});