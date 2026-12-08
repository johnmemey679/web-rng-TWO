import { describe, expect, it } from "vitest";
import {
  POTIONS,
  POTION_ORDER,
  activePotionBonus,
  activePotions,
  effectRemaining,
  getLuck,
  getSpeed,
  initialState,
  isOneRollPotion,
  ownedPotions,
  potionCount,
  randomPotion,
  tickEffects,
  usePotion,
  type GameState,
  type PotionKind,
} from "./engine";

function withPotions(potions: Partial<Record<PotionKind, number>>, base: GameState = initialState()): GameState {
  return { ...base, potions: { ...base.potions, ...potions } };
}

function withEffects(effects: Partial<Record<keyof GameState["effects"], number>>, base: GameState = initialState()): GameState {
  return { ...base, effects: { ...base.effects, ...effects } };
}

describe("potion catalogue", () => {
  it("has the tiered luck and speed potions plus the two one-roll potions", () => {
    expect(POTION_ORDER).toEqual(["luck", "luck2", "luck3", "fortune", "speed", "speed2", "speed3", "heavenly", "oblivion"]);
    expect(POTIONS.luck2.name).toBe("Lucky II Potion");
    expect(POTIONS.luck3.name).toBe("Lucky III Potion");
    expect(POTIONS.speed2.name).toBe("Speed II Potion");
    expect(POTIONS.speed3.name).toBe("Speed III Potion");
    // Stronger tiers are strictly stronger and last longer.
    expect(POTIONS.luck3.bonus).toBeGreaterThan(POTIONS.luck2.bonus);
    expect(POTIONS.luck2.bonus).toBeGreaterThan(POTIONS.luck.bonus);
    expect(POTIONS.speed3.bonus).toBeGreaterThan(POTIONS.speed2.bonus);
    expect(POTIONS.speed2.bonus).toBeGreaterThan(POTIONS.speed.bonus);
    expect(POTIONS.luck3.durationMs).toBeGreaterThan(POTIONS.luck.durationMs);
    expect(POTIONS.speed3.durationMs).toBeGreaterThan(POTIONS.speed.durationMs);
  });

  it("separates timed potions from the one-roll potions", () => {
    for (const k of POTION_ORDER) {
      const oneRoll = k === "heavenly" || k === "oblivion";
      expect(isOneRollPotion(k)).toBe(oneRoll);
      expect(effectRemaining(initialState(), k)).toBe(0);
    }
  });
});

describe("potion inventory only shows owned potions", () => {
  it("lists nothing for a player with zero potions", () => {
    expect(ownedPotions(initialState())).toEqual([]);
    expect(potionCount(initialState())).toBe(0);
  });

  it("hides potions whose count is zero and keeps the ones above zero", () => {
    const s = withPotions({ luck: 1, speed3: 0, heavenly: 2 });
    expect(ownedPotions(s)).toEqual(["luck", "heavenly"]);
    expect(potionCount(s)).toBe(3);
  });

  it("stops listing a potion once its last copy is used", () => {
    let s = withPotions({ speed2: 1 });
    expect(ownedPotions(s)).toEqual(["speed2"]);
    s = usePotion(s, "speed2");
    expect(ownedPotions(s)).toEqual([]);
    expect(potionCount(s)).toBe(0);
  });

  it("ignores potion ids missing from an older save instead of showing them", () => {
    const legacy = { ...initialState(), potions: { luck: 1 } as Record<PotionKind, number> };
    expect(ownedPotions(legacy)).toEqual(["luck"]);
    expect(potionCount(legacy)).toBe(1);
  });
});

describe("tiered potion effects", () => {
  it("starts the tier timer when a potion is used and counts it down", () => {
    let s = usePotion(withPotions({ luck3: 1 }), "luck3");
    expect(s.effects.luck3).toBe(POTIONS.luck3.durationMs);
    expect(effectRemaining(s, "luck3")).toBe(POTIONS.luck3.durationMs);
    expect(activePotions(s).map((p) => p.kind)).toEqual(["luck3"]);
    s = tickEffects(s, 5_000);
    expect(s.effects.luck3).toBe(POTIONS.luck3.durationMs - 5_000);
    s = tickEffects(s, POTIONS.luck3.durationMs);
    expect(s.effects.luck3).toBe(0);
    expect(activePotions(s)).toEqual([]);
  });

  it("applies the tier bonus to luck without stacking two tiers", () => {
    const base = getLuck(initialState(), false, 1);
    const tier3 = getLuck(withEffects({ luck3: 60_000 }), false, 1);
    expect(tier3 - base).toBeCloseTo(POTIONS.luck3.bonus, 6);
    const both = withEffects({ luck3: 60_000, luck: 60_000 });
    expect(activePotionBonus(both, "luck")).toBe(POTIONS.luck3.bonus);
    expect(getLuck(both, false, 1) - base).toBeCloseTo(POTIONS.luck3.bonus, 6);
  });

  it("applies the speed tier bonus to roll speed only", () => {
    const base = getSpeed(initialState(), 1);
    const s = withEffects({ speed3: 60_000 });
    expect(getSpeed(s, 1) - base).toBeCloseTo(POTIONS.speed3.bonus, 6);
    expect(getLuck(s, false, 1)).toBeCloseTo(getLuck(initialState(), false, 1), 6);
  });

  it("keeps both a luck and a speed timer running at the same time", () => {
    const s = withEffects({ luck2: 30_000, speed: 45_000 });
    expect(activePotions(s).map((p) => p.kind)).toEqual(["luck2", "speed"]);
    const ticked = tickEffects(s, 1_000);
    expect(ticked.effects.luck2).toBe(29_000);
    expect(ticked.effects.speed).toBe(44_000);
  });

  it("returns the same state when no timer is running", () => {
    const s = initialState();
    expect(tickEffects(s, 1_000)).toBe(s);
  });
});

describe("one-roll potions", () => {
  it("arms the next roll and blocks a second arm until it is spent", () => {
    const s = usePotion(withPotions({ heavenly: 2 }), "heavenly");
    expect(s.oneRollPotion).toBe("heavenly");
    expect(s.potions.heavenly).toBe(1);
    expect(usePotion(s, "oblivion")).toBe(s);
  });

  it("does nothing when the potion is not owned", () => {
    const s = initialState();
    expect(usePotion(s, "oblivion")).toBe(s);
  });
});

describe("falling potion odds", () => {
  it("keeps the mega potions rare", () => {
    expect(randomPotion(() => 0.00049)).toBe("oblivion");
    expect(randomPotion(() => 0.0005)).toBe("heavenly");
    expect(randomPotion(() => 0.00549)).toBe("heavenly");
  });

  it("can drop every tier", () => {
    expect(randomPotion(() => 0.0055)).toBe("luck");
    expect(randomPotion(() => 0.5)).toBe("speed");
    expect(randomPotion(() => 0.8)).toBe("luck2");
    expect(randomPotion(() => 0.9)).toBe("speed2");
    expect(randomPotion(() => 0.96)).toBe("luck3");
    expect(randomPotion(() => 0.99)).toBe("speed3");
    const seen = new Set<PotionKind>();
    for (let i = 0; i < 100_000; i += 1) seen.add(randomPotion());
    // Fortune is merchant-exclusive, so falling drops never include it.
    expect(seen.size).toBe(POTION_ORDER.length - 1);
    expect(seen.has("fortune")).toBe(false);
  });
});
