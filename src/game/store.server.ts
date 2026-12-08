import { ADMIN_LIMITS, EMPTY_SERVER, readRares, type RareEvent, type ServerState } from "./server";
import { GLOBAL_TOP_N, isGlobalRoll, oddsLabel, rarityRank, AURAS, type Aura } from "./auras";
import { naturalDuration, pickNaturalWeather } from "./weather";
import { validGift, type GiftEvent, type GiftReward } from "./gifts";
import { purchase, rotateMerchantVisit, type MerchantPurchase } from "./merchant";

/**
 * Server-only shared state. The browser can read it but never write it: every change
 * goes through adminCommand after the ADMIN_CODE check.
 *
 * Kept in process memory on purpose — boosts, weather, announcements and storms are
 * short-lived events, and the app has no external database to depend on.
 */
export type AdminCommand =
  | { type: "luck"; mult: number; minutes: number }
  | { type: "speed"; mult: number; minutes: number }
  | { type: "weather"; weather: string | null; minutes: number }
  | { type: "announce"; text: string }
  | { type: "storm"; count: number }
  | { type: "gift"; reward: GiftReward }
  | { type: "weatherAuto"; on: boolean }
  | { type: "reset" };

export type CommandResult = { ok: true } | { ok: false; error: string };

/**
 * Admin code. ADMIN_CODE wins when the deployment sets it; otherwise the built-in
 * fallback below is used. This module is server-only, so the value is never part of
 * the browser bundle — the page can only find out by asking the server.
 */
const FALLBACK_ADMIN_CODE = "tung6767";

/** True while the deployment has no ADMIN_CODE secret, so the panel can say so. */
export const usingDefaultAdminCode = () => !process.env["ADMIN_CODE"];

/** Compares in server code only; typing case or stray spaces does not matter. */
export async function checkAdminCode(code: unknown): Promise<boolean> {
  const real = (process.env["ADMIN_CODE"] || FALLBACK_ADMIN_CODE).trim().toLowerCase();
  const given = typeof code === "string" ? code.trim().toLowerCase() : "";
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  if (given.length === 0 || given.length > 64) {
    await sleep(700);
    return false;
  }
  let diff = given.length ^ real.length;
  for (let i = 0; i < real.length; i++) diff |= (given.charCodeAt(i) || 0) ^ real.charCodeAt(i);
  if (diff !== 0) await sleep(700);
  return diff === 0;
}

/** Bounded so a polling client never receives an unbounded gift list. */
const GIFT_HISTORY = 20;

const holder = globalThis as typeof globalThis & { __auraRngServerState?: ServerState };

function current(): ServerState {
  holder.__auraRngServerState ??= { ...EMPTY_SERVER, gifts: [] };
  return holder.__auraRngServerState;
}

function commit(patch: Partial<ServerState>): void {
  holder.__auraRngServerState = { ...current(), ...patch };
}

const clamp = (v: unknown, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
};

const until = (minutes: number) => Date.now() + minutes * 60_000;

/**
 * Biomes are meant to be occasional: after every one ends there is a long calm stretch
 * before the next one is due. Timings are in ms.
 */
export const GAP_MIN_MS = 9 * 60_000;
export const GAP_MAX_MS = 13 * 60_000;
/** The first biome on a brand new server arrives sooner so it is not invisible for long. */
export const FIRST_GAP_MIN_MS = 2 * 60_000;
export const FIRST_GAP_MAX_MS = 4 * 60_000;

/** How long to stay calm before the next biome starts. */
export function gapFor(s: ServerState, rng: () => number = Math.random): number {
  const first = s.weatherSeq === 0;
  const min = first ? FIRST_GAP_MIN_MS : GAP_MIN_MS;
  const max = first ? FIRST_GAP_MAX_MS : GAP_MAX_MS;
  return Math.round(min + rng() * (max - min));
}

/**
 * Natural biomes: a biome runs for about two minutes, then everything goes calm for a long
 * while (weatherNextAt) before the next one starts. Pure, so it can be tested without a server.
 */
export function rotateWeather(s: ServerState, now: number, rng: () => number = Math.random): ServerState {
  const active = !!s.weather && !!s.weatherUntil && s.weatherUntil > now;
  if (active) return s;

  // A biome that ran out just ended: clear it before scheduling the calm stretch.
  const cleared: ServerState = s.weather
    ? { ...s, weather: null, weatherUntil: null, weatherPinned: false, weatherNextAt: null }
    : s;
  if (!s.weatherAuto) return cleared.weatherNextAt === null ? cleared : { ...cleared, weatherNextAt: null };

  const due = cleared.weatherNextAt;
  if (due === null) {
    // Nothing scheduled yet: wait a long, calm while instead of chaining another biome.
    return { ...cleared, weather: null, weatherUntil: null, weatherPinned: false, weatherNextAt: now + gapFor(cleared, rng) };
  }
  if (due > now) return cleared;

  const w = pickNaturalWeather(rng);
  return {
    ...cleared,
    weather: w.id,
    weatherUntil: now + naturalDuration(w, rng),
    weatherNextAt: null,
    weatherPinned: false,
    weatherSeq: s.weatherSeq + 1,
  };
}

export function readServerState(): ServerState {
  const now = Date.now();
  const base = rotateWeather(current(), now);
  const merchant = rotateMerchantVisit(base.merchant, now);
  const next = merchant === base.merchant ? base : { ...base, merchant };
  if (next !== current()) holder.__auraRngServerState = next;
  return next;
}

/**
 * The traveller's shelf is shared, so buying reserves the unit on the server first: two
 * players racing for the last bottle cannot both get it. Coins are per-player and are
 * deducted by the buyer's own save afterwards.
 */
export function buyMerchantItem(potion: unknown): MerchantPurchase {
  const s = readServerState();
  const result = purchase(s.merchant, String(potion ?? ""), Date.now());
  if (!result.ok) return result;
  holder.__auraRngServerState = { ...s, merchant: result.visit };
  return result;
}

/** How many rare rolls are kept for open games to pick up. */
export const RARE_HISTORY = 12;
/** The same player + aura twice this fast is one event, not two. */
const RARE_DEDUPE_MS = 1500;
/** Reporting is public, so a burst of reports is ignored instead of flooding the feed. */
const RARE_RATE_WINDOW_MS = 10_000;
const RARE_RATE_MAX = 30;
let rareBucket = { start: 0, count: 0 };

function rareRateOk(now: number): boolean {
  if (now - rareBucket.start > RARE_RATE_WINDOW_MS) rareBucket = { start: now, count: 0 };
  rareBucket.count += 1;
  return rareBucket.count <= RARE_RATE_MAX;
}

/** What the browser says it rolled. The server decides whether it is rare enough. */
export interface RollReport {
  player?: unknown;
  aura?: unknown;
  chance?: unknown;
}

const cleanPlayer = (name: unknown) =>
  String(name ?? "")
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .slice(0, 20) || "A player";

/** The aura a report refers to: id first, then display name. Unknown names are refused. */
function auraFrom(report: RollReport): Aura | null {
  const key = String(report.aura ?? "").trim().toLowerCase();
  if (!key) return null;
  return AURAS.find((a) => a.id === key) ?? AURAS.find((a) => a.name.toLowerCase() === key) ?? null;
}

/**
 * The global event for a roll, or null when it is not rare enough. Only the top 10 rarest
 * auras and rolls at 1 in a quadrillion or rarer qualify.
 */
export function rareEventFor(s: ServerState, report: RollReport, now: number): RareEvent | null {
  const aura = auraFrom(report);
  if (!aura || !isGlobalRoll(aura)) return null;
  const player = cleanPlayer(report.player);
  const rares = s.rares ?? [];
  const last = rares[rares.length - 1];
  if (last && last.auraId === aura.id && last.player === player && now - last.at < RARE_DEDUPE_MS) return null;
  const rank = rarityRank(aura);
  return {
    id: crypto.randomUUID(),
    player,
    auraId: aura.id,
    aura: aura.name,
    chance: aura.chance,
    odds: oddsLabel(aura.chance),
    rank: rank !== null && rank <= GLOBAL_TOP_N ? rank : null,
    at: now,
  };
}

/** Adds a player's rare roll to the shared feed and returns the state clients poll. */
export function reportRoll(report: RollReport): ServerState {
  const now = Date.now();
  const s = readServerState();
  if (!rareRateOk(now)) return s;
  const event = rareEventFor(s, report ?? {}, now);
  if (!event) return s;
  const next: ServerState = { ...s, rares: [...readRares(s.rares), event].slice(-RARE_HISTORY) };
  holder.__auraRngServerState = next;
  return next;
}

export function applyCommand(cmd: AdminCommand): CommandResult {
  const now = Date.now();
  switch (cmd?.type) {
    case "gift": {
      const reward = validGift(cmd.reward);
      if (!reward) return { ok: false, error: "Invalid gift or amount" };
      const event: GiftEvent = { ...reward, id: crypto.randomUUID(), at: now };
      commit({ gifts: [...current().gifts, event].slice(-GIFT_HISTORY) });
      return { ok: true };
    }
    case "luck":
    case "speed": {
      const minutes = clamp(cmd.minutes, 0, ADMIN_LIMITS.minutes);
      const mult = clamp(cmd.mult, 1, cmd.type === "luck" ? ADMIN_LIMITS.luck : ADMIN_LIMITS.speed);
      const on = minutes > 0 && mult > 1;
      if (cmd.type === "luck") commit({ luckMult: on ? mult : 1, luckUntil: on ? until(minutes) : null });
      else commit({ speedMult: on ? mult : 1, speedUntil: on ? until(minutes) : null });
      return { ok: true };
    }
    case "weather": {
      const minutes = clamp(cmd.minutes, 0, ADMIN_LIMITS.minutes);
      const id = typeof cmd.weather === "string" ? cmd.weather : null;
      const on = !!id && minutes > 0;
      commit({ weather: on ? id : null, weatherUntil: on ? until(minutes) : null, weatherNextAt: null, weatherPinned: on });
      return { ok: true };
    }
    case "weatherAuto": {
      const on = cmd.on === true;
      commit({ weatherAuto: on, ...(on ? {} : { weather: null, weatherUntil: null, weatherNextAt: null, weatherPinned: false }) });
      return { ok: true };
    }
    case "announce": {
      const text = String(cmd.text ?? "").trim().slice(0, ADMIN_LIMITS.text);
      if (!text) return { ok: false, error: "Type a message first" };
      commit({ announcement: text, announcementSeq: current().announcementSeq + 1, announcedAt: now });
      return { ok: true };
    }
    case "storm": {
      commit({
        stormSeq: current().stormSeq + 1,
        stormAt: now,
        stormCount: Math.round(clamp(cmd.count, 1, ADMIN_LIMITS.storm)),
      });
      return { ok: true };
    }
    case "reset": {
      commit({
        luckMult: 1,
        luckUntil: null,
        speedMult: 1,
        speedUntil: null,
        weather: null,
        weatherUntil: null,
        weatherNextAt: null,
        weatherPinned: false,
      });
      return { ok: true };
    }
    default:
      return { ok: false, error: "Unknown command" };
  }
}
