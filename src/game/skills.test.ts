import { describe, expect, it } from "vitest";
import { AURAS } from "./auras";
import {
  STARTING_SLOTS,
  applyRoll,
  coinsFor,
  getLuck,
  getSpeed,
  initialState,
  revealDuration,
  rollAura,
  type GameState,
} from "./engine";
import { fusionPool } from "./fusion";
import {
  ACHIEVEMENT_POINTS,
  DISCOVERY_POINT_CAP,
  NODE_BY_ID,
  TREE_COST,
  availablePoints,
  blockReason,
  buySkill,
  discoveryPoints,
  earnedPoints,
  missingRequirements,
  nodeState,
  nodesOf,
  secretOdds,
  spentPoints,
} from "./skills";

const rollable = AURAS.filter((a) => !a.fusionOnly);
const rare = rollable.filter((a) => a.chance >= 100);
const biomeAura = rollable.find((a) => a.biomeOnly)!;
const normalRare = rare.find((a) => !a.biomeOnly)!;

/** State with nodes granted directly, for testing effects in isolation. */
const withSkills = (...ids: string[]): GameState => ({ ...initialState(), skills: ids });

/** Enough points to afford several nodes. */
const rich = (): GameState => ({
  ...initialState(),
  rolls: 250_000,
  discovered: rare.slice(0, DISCOVERY_POINT_CAP).map((a) => a.id),
});

describe("skill tree structure", () => {
  it("has three branches with every node carrying cost, description and icon", () => {
    expect(nodesOf("luck").length).toBeGreaterThanOrEqual(5);
    expect(nodesOf("speed").length).toBeGreaterThanOrEqual(4);
    expect(nodesOf("collection").length).toBeGreaterThanOrEqual(5);
    for (const node of Object.values(NODE_BY_ID)) {
      expect(node.cost).toBeGreaterThan(0);
      expect(node.name.length).toBeGreaterThan(0);
      expect(node.description.length).toBeGreaterThan(0);
      expect(node.effect.length).toBeGreaterThan(0);
      expect(node.icon.length).toBeGreaterThan(0);
    }
  });

  it("includes the requested luck nodes", () => {
    const names = nodesOf("luck").map((n) => n.name);
    expect(names).toContain("Lucky I");
    expect(names).toContain("Lucky II");
    expect(names).toContain("Fortune Master");
    expect(names).toContain("Secret Hunter");
    expect(names).toContain("Divine Fortune");
  });

  it("requires prerequisites before advanced nodes", () => {
    expect(NODE_BY_ID["lucky2"]!.requires).toContain("lucky1");
    expect(NODE_BY_ID["divine"]!.requires).toContain("fortune");
    expect(missingRequirements(initialState(), NODE_BY_ID["divine"]!).length).toBeGreaterThan(0);
  });
});

describe("skill points", () => {
  it("starts a fresh save with nothing to spend", () => {
    const s = initialState();
    expect(earnedPoints(s)).toBe(0);
    expect(availablePoints(s)).toBe(0);
    expect(spentPoints(s)).toBe(0);
  });

  it("pays for new discoveries, capped so it cannot be farmed forever", () => {
    const one = { ...initialState(), discovered: [normalRare.id] };
    expect(earnedPoints(one)).toBe(1);
    const many = { ...initialState(), discovered: rare.map((a) => a.id) };
    expect(discoveryPoints(many)).toBe(DISCOVERY_POINT_CAP);
  });

  it("pays for roll milestones and achievements", () => {
    const s = { ...initialState(), rolls: 1_000 };
    expect(earnedPoints(s)).toBeGreaterThan(0);
    const maxed = { ...initialState(), rolls: 1_000_000, coins: 5_000, gears: ["focus"], fusions: 3 };
    expect(earnedPoints(maxed)).toBeGreaterThan(earnedPoints(s));
  });

  it("keeps the whole tree out of reach early but finishable eventually", () => {
    expect(TREE_COST).toBeGreaterThan(0);
    // Early game: one milestone and a few discoveries.
    expect(availablePoints({ ...initialState(), rolls: 100 })).toBeLessThan(TREE_COST);
    // Everything in the game can eventually pay for it.
    expect(TREE_COST).toBeLessThanOrEqual(DISCOVERY_POINT_CAP + 21 + ACHIEVEMENT_POINTS);
    expect(availablePoints(rich())).toBeLessThan(TREE_COST);
  });
});

describe("buying nodes", () => {
  it("blocks an unaffordable node with a clear message", () => {
    expect(nodeState(initialState(), "lucky1")).toBe("unaffordable");
    expect(blockReason(initialState(), "lucky1")).toMatch(/not enough skill points/i);
    expect(buySkill(initialState(), "lucky1").ok).toBe(false);
  });

  it("blocks a locked node and names the missing prerequisite", () => {
    const s = rich();
    expect(nodeState(s, "lucky2")).toBe("locked");
    expect(blockReason(s, "lucky2")).toMatch(/requires/i);
    expect(blockReason(s, "lucky2")).toContain(NODE_BY_ID["lucky1"]!.name);
    expect(buySkill(s, "lucky2").ok).toBe(false);
  });

  it("spends points and applies the luck bonus", () => {
    const s = rich();
    const before = getLuck(s, false, 1);
    const spentBefore = availablePoints(s);
    const result = buySkill(s, "lucky1");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.skills).toContain("lucky1");
    expect(spentPoints(result.state)).toBe(2);
    expect(availablePoints(result.state)).toBe(spentBefore - 2);
    expect(getLuck(result.state, false, 1)).toBeCloseTo(before + 0.05, 5);
    expect(nodeState(result.state, "lucky1")).toBe("owned");
  });

  it("stacks Lucky I, Lucky II and Fortune Master", () => {
    let s = rich();
    for (const id of ["lucky1", "lucky2", "fortune"]) {
      const step = buySkill(s, id);
      expect(step.ok).toBe(true);
      if (!step.ok) return;
      s = step.state;
    }
    expect(getLuck(s, false, 1)).toBeCloseTo(1 + 0.05 + 0.1 + 0.25, 5);
    // Divine Fortune is a further late-game upgrade.
    const divine = buySkill(s, "divine");
    expect(divine.ok).toBe(true);
    if (!divine.ok) return;
    expect(getLuck(divine.state, false, 1)).toBeGreaterThan(getLuck(s, false, 1));
  });

  it("cannot buy the same node twice", () => {
    const first = buySkill(rich(), "lucky1");
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(buySkill(first.state, "lucky1").ok).toBe(false);
    expect(availablePoints(first.state)).toBeGreaterThanOrEqual(0);
  });

  it("grows aura storage", () => {
    const step = buySkill(rich(), "slots1");
    expect(step.ok).toBe(true);
    if (!step.ok) return;
    expect(step.state.maxSlots).toBeGreaterThan(STARTING_SLOTS);
  });
});

describe("speed branch", () => {
  it("increases roll speed", () => {
    expect(getSpeed(withSkills("swift1"), 1)).toBeGreaterThan(getSpeed(initialState(), 1));
  });

  it("gives extra auto-roll speed only while auto-rolling", () => {
    const idle = getSpeed({ ...withSkills("autoflow"), autoRoll: false }, 1);
    const auto = getSpeed({ ...withSkills("autoflow"), autoRoll: true }, 1);
    expect(auto).toBeGreaterThan(idle);
    expect(idle).toBe(getSpeed(initialState(), 1));
  });

  it("reduces the roll cooldown without ever going negative", () => {
    const base = revealDuration("rare", 1);
    expect(revealDuration("rare", 1, 0.3)).toBeLessThan(base);
    expect(revealDuration("rare", 1, 5)).toBeCloseTo(base * 0.2, 5);
    expect(revealDuration("rare", 1, 0.3)).toBeGreaterThan(0);
  });
});

describe("luck branch secret odds", () => {
  it("only boosts secret auras", () => {
    expect(secretOdds(initialState())).toBe(1);
    expect(secretOdds(withSkills("secret"))).toBeGreaterThan(1);
    // A 1-in-1-billion+ aura can be hit with the skill, and never without it.
    const boosted = rollAura(1, () => 1e-16, "void", secretOdds(withSkills("secret")));
    const plain = rollAura(1, () => 1e-16, "void", 0);
    expect(boosted.chance).toBeGreaterThanOrEqual(1e9);
    expect(plain.chance).toBeLessThan(1e9);
  });
});

describe("collection branch", () => {
  it("pays more coins for a new discovery", () => {
    const base = applyRoll(withSkills(), normalRare);
    const boosted = applyRoll(withSkills("discovery"), normalRare);
    expect(base.coins).toBe(coinsFor(normalRare));
    expect(boosted.coins).toBeGreaterThan(base.coins);
    // Only the first find is boosted.
    const repeat = applyRoll({ ...withSkills("discovery"), discovered: [normalRare.id] }, normalRare);
    expect(repeat.coins).toBe(coinsFor(normalRare));
  });

  it("pays more for exclusive dimension auras", () => {
    const base = applyRoll(withSkills(), biomeAura);
    const boosted = applyRoll(withSkills("exclusive"), biomeAura);
    expect(boosted.coins).toBeGreaterThan(base.coins);
  });

  it("shifts fusion odds toward the rarer outcome", () => {
    const ids = [rollable[0]!.id, rollable[1]!.id];
    const plain = fusionPool(ids, 0);
    const biased = fusionPool(ids, 3);
    const last = plain.outcomes.length - 1;
    expect(plain.outcomes.reduce((sum, o) => sum + o.percent, 0)).toBeCloseTo(100, 5);
    expect(biased.outcomes[0]!.percent).toBeLessThan(plain.outcomes[0]!.percent);
    expect(biased.outcomes[last]!.percent).toBeGreaterThan(plain.outcomes[last]!.percent);
  });
});
