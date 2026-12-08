import { describe, expect, it } from "vitest";
import { AURAS, BLACKOUT_INTRO_MS, getAura, tierOf } from "./auras";
import { GEAR_BY_ID, GEARS } from "./gears";
import {
  applyRoll,
  buySlot,
  craftGear,
  cutsceneDuration,
  getLuck,
  getSpeed,
  initialState,
  isBonusRoll,
  rollAura,
  setAutoDelete,
  setSkipCutscenes,
  shouldSkipCutscene,
  slotCost,
  usePotion,
  collectPotion,
  type GameState,
} from "./engine";
import { liveServer, EMPTY_SERVER } from "./server";
import { WEATHER_BY_ID, rollTrait, WEATHERS } from "./weather";

describe("aura rng rules", () => {
  it("starts with 8 storage slots", () => {
    expect(initialState().maxSlots).toBe(8);
  });

  it("every 10th roll is a bonus roll with double luck", () => {
    expect(isBonusRoll(9)).toBe(true);
    expect(isBonusRoll(8)).toBe(false);
    expect(getLuck(initialState(), true)).toBe(2);
  });

  it("rolling gives coins", () => {
    const r = applyRoll(initialState(), getAura("common"));
    expect(r.state.coins).toBeGreaterThan(0);
  });

  it("a new aura type is lost when all 8 slots are full, but existing types still stack", () => {
    let s = initialState();
    const ids = ["common", "uncommon", "good", "natural", "rare", "divinus", "crystallized", "rage"];
    for (const id of ids) s = applyRoll(s, getAura(id)).state;
    const lost = applyRoll(s, getAura("topaz"));
    expect(lost.stored).toBe(false);
    expect(lost.state.storage["topaz"]).toBeUndefined();
    const stacked = applyRoll(s, getAura("common"));
    expect(stacked.stored).toBe(true);
    expect(stacked.state.storage["common"]).toBe(2);
  });

  it("buying a slot costs coins and adds one slot", () => {
    const s = { ...initialState(), coins: 100 };
    const next = buySlot(s);
    expect(next.maxSlots).toBe(9);
    expect(next.coins).toBe(100 - slotCost(0));
  });

  it("lists auras from most common to rarest with unique ids", () => {
    const chances = AURAS.map((a) => a.chance);
    expect(chances).toEqual([...chances].sort((a, b) => a - b));
    expect(new Set(AURAS.map((a) => a.id)).size).toBe(AURAS.length);
    expect(AURAS.filter((a) => !a.fusionOnly).at(-1)?.id).toBe("apex-of-all");
  });

  it("rolls the rarest aura on a perfect rng and Common on a bad one", () => {
    expect(rollAura(1, () => 0).id).toBe("apex-of-all");
    expect(rollAura(1, () => 0.999).id).toBe("common");
  });

  it("crafting a luck gear uses up auras and raises luck when equipped", () => {
    const glove = GEAR_BY_ID["luck-glove"]!;
    let s: GameState = { ...initialState(), coins: 50, storage: { common: 4, uncommon: 2, good: 1 } };
    s = craftGear(s, glove);
    expect(s.gears).toContain("luck-glove");
    expect(s.storage["common"]).toBeUndefined();
    s = { ...s, equipped: ["luck-glove"] };
    expect(getLuck(s)).toBe(1.25);
  });

  it("a luck potion adds +1 luck while active", () => {
    const s = usePotion(collectPotion(initialState(), "luck"), "luck");
    expect(getLuck(s)).toBe(2);
  });

  it("auto delete removes auras under the set number and keeps the exact number or rarer", () => {
    const rare = getAura("rare");
    const s = setAutoDelete(initialState(), rare.chance);
    const under = applyRoll(s, getAura("common"));
    expect(under.deleted).toBe(true);
    expect(under.state.storage["common"]).toBeUndefined();
    expect(under.state.coins).toBeGreaterThan(0);
    const exact = applyRoll(s, rare);
    expect(exact.deleted).toBe(false);
    expect(exact.state.storage["rare"]).toBe(1);
    expect(applyRoll(s, getAura("oblivion")).state.storage["oblivion"]).toBe(1);
  });

  it("auto delete is off by default", () => {
    expect(initialState().autoDeleteBelow).toBe(0);
    expect(applyRoll(initialState(), getAura("common")).deleted).toBe(false);
  });

  it("cutscenes are skipped under the set number and play at that number or rarer", () => {
    const rare = getAura("rare");
    expect(shouldSkipCutscene(initialState(), getAura("omega"))).toBe(false);
    const s = setSkipCutscenes(initialState(), rare.chance);
    expect(shouldSkipCutscene(s, getAura("common"))).toBe(true);
    expect(shouldSkipCutscene(s, rare)).toBe(false);
    expect(shouldSkipCutscene(s, getAura("omega"))).toBe(false);
    expect(shouldSkipCutscene(setSkipCutscenes(s, 0), getAura("common"))).toBe(false);
  });

  it("server luck and roll speed multiply what the player already has", () => {
    expect(getLuck(initialState(), false, 5)).toBe(5);
    expect(getLuck(initialState(), true, 5)).toBe(10);
    expect(getSpeed(initialState(), 3)).toBe(3);
  });

  it("a server boost or weather only counts until its end time", () => {
    const s = { ...EMPTY_SERVER, luckMult: 4, luckUntil: 2000, weather: "goldrush", weatherUntil: 2000 };
    expect(liveServer(s, 1000).luck).toBe(4);
    expect(liveServer(s, 1000).weather).toBe("goldrush");
    expect(liveServer(s, 3000).luck).toBe(1);
    expect(liveServer(s, 3000).weather).toBeNull();
  });

  it("weather gives a chance for a trait, and no weather gives none", () => {
    const w = WEATHER_BY_ID["goldrush"]!;
    expect(rollTrait("goldrush", () => w.chance - 0.01)?.id).toBe("gilded");
    expect(rollTrait("goldrush", () => w.chance)).toBeNull();
    expect(rollTrait(null, () => 0)).toBeNull();
  });

  it("a Gilded aura gives double coins and keeps the trait in storage", () => {
    const aura = getAura("rare");
    const plain = applyRoll(initialState(), aura);
    const gilded = applyRoll(initialState(), aura, WEATHER_BY_ID["goldrush"]!.trait);
    expect(gilded.coins).toBe(plain.coins * 2);
    expect(gilded.state.coins).toBe(plain.state.coins * 2);
    expect(gilded.state.traits["rare"]).toEqual(["gilded"]);
    expect(plain.state.traits["rare"]).toBeUndefined();
  });

  it("has auras at 1 in 2, 10 and 20 billion", () => {
    expect(getAura("paradox").chance).toBe(2_000_000_000);
    expect(getAura("requiem").chance).toBe(10_000_000_000);
    expect(getAura("omega").chance).toBe(20_000_000_000);
  });

  it("has auras at 1 in 50 and 100 billion that also get the blackout cutscene", () => {
    expect(getAura("eternity").chance).toBe(50_000_000_000);
    expect(getAura("infinity").chance).toBe(100_000_000_000);
    for (const id of ["eternity", "infinity"]) {
      const a = getAura(id);
      expect(cutsceneDuration(tierOf(a.chance), true, a.chance) - BLACKOUT_INTRO_MS).toBe(10_000);
    }
  });

  it("adds the requested gap-fillers and the two new endgame auras", () => {
    expect(getAura("nebula").chance).toBe(50_000_000);
    expect(getAura("quasar").chance).toBe(100_000_000);
    expect(getAura("eventhorizon").chance).toBe(300_000_000);
    expect(getAura("nightmare").chance).toBe(150_000_000_000);
    expect(getAura("curse").chance).toBe(250_000_000_000);
    expect(getAura("curse").finale).toBe("curse");
    expect(AURAS.some((a) => a.chance === 210_000_000_000)).toBe(false);
    for (const id of ["nightmare", "curse"]) {
      const a = getAura(id);
      expect(cutsceneDuration(tierOf(a.chance), true, a.chance) - BLACKOUT_INTRO_MS).toBe(10_000);
    }
  });

  it("every late-game gear needs at least one aura of 1 in a billion or rarer", () => {
    // Pinned by id: gears added later sit outside this original late-game block.
    const late = ["chrono-gauntlet", "paradox-engine", "requiem-core", "omega-crown", "infinity-gauntlet"].map(
      (id) => GEAR_BY_ID[id]!,
    );
    expect(late).toHaveLength(5);
    for (const g of late) {
      expect(Object.keys(g.recipe).some((id) => getAura(id).chance >= 1_000_000_000)).toBe(true);
    }
    // Every gear, late or not, must only reference auras that exist.
    for (const g of GEARS) for (const id of Object.keys(g.recipe)) expect(getAura(id).id).toBe(id);
    expect(GEAR_BY_ID["infinity-gauntlet"]?.recipe).toEqual({ infinity: 1, eternity: 1, omega: 1 });
  });

  it("new weathers give rarer traits worth more coins", () => {
    const got = Object.fromEntries(WEATHERS.slice(4).map((w) => [w.id, [w.chance, w.trait.coinMult]]));
    expect(got).toEqual({ eclipse: [0.15, 8], glitchstorm: [0.08, 15], supernova: [0.04, 25], voidstorm: [0.02, 50] });
  });

  it("the 10 and 20 billion auras fade to black first, then play a 10 second cutscene", () => {
    for (const id of ["requiem", "omega"]) {
      const a = getAura(id);
      expect(cutsceneDuration(tierOf(a.chance), false, a.chance) - BLACKOUT_INTRO_MS).toBe(10_000);
      expect(cutsceneDuration(tierOf(a.chance), true, a.chance) - BLACKOUT_INTRO_MS).toBe(10_000);
    }
    const p = getAura("paradox");
    expect(cutsceneDuration(tierOf(p.chance), false, p.chance)).toBeLessThan(10_000);
  });
});
