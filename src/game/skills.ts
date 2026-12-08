import { getAura } from "./auras";
import type { GameState } from "./engine";

/**
 * Skill tree: three branches, each node costs skill points and needs its
 * prerequisites first. Points are DERIVED from the save (discoveries, roll
 * milestones, achievements) so old saves get their points automatically and
 * nothing can be double granted.
 */

export type BranchId = "luck" | "speed" | "collection";

export type IconKey =
  | "clover"
  | "cloverPlus"
  | "crown"
  | "eye"
  | "gem"
  | "zap"
  | "wind"
  | "refresh"
  | "timer"
  | "boxes"
  | "archive"
  | "gift"
  | "flask"
  | "sparkles";

export interface Branch {
  id: BranchId;
  name: string;
  blurb: string;
  tone: string;
  border: string;
  fill: string;
}

export const BRANCHES: Branch[] = [
  {
    id: "luck",
    name: "Luck",
    blurb: "Better odds on every roll.",
    tone: "text-amber-300",
    border: "border-amber-400/40",
    fill: "bg-amber-400/10",
  },
  {
    id: "speed",
    name: "Speed",
    blurb: "Roll faster, wait less.",
    tone: "text-sky-300",
    border: "border-sky-400/40",
    fill: "bg-sky-400/10",
  },
  {
    id: "collection",
    name: "Collection",
    blurb: "More room, bigger rewards.",
    tone: "text-violet-300",
    border: "border-violet-400/40",
    fill: "bg-violet-400/10",
  },
];

export interface SkillNode {
  id: string;
  name: string;
  branch: BranchId;
  icon: IconKey;
  description: string;
  /** Short "+5% luck" style line shown on the node. */
  effect: string;
  cost: number;
  requires: string[];
  /** additive luck */
  luck?: number;
  /** extra luck while auto-roll is on */
  autoSpeed?: number;
  /** secret aura odds multiplier */
  secret?: number;
  /** additive roll speed */
  speed?: number;
  /** fraction of the wait between rolls removed (0.3 = -30%) */
  cooldown?: number;
  /** extra storage slots */
  slots?: number;
  /** fusion bias toward rarer results, 1 = one step better */
  fusion?: number;
  /** extra coins on a first discovery, as a fraction */
  discoveryCoins?: number;
  /** extra coins from biome-exclusive auras, as a fraction */
  exclusiveCoins?: number;
}

/** Auras at 1 in this number or rarer count as "secret" auras. */
export const SECRET_FROM = 1_000_000_000;

export const SKILL_NODES: SkillNode[] = [
  // ---------------- LUCK (gold) ----------------
  {
    id: "lucky1",
    name: "Lucky I",
    branch: "luck",
    icon: "clover",
    description: "A little extra shine on every roll.",
    effect: "+5% luck",
    cost: 2,
    requires: [],
    luck: 0.05,
  },
  {
    id: "lucky2",
    name: "Lucky II",
    branch: "luck",
    icon: "cloverPlus",
    description: "The clover grows a second leaf.",
    effect: "+10% luck",
    cost: 3,
    requires: ["lucky1"],
    luck: 0.1,
  },
  {
    id: "fortune",
    name: "Fortune Master",
    branch: "luck",
    icon: "crown",
    description: "You have learned where the rare ones hide.",
    effect: "+25% luck",
    cost: 5,
    requires: ["lucky2"],
    luck: 0.25,
  },
  {
    id: "secret",
    name: "Secret Hunter",
    branch: "luck",
    icon: "eye",
    description: "Secret auras (1 in 1 billion or rarer) are twice as likely.",
    effect: "2x secret aura odds",
    cost: 6,
    requires: ["lucky2"],
    secret: 2,
  },
  {
    id: "divine",
    name: "Divine Fortune",
    branch: "luck",
    icon: "gem",
    description: "Late game luck. The void starts giving you things.",
    effect: "+100% luck",
    cost: 10,
    requires: ["fortune"],
    luck: 1,
  },

  // ---------------- SPEED (blue) ----------------
  {
    id: "swift1",
    name: "Quick Hands",
    branch: "speed",
    icon: "zap",
    description: "Faster rolling.",
    effect: "+10% roll speed",
    cost: 2,
    requires: [],
    speed: 0.1,
  },
  {
    id: "swift2",
    name: "Rapid Rolls",
    branch: "speed",
    icon: "wind",
    description: "The reel barely has time to spin.",
    effect: "+20% roll speed",
    cost: 3,
    requires: ["swift1"],
    speed: 0.2,
  },
  {
    id: "autoflow",
    name: "Auto Flow",
    branch: "speed",
    icon: "refresh",
    description: "Faster auto-roll while auto-roll is on.",
    effect: "+30% auto-roll speed",
    cost: 3,
    requires: ["swift1"],
    autoSpeed: 0.3,
  },
  {
    id: "cooldown",
    name: "Cooldown Master",
    branch: "speed",
    icon: "timer",
    description: "Shorter wait between one roll and the next.",
    effect: "-30% roll cooldown",
    cost: 5,
    requires: ["swift2"],
    cooldown: 0.3,
  },

  // ---------------- COLLECTION (purple) ----------------
  {
    id: "slots1",
    name: "Wide Storage",
    branch: "collection",
    icon: "boxes",
    description: "Room for more aura types.",
    effect: "+2 aura slots",
    cost: 2,
    requires: [],
    slots: 2,
  },
  {
    id: "slots2",
    name: "Deep Vault",
    branch: "collection",
    icon: "archive",
    description: "A second shelf in the vault.",
    effect: "+3 aura slots",
    cost: 4,
    requires: ["slots1"],
    slots: 3,
  },
  {
    id: "discovery",
    name: "Discovery Rewards",
    branch: "collection",
    icon: "gift",
    description: "Bigger coin bonus the first time you find an aura.",
    effect: "+50% discovery coins",
    cost: 3,
    requires: ["slots1"],
    discoveryCoins: 0.5,
  },
  {
    id: "fusion",
    name: "Fusion Savant",
    branch: "collection",
    icon: "flask",
    description: "Fusions lean toward the rarer result.",
    effect: "Better fusion rewards",
    cost: 5,
    requires: ["slots2"],
    fusion: 1,
  },
  {
    id: "exclusive",
    name: "Exclusive Collector",
    branch: "collection",
    icon: "sparkles",
    description: "Biome-exclusive auras pay out more coins.",
    effect: "+50% exclusive coins",
    cost: 6,
    requires: ["slots2", "discovery"],
    exclusiveCoins: 0.5,
  },
];

export const NODE_BY_ID: Record<string, SkillNode> = Object.fromEntries(SKILL_NODES.map((n) => [n.id, n]));

export function nodesOf(branch: BranchId): SkillNode[] {
  return SKILL_NODES.filter((n) => n.branch === branch);
}

export function branchOf(id: BranchId): Branch {
  return BRANCHES.find((b) => b.id === id) ?? BRANCHES[0]!;
}

/** Total cost of the whole tree, used by tests and the UI summary. */
export const TREE_COST = SKILL_NODES.reduce((sum, n) => sum + n.cost, 0);

// ---------------------------------------------------------------------------
// Points earned
// ---------------------------------------------------------------------------

/** Discoveries at 1 in this number or rarer are worth a skill point. */
export const DISCOVERY_POINT_FROM = 100;
/** Discoveries stop giving points here, so the tree cannot be rushed. */
export const DISCOVERY_POINT_CAP = 30;

export interface Milestone {
  rolls: number;
  points: number;
}

export const ROLL_MILESTONES: Milestone[] = [
  { rolls: 100, points: 1 },
  { rolls: 500, points: 2 },
  { rolls: 2_000, points: 3 },
  { rolls: 10_000, points: 4 },
  { rolls: 50_000, points: 5 },
  { rolls: 250_000, points: 6 },
];

export interface Achievement {
  id: string;
  name: string;
  description: string;
  points: number;
  done: (s: GameState) => boolean;
}

function usedSlots(s: GameState): number {
  return Object.values(s.storage).filter((n) => n > 0).length;
}

function hasSecret(s: GameState): boolean {
  return s.discovered.some((id) => (getAura(id)?.chance ?? 0) >= SECRET_FROM);
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-roll", name: "First Roll", description: "Roll an aura.", points: 1, done: (s) => s.rolls >= 1 },
  { id: "century", name: "Century", description: "Roll 100 times.", points: 1, done: (s) => s.rolls >= 100 },
  {
    id: "collector10",
    name: "Collector",
    description: "Discover 10 different auras.",
    points: 1,
    done: (s) => s.discovered.length >= 10,
  },
  {
    id: "collector50",
    name: "Archivist",
    description: "Discover 50 different auras.",
    points: 2,
    done: (s) => s.discovered.length >= 50,
  },
  { id: "gear1", name: "Gearhead", description: "Craft a gear.", points: 1, done: (s) => s.gears.length >= 1 },
  {
    id: "equip2",
    name: "Fully Loaded",
    description: "Equip two gears.",
    points: 1,
    done: (s) => s.equipped.length >= 2,
  },
  {
    id: "packed",
    name: "Packed Vault",
    description: "Fill every aura slot.",
    points: 1,
    done: (s) => usedSlots(s) > 0 && usedSlots(s) >= s.maxSlots,
  },
  { id: "coins1k", name: "Coin Purse", description: "Hold 1,000 coins.", points: 1, done: (s) => s.coins >= 1_000 },
  { id: "fusion1", name: "Alchemist", description: "Fuse two auras.", points: 2, done: (s) => s.fusions >= 1 },
  {
    id: "secret1",
    name: "Secret Keeper",
    description: "Discover a 1 in 1 billion aura.",
    points: 3,
    done: hasSecret,
  },
  {
    id: "quickroll",
    name: "Speed Demon",
    description: "Unlock quick roll.",
    points: 1,
    done: (s) => s.quickRollUnlocked,
  },
  {
    id: "mutation",
    name: "Mutation",
    description: "Store an aura with a weather trait.",
    points: 1,
    done: (s) => Object.values(s.traits).some((list) => list.length > 0),
  },
];

export const ACHIEVEMENT_POINTS = ACHIEVEMENTS.reduce((sum, a) => sum + a.points, 0);

/** Discoveries at 1 in 100 or rarer, capped so the tree is a long term goal. */
export function discoveryPoints(s: GameState): number {
  const rare = s.discovered.filter((id) => (getAura(id)?.chance ?? 0) >= DISCOVERY_POINT_FROM).length;
  return Math.min(DISCOVERY_POINT_CAP, rare);
}

export function milestonePoints(s: GameState): number {
  return ROLL_MILESTONES.filter((m) => s.rolls >= m.rolls).reduce((sum, m) => sum + m.points, 0);
}

export function achievementPoints(s: GameState): number {
  return ACHIEVEMENTS.filter((a) => a.done(s)).reduce((sum, a) => sum + a.points, 0);
}

export function earnedPoints(s: GameState): number {
  return discoveryPoints(s) + milestonePoints(s) + achievementPoints(s);
}

export function spentPoints(s: GameState): number {
  return s.skills.reduce((sum, id) => sum + (NODE_BY_ID[id]?.cost ?? 0), 0);
}

export function availablePoints(s: GameState): number {
  return Math.max(0, earnedPoints(s) - spentPoints(s));
}

export function hasSkill(s: GameState, id: string): boolean {
  return s.skills.includes(id);
}

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------

export interface SkillEffects {
  luck: number;
  autoSpeed: number;
  secret: number;
  speed: number;
  cooldown: number;
  fusion: number;
  discoveryCoins: number;
  exclusiveCoins: number;
}

export const NO_EFFECTS: SkillEffects = {
  luck: 0,
  autoSpeed: 0,
  secret: 1,
  speed: 0,
  cooldown: 0,
  fusion: 0,
  discoveryCoins: 0,
  exclusiveCoins: 0,
};

export function skillEffects(s: GameState): SkillEffects {
  const out: SkillEffects = { ...NO_EFFECTS };
  for (const id of s.skills) {
    const n = NODE_BY_ID[id];
    if (!n) continue;
    out.luck += n.luck ?? 0;
    out.autoSpeed += n.autoSpeed ?? 0;
    out.speed += n.speed ?? 0;
    out.cooldown += n.cooldown ?? 0;
    out.fusion += n.fusion ?? 0;
    out.discoveryCoins += n.discoveryCoins ?? 0;
    out.exclusiveCoins += n.exclusiveCoins ?? 0;
    if (n.secret) out.secret *= n.secret;
  }
  out.cooldown = Math.min(0.8, out.cooldown);
  return out;
}

/** Secret auras are worth more luck; everything else is unchanged. */
export function secretOdds(s: GameState): number {
  return skillEffects(s).secret;
}

// ---------------------------------------------------------------------------
// Buying
// ---------------------------------------------------------------------------

export type NodeState = "owned" | "available" | "unaffordable" | "locked";

export type BuyResult =
  | { ok: true; state: GameState; node: SkillNode }
  | { ok: false; reason: string };

export function missingRequirements(s: GameState, node: SkillNode): SkillNode[] {
  return node.requires
    .filter((id) => !s.skills.includes(id))
    .map((id) => NODE_BY_ID[id])
    .filter((n): n is SkillNode => !!n);
}

export function nodeState(s: GameState, id: string): NodeState {
  const node = NODE_BY_ID[id];
  if (!node) return "locked";
  if (s.skills.includes(id)) return "owned";
  if (missingRequirements(s, node).length > 0) return "locked";
  return availablePoints(s) >= node.cost ? "available" : "unaffordable";
}

/** Plain language reason a node cannot be bought right now. */
export function blockReason(s: GameState, id: string): string {
  const node = NODE_BY_ID[id];
  if (!node) return "That skill does not exist.";
  if (s.skills.includes(id)) return `${node.name} is already unlocked.`;
  const missing = missingRequirements(s, node);
  if (missing.length > 0) {
    return `Requires ${missing.map((m) => m.name).join(" + ")} first.`;
  }
  const have = availablePoints(s);
  if (have < node.cost) {
    return `Not enough skill points: ${node.name} costs ${node.cost}, you have ${have}.`;
  }
  return "";
}

export function buySkill(s: GameState, id: string): BuyResult {
  const node = NODE_BY_ID[id];
  if (!node) return { ok: false, reason: "That skill does not exist." };
  const reason = blockReason(s, id);
  if (reason) return { ok: false, reason };
  const state: GameState = {
    ...s,
    skills: [...s.skills, id],
    // slot nodes are applied once, here, so the rest of the engine stays simple
    maxSlots: s.maxSlots + (node.slots ?? 0),
  };
  return { ok: true, state, node };
}
