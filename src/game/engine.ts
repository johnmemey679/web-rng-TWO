import { AURAS, BEYOND_FROM, BLACKOUT_CUTSCENE_MS, BLACKOUT_FROM, BLACKOUT_INTRO_MS, COMMON, type Aura, type Tier } from "./auras";
import { GEAR_BY_ID, type Gear } from "./gears";
import type { Trait } from "./weather";
import { biomeLuck, canRollInBiome, getBiome, type BiomeId } from "./biomes";
import { NODE_BY_ID, SECRET_FROM, skillEffects } from "./skills";

export const STARTING_SLOTS = 8;
export const SLOTS_PER_UPGRADE = 1;
export const BONUS_EVERY = 10;
export const BONUS_MULT = 2;
export const MAX_EQUIPPED = 2;
export const QUICK_ROLL_COST = 300;
export const BASE_SPIN_MS = 1800;

/** Timed potions keep their own timer; two tiers of the same stat never stack, the strongest active one wins. */
export type TimedPotionKind = "luck" | "luck2" | "luck3" | "fortune" | "speed" | "speed2" | "speed3";
export type OneRollPotion = "heavenly" | "oblivion";
export type PotionKind = TimedPotionKind | OneRollPotion;
export type PotionIcon = "luck" | "speed" | "heavenly" | "oblivion";

export const POTION_TONE: Record<PotionKind, string> = {
  fortune: "text-potion-luck",
  luck: "text-potion-luck",
  luck2: "text-potion-luck",
  luck3: "text-potion-luck",
  speed: "text-potion-speed",
  speed2: "text-potion-speed",
  speed3: "text-potion-speed",
  heavenly: "text-potion-heavenly",
  oblivion: "text-potion-oblivion",
};

/** Rarity order: weakest first, the one-roll mega potions last. Also the inventory order. */
export const POTION_ORDER: PotionKind[] = ["luck", "luck2", "luck3", "fortune", "speed", "speed2", "speed3", "heavenly", "oblivion"];

export const POTIONS: Record<PotionKind, { name: string; bonus: number; durationMs: number; icon: PotionIcon }> = {
  luck: { name: "Lucky Potion", bonus: 1, durationMs: 90_000, icon: "luck" },
  luck2: { name: "Lucky II Potion", bonus: 2, durationMs: 120_000, icon: "luck" },
  luck3: { name: "Lucky III Potion", bonus: 3, durationMs: 150_000, icon: "luck" },
  fortune: { name: "Fortune Potion", bonus: 5, durationMs: 180_000, icon: "luck" },
  speed: { name: "Speed Potion", bonus: 0.5, durationMs: 90_000, icon: "speed" },
  speed2: { name: "Speed II Potion", bonus: 1, durationMs: 120_000, icon: "speed" },
  speed3: { name: "Speed III Potion", bonus: 1.5, durationMs: 150_000, icon: "speed" },
  heavenly: { name: "Heavenly Potion", bonus: 100_000, durationMs: 0, icon: "heavenly" },
  oblivion: { name: "Oblivion Potion", bonus: 1_000_000, durationMs: 0, icon: "oblivion" },
};

export function isOneRollPotion(kind: PotionKind): kind is OneRollPotion {
  return POTIONS[kind].durationMs === 0;
}

/** Best bonus of the running potions for one stat (tiers do not add up). */
export function activePotionBonus(s: GameState, icon: "luck" | "speed"): number {
  let best = 0;
  for (const k of POTION_ORDER) {
    const p = POTIONS[k];
    if (p.icon !== icon || p.durationMs === 0) continue;
    if (effectRemaining(s, k) > 0) best = Math.max(best, p.bonus);
  }
  return best;
}

/** Timed potions currently running, weakest first, for the HUD. */
export function activePotions(s: GameState): { kind: TimedPotionKind; remainingMs: number }[] {
  const running: { kind: TimedPotionKind; remainingMs: number }[] = [];
  for (const k of POTION_ORDER) {
    if (isOneRollPotion(k)) continue;
    const remainingMs = s.effects[k] ?? 0;
    if (remainingMs > 0) running.push({ kind: k, remainingMs });
  }
  return running;
}

/** Potions the player owns (count above zero). Empty potions are hidden from the inventory. */
export function ownedPotions(s: GameState): PotionKind[] {
  return POTION_ORDER.filter((k) => (s.potions[k] ?? 0) > 0);
}

export function potionCount(s: GameState): number {
  return POTION_ORDER.reduce((sum, k) => sum + (s.potions[k] ?? 0), 0);
}

/** Milliseconds left on a timed potion; one-roll potions never have a timer. */
export function effectRemaining(s: GameState, kind: PotionKind): number {
  if (isOneRollPotion(kind)) return 0;
  return s.effects[kind] ?? 0;
}

export interface GameState {
  playerName: string;
  biome: BiomeId;
  rolls: number;
  coins: number;
  /** auraId -> count. Each aura type takes one slot. */
  storage: Record<string, number>;
  maxSlots: number;
  slotUpgrades: number;
  discovered: string[];
  gears: string[];
  equipped: string[];
  potions: Record<PotionKind, number>;
  /** ms of effect remaining, one timer per timed potion */
  effects: Record<TimedPotionKind, number>;
  oneRollPotion: OneRollPotion | null;
  receivedGifts: string[];
  autoRoll: boolean;
  quickRollUnlocked: boolean;
  quickRoll: boolean;
  title: string | null;
  /** Auras more common than 1 in this number are deleted on roll. 0 = off. */
  autoDeleteBelow: number;
  /** Auras more common than 1 in this number skip their cutscene. 0 = off. */
  skipCutscenesBelow: number;
  soundEnabled: boolean;
  soundVolume: number;
  /** auraId -> trait ids found on that aura during weathers. */
  traits: Record<string, string[]>;
  /** ids of unlocked skill tree nodes. */
  skills: string[];
  /** lifetime fusion count, used by achievements. */
  fusions: number;
}

export function initialState(): GameState {
  return {
    playerName: "Player",
    biome: "void",
    rolls: 0,
    coins: 0,
    storage: {},
    maxSlots: STARTING_SLOTS,
    slotUpgrades: 0,
    discovered: [],
    gears: [],
    equipped: [],
    potions: { luck: 0, luck2: 0, luck3: 0, fortune: 0, speed: 0, speed2: 0, speed3: 0, heavenly: 0, oblivion: 0 },
    effects: { luck: 0, luck2: 0, luck3: 0, fortune: 0, speed: 0, speed2: 0, speed3: 0 },
    oneRollPotion: null,
    receivedGifts: [],
    autoRoll: false,
    quickRollUnlocked: false,
    quickRoll: false,
    title: null,
    autoDeleteBelow: 0,
    skipCutscenesBelow: 0,
    soundEnabled: true,
    soundVolume: 0.65,
    traits: {},
    skills: [],
    fusions: 0,
  };
}

/** The roll about to happen is a bonus roll (every 10th). */
export function isBonusRoll(rollsDone: number): boolean {
  return (rollsDone + 1) % BONUS_EVERY === 0;
}

function equippedGears(s: GameState): Gear[] {
  return s.equipped.map((id) => GEAR_BY_ID[id]).filter((g): g is Gear => !!g);
}

/** serverMult is the luck boost the admin gave everyone (1 = none). */
export function getLuck(s: GameState, bonus = false, serverMult = 1): number {
  const gear = equippedGears(s).reduce((sum, g) => sum + g.luck, 0);
  const potion = activePotionBonus(s, "luck");
  const skill = skillEffects(s).luck;
  return (1 + gear + potion + skill) * (bonus ? BONUS_MULT : 1) * serverMult * (s.oneRollPotion ? POTIONS[s.oneRollPotion].bonus : 1);
}

export function getSpeed(s: GameState, serverMult = 1): number {
  const gear = equippedGears(s).reduce((sum, g) => sum + g.speed, 0);
  const potion = activePotionBonus(s, "speed");
  const eff = skillEffects(s);
  // Auto Flow only helps while auto-roll is running.
  const auto = s.autoRoll ? eff.autoSpeed : 0;
  return (1 + gear + potion + eff.speed + auto) * serverMult;
}

const RAREST_FIRST = [...AURAS].filter((a) => a.id !== COMMON.id && !a.fusionOnly).sort((a, b) => b.chance - a.chance);

/**
 * Rarest aura is checked first; each has luck / chance odds. Falls back to Common.
 * secretMult is the Secret Hunter skill boost, applied only to 1 in 1 billion+ auras.
 */
export function rollAura(luck: number, rng: () => number = Math.random, biome: BiomeId = "void", secretMult = 1): Aura {
  for (const aura of RAREST_FIRST) {
    if (!canRollInBiome(aura, biome)) continue;
    const secret = aura.chance >= SECRET_FROM ? secretMult : 1;
    if (rng() < (luck * biomeLuck(aura, biome) * secret) / aura.chance) return aura;
  }
  return COMMON;
}

export function coinsFor(aura: Aura): number {
  return 1 + Math.floor(Math.log2(aura.chance) / 2);
}

export function slotCost(upgrades: number): number {
  return Math.round(25 * Math.pow(1.5, upgrades));
}

export function usedSlots(s: GameState): number {
  return Object.values(s.storage).filter((n) => n > 0).length;
}

/** Auras under the set number are deleted; the exact number or rarer is kept. */
export function shouldAutoDelete(s: GameState, aura: Aura): boolean {
  return s.autoDeleteBelow > 0 && aura.chance < s.autoDeleteBelow;
}

export function setAutoDelete(s: GameState, below: number): GameState {
  const n = Number.isFinite(below) ? Math.max(0, Math.floor(below)) : 0;
  return n === s.autoDeleteBelow ? s : { ...s, autoDeleteBelow: n };
}

/** Auras under the set number skip their cutscene; the exact number or rarer still plays it. */
export function shouldSkipCutscene(s: GameState, aura: Aura): boolean {
  return s.skipCutscenesBelow > 0 && aura.chance < s.skipCutscenesBelow;
}

export function setSkipCutscenes(s: GameState, below: number): GameState {
  const n = Number.isFinite(below) ? Math.max(0, Math.floor(below)) : 0;
  return n === s.skipCutscenesBelow ? s : { ...s, skipCutscenesBelow: n };
}

export function setSoundVolume(s: GameState, volume: number): GameState {
  const soundVolume = Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0.65;
  return { ...s, soundVolume };
}

export interface RollResult {
  state: GameState;
  stored: boolean;
  coins: number;
  firstTime: boolean;
  /** Thrown away by the auto delete setting. */
  deleted: boolean;
}

/** A weather trait multiplies the coins of this roll and sticks to the aura if it is stored. */
export function applyRoll(s: GameState, aura: Aura, trait: Trait | null = null): RollResult {
  const eff = skillEffects(s);
  const firstTime = !s.discovered.includes(aura.id);
  // Discovery Rewards pays more on a first find, Exclusive Collector more on biome auras.
  const coinBonus = (firstTime ? 1 + eff.discoveryCoins : 1) * (aura.biomeOnly ? 1 + eff.exclusiveCoins : 1);
  const coins = Math.round(coinsFor(aura) * (trait?.coinMult ?? 1) * coinBonus);
  const has = (s.storage[aura.id] ?? 0) > 0;
  const deleted = shouldAutoDelete(s, aura);
  const stored = !deleted && (has || usedSlots(s) < s.maxSlots);
  const storage = stored ? { ...s.storage, [aura.id]: (s.storage[aura.id] ?? 0) + 1 } : s.storage;
  const had = s.traits[aura.id] ?? [];
  const traits = stored && trait && !had.includes(trait.id) ? { ...s.traits, [aura.id]: [...had, trait.id] } : s.traits;
  return {
    state: {
      ...s,
      rolls: s.rolls + 1,
      coins: s.coins + coins,
      storage,
      traits,
      discovered: firstTime ? [...s.discovered, aura.id] : s.discovered,
    },
    stored,
    coins,
    firstTime,
    deleted,
  };
}

export function buySlot(s: GameState): GameState {
  const cost = slotCost(s.slotUpgrades);
  if (s.coins < cost) return s;
  return { ...s, coins: s.coins - cost, maxSlots: s.maxSlots + SLOTS_PER_UPGRADE, slotUpgrades: s.slotUpgrades + 1 };
}

export function discardAura(s: GameState, auraId: string, amount: number | "all"): GameState {
  const have = s.storage[auraId] ?? 0;
  const left = amount === "all" ? 0 : Math.max(0, have - amount);
  const storage = { ...s.storage };
  if (left > 0) storage[auraId] = left;
  else delete storage[auraId];
  if (left > 0 || !s.traits[auraId]) return { ...s, storage };
  const traits = { ...s.traits };
  delete traits[auraId];
  return { ...s, storage, traits };
}

export function canCraft(s: GameState, gear: Gear): boolean {
  if (s.gears.includes(gear.id)) return false;
  if (s.coins < gear.coins) return false;
  return Object.entries(gear.recipe).every(([id, n]) => (s.storage[id] ?? 0) >= n);
}

export function craftGear(s: GameState, gear: Gear): GameState {
  if (!canCraft(s, gear)) return s;
  const storage = { ...s.storage };
  for (const [id, n] of Object.entries(gear.recipe)) {
    const left = (storage[id] ?? 0) - n;
    if (left > 0) storage[id] = left;
    else delete storage[id];
  }
  return { ...s, storage, coins: s.coins - gear.coins, gears: [...s.gears, gear.id] };
}

export function toggleEquip(s: GameState, gearId: string): GameState {
  if (s.equipped.includes(gearId)) return { ...s, equipped: s.equipped.filter((g) => g !== gearId) };
  if (!s.gears.includes(gearId) || s.equipped.length >= MAX_EQUIPPED) return s;
  return { ...s, equipped: [...s.equipped, gearId] };
}

export function collectPotion(s: GameState, kind: PotionKind): GameState {
  return { ...s, potions: { ...s.potions, [kind]: s.potions[kind] + 1 } };
}

/**
 * Pay the Mystery Traveller. Coins are checked again here so a stale shop UI can never
 * spend coins the player no longer has; the potion lands in the normal inventory.
 */
export function buyMerchantPotion(s: GameState, kind: PotionKind, price: number): GameState | null {
  if (price <= 0 || s.coins < price) return null;
  return collectPotion({ ...s, coins: s.coins - price }, kind);
}

export function usePotion(s: GameState, kind: PotionKind): GameState {
  if ((s.potions[kind] ?? 0) <= 0) return s;
  const potions = { ...s.potions, [kind]: s.potions[kind] - 1 };
  if (isOneRollPotion(kind)) {
    if (s.oneRollPotion) return s;
    return { ...s, potions, oneRollPotion: kind };
  }
  return { ...s, potions, effects: { ...s.effects, [kind]: s.effects[kind] + POTIONS[kind].durationMs } };
}

/** Consume at roll start, never at reveal, so arming during a cutscene affects the next roll. */
export function consumeRollPotion(s: GameState): GameState {
  return s.oneRollPotion ? { ...s, oneRollPotion: null } : s;
}

/**
 * Falling bottle odds: Oblivion 0.05%, Heavenly 0.5%, Lucky III 2.5%, Speed III 2.5%,
 * Lucky II 8%, Speed II 8%, and the rest split between the base Lucky and Speed potions.
 */
export function randomPotion(rng: () => number = Math.random): PotionKind {
  const n = rng();
  if (n < 0.0005) return "oblivion";
  if (n < 0.0055) return "heavenly";
  if (n < 0.4) return "luck";
  if (n < 0.79) return "speed";
  if (n < 0.87) return "luck2";
  if (n < 0.95) return "speed2";
  if (n < 0.975) return "luck3";
  return "speed3";
}

export function tickEffects(s: GameState, ms: number): GameState {
  let running = false;
  const effects = { ...s.effects };
  for (const k of Object.keys(effects) as TimedPotionKind[]) {
    if (effects[k] > 0) {
      effects[k] = Math.max(0, effects[k] - ms);
      running = true;
    }
  }
  return running ? { ...s, effects } : s;
}

/** Only known potion ids survive a save load, so old or edited saves cannot add junk. */
function potionsFrom(value: unknown): Record<PotionKind, number> {
  const out = { ...initialState().potions };
  if (!value || typeof value !== "object") return out;
  for (const k of POTION_ORDER) {
    const n = Number((value as Record<string, unknown>)[k]);
    out[k] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }
  return out;
}

function effectsFrom(value: unknown): Record<TimedPotionKind, number> {
  const out = { ...initialState().effects };
  if (!value || typeof value !== "object") return out;
  for (const k of POTION_ORDER) {
    if (isOneRollPotion(k)) continue;
    const n = Number((value as Record<string, unknown>)[k]);
    out[k] = Number.isFinite(n) && n > 0 ? n : 0;
  }
  return out;
}

export function unlockQuickRoll(s: GameState): GameState {
  if (s.quickRollUnlocked || s.coins < QUICK_ROLL_COST) return s;
  return { ...s, coins: s.coins - QUICK_ROLL_COST, quickRollUnlocked: true, quickRoll: true };
}

export function spinDuration(speed: number, quick: boolean): number {
  return (BASE_SPIN_MS / speed) * (quick ? 0.4 : 1);
}

const CUTSCENE_MS: Record<Tier, number> = { basic: 0, rare: 1500, epic: 2400, legendary: 3400, mythic: 4800 };
const REVEAL_MS: Record<Tier, number> = { basic: 900, rare: 1600, epic: 2000, legendary: 2600, mythic: 3200 };

const BEYOND_EXTRA_MS = 1400;

/** The rarest auras always get the slow blackout plus the full 10 second cutscene, even with quick roll. */
export function cutsceneDuration(tier: Tier, quick: boolean, chance = 0): number {
  if (chance >= BLACKOUT_FROM) return BLACKOUT_INTRO_MS + BLACKOUT_CUTSCENE_MS;
  return (CUTSCENE_MS[tier] + (chance >= BEYOND_FROM ? BEYOND_EXTRA_MS : 0)) * (quick ? 0.6 : 1);
}

export function revealDuration(tier: Tier, speed: number, cooldown = 0): number {
  const base = tier === "basic" ? REVEAL_MS.basic / speed : REVEAL_MS[tier];
  return base * (1 - Math.min(0.8, Math.max(0, cooldown)));
}

/** Rarest discovered aura id, used as the default title. */
export function bestAura(s: GameState): string | null {
  let best: Aura | null = null;
  for (const a of AURAS) if (s.discovered.includes(a.id) && (!best || a.chance > best.chance)) best = a;
  return best?.id ?? null;
}

const SAVE_KEY = "aura-rng-save-v1";

export function loadState(): GameState {
  const base = initialState();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    return {
      ...base,
      ...parsed,
      biome: getBiome(typeof parsed.biome === "string" ? parsed.biome : "void").id,
      potions: potionsFrom(parsed.potions),
      effects: effectsFrom(parsed.effects),
      oneRollPotion: parsed.oneRollPotion === "heavenly" || parsed.oneRollPotion === "oblivion" ? parsed.oneRollPotion : null,
      receivedGifts: Array.isArray(parsed.receivedGifts) ? parsed.receivedGifts.filter((id): id is string => typeof id === "string").slice(-100) : [],
      traits: parsed.traits && typeof parsed.traits === "object" ? parsed.traits : {},
      autoDeleteBelow: Number(parsed.autoDeleteBelow) > 0 ? Math.floor(Number(parsed.autoDeleteBelow)) : 0,
      skipCutscenesBelow: Number(parsed.skipCutscenesBelow) > 0 ? Math.floor(Number(parsed.skipCutscenesBelow)) : 0,
      soundEnabled: typeof parsed.soundEnabled === "boolean" ? parsed.soundEnabled : true,
      soundVolume: typeof parsed.soundVolume === "number" && Number.isFinite(parsed.soundVolume) ? Math.min(1, Math.max(0, parsed.soundVolume)) : 0.65,
      skills: Array.isArray(parsed.skills)
        ? parsed.skills.filter((id): id is string => typeof id === "string" && !!NODE_BY_ID[id])
        : [],
      fusions: Number.isFinite(Number(parsed.fusions)) ? Math.max(0, Math.floor(Number(parsed.fusions))) : 0,
    };
  } catch {
    return base;
  }
}

export function saveState(s: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}
