import { beforeEach, describe, expect, it } from "vitest";
import { AURAS, getAura, tierOf } from "./auras";
import { BIOMES, canRollInBiome, type BiomeId } from "./biomes";
import { applyRoll, cutsceneDuration, initialState, loadState, rollAura, saveState } from "./engine";

const additions: [string, number, BiomeId | null][] = [
  ["blossom", 3_333, null],
  ["wildfire", 18_000, null],
  ["voltage", 90_000, null],
  ["monsoon", 650_000, null],
  ["phantom", 2_500_000, null],
  ["absolute-zero", 12_000_000, null],
  ["overdrive", 75_000_000, null],
  ["extinction", 450_000_000, null],
  ["chronos", 6_000_000_000, null],
  ["ragnarok", 75_000_000_000, null],
  ["seraphim", 180_000_000_000, null],
  ["null-sovereign", 500_000_000_000, null],
  ["drowned", 120_000_000, "sea"],
  ["poseidon", 60_000_000_000, "sea"],
  ["cinder", 200_000_000, "rift"],
  ["apocalypse", 90_000_000_000, "rift"],
  ["comet", 600_000_000, "stellar"],
  ["astral-king", 120_000_000_000, "stellar"],
];

describe("expanded aura catalogue", () => {
  beforeEach(() => localStorage.clear());

  it.each(additions)("%s has its stated odds and rolls only in eligible biomes", (id, chance, home) => {
    const aura = getAura(id);
    expect(aura.id).toBe(id);
    expect(aura.chance).toBe(chance);
    for (const biome of BIOMES) {
      expect(canRollInBiome(aura, biome.id)).toBe(home === null || home === biome.id);
      if (home !== null && home !== biome.id) continue;
      const pool = AURAS.filter((a) => a.id !== "common" && canRollInBiome(a, biome.id)).sort((a, b) => b.chance - a.chance);
      const index = pool.findIndex((a) => a.id === id);
      let calls = 0;
      expect(rollAura(1, () => calls++ === index ? 0 : 0.999, biome.id).id).toBe(id);
    }
  });

  it("stores and remembers all 18 new aura types after reloading", () => {
    let state = { ...initialState(), maxSlots: 24 };
    for (const [id] of additions) state = applyRoll(state, getAura(id)).state;
    saveState(state);
    const loaded = loadState();
    for (const [id] of additions) {
      expect(loaded.storage[id]).toBe(1);
      expect(loaded.discovered).toContain(id);
    }
  });

  it("gives the six new blackout auras the full intro and ten-second scene even on quick roll", () => {
    for (const id of ["ragnarok", "seraphim", "null-sovereign", "poseidon", "apocalypse", "astral-king"]) {
      const aura = getAura(id);
      expect(cutsceneDuration(tierOf(aura.chance), true, aura.chance)).toBe(14_000);
    }
  });
});
describe("expanded aura catalogue (150 new auras)", () => {
  it("keeps every aura id and display name unique", () => {
    const ids = AURAS.map((a) => a.id);
    const names = AURAS.map((a) => a.name);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(names).size).toBe(names.length);
  });

  it("holds at least 220 rollable auras from 1 in 2 up to quadrillion odds", () => {
    expect(AURAS.length).toBeGreaterThanOrEqual(220);
    expect(Math.min(...AURAS.map((a) => a.chance))).toBe(2);
    expect(Math.max(...AURAS.map((a) => a.chance))).toBeGreaterThanOrEqual(1e15);
  });

  it("spreads the new auras over every rarity band", () => {
    const bands: readonly (readonly [number, number])[] = [
      [1, 100],
      [100, 1_000],
      [1_000, 100_000],
      [100_000, 10_000_000],
      [10_000_000, 1_000_000_000],
      [1_000_000_000, 100_000_000_000],
      [100_000_000_000, Infinity],
    ];
    for (const [lo, hi] of bands) {
      expect(AURAS.filter((a) => a.chance >= lo && a.chance < hi).length).toBeGreaterThan(2);
    }
  });

  it("gives the new rare auras a cutscene theme and the rarest ones a finale", () => {
    for (const id of ["ember", "clover", "moonstone"]) {
      expect(getAura(id).theme).toBeUndefined();
    }
    for (const id of ["pyreking", "frostmonarch", "glitchking", "star-eidolon", "void-apex", "sandstone"]) {
      expect(getAura(id).theme).toBeDefined();
    }
    for (const id of ["tempest-regent", "abyss-overlord", "solstice-prime", "plague-deity", "celestia", "genesis-prime"]) {
      expect(getAura(id).finale).toBeDefined();
      expect(getAura(id).chance).toBeGreaterThanOrEqual(1e11);
    }
  });

  it("can roll a new aura in every biome", () => {
    for (const id of ["clover", "sandstone", "thornlord", "nature-regent"]) {
      const aura = getAura(id);
      for (const biome of BIOMES) expect(canRollInBiome(aura, biome.id)).toBe(true);
    }
  });
});
