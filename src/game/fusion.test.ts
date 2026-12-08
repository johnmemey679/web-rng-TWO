import { describe, expect, it, vi } from "vitest";
import { AURAS } from "./auras";
import { initialState, loadState, rollAura, saveState, type GameState } from "./engine";
import { fuseAuras, fusionError, fusionPool } from "./fusion";

const stocked = (): GameState => ({ ...initialState(), storage: { common: 4, uncommon: 2, infinity: 1, curse: 1 } });

describe("aura fusion", () => {
  it("accepts 2, 3 or 4 offerings and rejects 1 or 5", () => {
    const s = stocked();
    for (const n of [2, 3, 4]) expect(fusionError(s, Array<string>(n).fill("common"))).toBeNull();
    for (const n of [1, 5]) expect(fuseAuras(s, Array<string>(n).fill("common"), () => 0).ok).toBe(false);
  });
  it("does not consume missing or over-selected copies", () => {
    const s = stocked();
    expect(fuseAuras(s, ["curse", "curse"], () => 0).state).toBe(s);
    expect(fuseAuras(s, ["missing", "common"], () => 0).state).toBe(s);
  });
  it("uses exact 50%, 35%, 10%, 5% odds for two offerings", () => {
    expect(fusionPool(["common", "uncommon"]).outcomes.map((o) => o.percent)).toEqual([50, 35, 10, 5]);
    for (const [sample, id] of [[0, "fusion-alloy"], [0.4999, "fusion-alloy"], [0.5, "fusion-resonance"], [0.85, "fusion-chimera"], [0.95, "fusion-cataclysm"]] as const) {
      const result = fuseAuras(stocked(), ["common", "uncommon"], () => sample);
      expect(result.ok && result.aura.id).toBe(id);
    }
  });
  it("improves jackpot odds to 8% for three and 10% for four", () => {
    expect(fusionPool(["common", "common", "common"]).outcomes.map((o) => o.percent)).toEqual([45, 35, 12, 8]);
    expect(fusionPool(["common", "common", "common", "common"]).outcomes.map((o) => o.percent)).toEqual([40, 35, 15, 10]);
  });
  it("every pool totals 100% for all allowed counts", () => {
    for (const ids of [["common", "common"], ["common", "common", "common"], ["common", "common", "common", "common"], ["infinity", "curse"], ["glitch", "arcane"]]) {
      expect(fusionPool(ids).outcomes.reduce((sum, o) => sum + o.percent, 0)).toBe(100);
    }
  });
  it("requires all offerings at 1M or above for Ascendant", () => {
    expect(fusionPool(["glitch", "arcane"]).name).toBe("Ascendant fusion");
    expect(fusionPool(["infinity", "common"]).name).toBe("Elemental fusion");
  });
  it("Infinity plus Curse unlocks Boundless Void at 5%", () => {
    const pool = fusionPool(["curse", "infinity"]);
    expect(pool.outcomes.at(-1)).toMatchObject({ aura: { id: "fusion-boundless", chance: 1_000_000_000_000 }, percent: 5 });
    const result = fuseAuras(stocked(), ["curse", "infinity"], () => 0.95);
    expect(result.ok && result.aura.id).toBe("fusion-boundless");
    expect(result.state.storage["curse"]).toBeUndefined();
    expect(result.state.storage["infinity"]).toBeUndefined();
  });
  it("consumes selected copies and stores exactly one discovered reward without coins or rolls", () => {
    const s = stocked();
    const result = fuseAuras(s, ["common", "common"], () => 0);
    expect(result.ok).toBe(true);
    expect(result.state.storage["common"]).toBe(2);
    expect(result.state.storage["fusion-alloy"]).toBe(1);
    expect(result.state.discovered).toContain("fusion-alloy");
    expect(result.state.rolls).toBe(s.rolls);
    expect(result.state.coins).toBe(s.coins);
    expect(s.storage["common"]).toBe(4);
  });
  it("blocks full storage before consuming or drawing randomness", () => {
    const s = { ...stocked(), maxSlots: 4 };
    const rng = vi.fn(() => 0);
    expect(fuseAuras(s, ["common", "common"], rng).state).toBe(s);
    expect(rng).not.toHaveBeenCalled();
  });
  it("uses space freed by sacrifices even when storage starts full", () => {
    const s = { ...stocked(), maxSlots: 4 };
    const result = fuseAuras(s, ["curse", "infinity"], () => 0.95);
    expect(result.ok).toBe(true);
    expect(result.state.storage["fusion-boundless"]).toBe(1);
  });
  it("bypasses auto-delete for earned fusion auras", () => {
    const s = { ...stocked(), autoDeleteBelow: 1_000_000_000_001 };
    expect(fuseAuras(s, ["common", "common"], () => 0).state.storage["fusion-alloy"]).toBe(1);
  });
  it("keeps all six fusion auras out of normal rolls", () => {
    expect(AURAS.filter((a) => a.fusionOnly)).toHaveLength(6);
    expect(rollAura(1, () => 0).id).toBe("apex-of-all");
    expect(rollAura(1, () => 0.999).id).toBe("common");
  });
  it("persists the fusion reward through the existing save", () => {
    const result = fuseAuras(stocked(), ["common", "common"], () => 0);
    saveState(result.state);
    expect(loadState().storage["fusion-alloy"]).toBe(1);
    expect(loadState().discovered).toContain("fusion-alloy");
    localStorage.clear();
  });
  it("does not consume anything for invalid randomness", () => {
    const s = stocked();
    expect(fuseAuras(s, ["common", "common"], () => NaN).state).toBe(s);
  });
});