import { describe, expect, it } from "vitest";
import { initialState, consumeRollPotion, usePotion, getLuck, collectPotion, loadState, saveState, randomPotion } from "./engine";
import { receiveGift, validGift, type GiftEvent } from "./gifts";

describe("online server gifts", () => {
  const gift: GiftEvent = { id: "coins-1", at: 2000, kind: "coins", amount: 50_000 };
  it("gives 50,000 coins exactly once to an online player", () => {
    const s = receiveGift(initialState(), gift, 1000);
    expect(s.coins).toBe(50_000);
    expect(receiveGift(s, gift, 1000).coins).toBe(50_000);
  });
  it("does not give earlier gifts to new arrivals", () => {
    expect(receiveGift(initialState(), gift, 3000).coins).toBe(0);
  });
  it("gifts Curse despite full storage and auto-delete", () => {
    const s = { ...initialState(), maxSlots: 1, storage: { common: 1 }, autoDeleteBelow: 1_000_000_000_000 };
    const next = receiveGift(s, { id: "curse-1", at: 2000, kind: "aura", auraId: "curse" }, 1000);
    expect(next.storage["curse"]).toBe(1);
    expect(next.storage["common"]).toBe(1);
    expect(next.maxSlots).toBe(2);
    expect(next.discovered).toContain("curse");
    expect(next.rolls).toBe(0);
  });
  it("validates gifts and caps coin/potion amounts", () => {
    expect(validGift({ kind: "coins", amount: 10_000_001 })).toBeNull();
    expect(validGift({ kind: "potion", potion: "oblivion", amount: 101 })).toBeNull();
    expect(validGift({ kind: "aura", auraId: "missing" })).toBeNull();
    expect(validGift({ kind: "potion", potion: "heavenly", amount: 1 })).toEqual({ kind: "potion", potion: "heavenly", amount: 1 });
  });
  it("remembers received gifts across reload", () => {
    saveState(receiveGift(initialState(), gift, 1000));
    expect(receiveGift(loadState(), gift, 1000).coins).toBe(50_000);
  });
});

describe("one-roll mega potions", () => {
  it("Heavenly grants 100,000x for exactly one roll", () => {
    const s = usePotion(collectPotion(initialState(), "heavenly"), "heavenly");
    expect(getLuck(s)).toBe(100_000);
    expect(s.potions.heavenly).toBe(0);
    expect(getLuck(consumeRollPotion(s))).toBe(1);
  });
  it("Oblivion grants 1,000,000x for exactly one roll", () => {
    const s = usePotion(collectPotion(initialState(), "oblivion"), "oblivion");
    expect(getLuck(s)).toBe(1_000_000);
    expect(getLuck(consumeRollPotion(s))).toBe(1);
  });
  it("does not waste or stack another potion while one is armed", () => {
    const s = usePotion({ ...initialState(), potions: { ...initialState().potions, heavenly: 1, oblivion: 1 } }, "heavenly");
    expect(usePotion(s, "oblivion")).toBe(s);
    expect(s.potions.oblivion).toBe(1);
  });
  it("persists an armed potion and migrates older saves", () => {
    localStorage.setItem("aura-rng-save-v1", JSON.stringify({ potions: { luck: 2, speed: 3 } }));
    expect(loadState().potions).toEqual({ ...initialState().potions, luck: 2, speed: 3 });
    saveState(usePotion(collectPotion(initialState(), "oblivion"), "oblivion"));
    expect(loadState().oneRollPotion).toBe("oblivion");
  });
  it("includes both ultra-rare bottles in natural drops", () => {
    expect(randomPotion(() => 0.00049)).toBe("oblivion");
    expect(randomPotion(() => 0.0005)).toBe("heavenly");
    expect(randomPotion(() => 0.00549)).toBe("heavenly");
    expect(randomPotion(() => 0.0055)).toBe("luck");
  });
});