import { ADMIN_LIMITS, EMPTY_SERVER, type ServerState } from "./server";
import { validGift, type GiftEvent, type GiftReward } from "./gifts";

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

export function readServerState(): ServerState {
  return current();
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
      commit({ weather: on ? id : null, weatherUntil: on ? until(minutes) : null });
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
      commit({ luckMult: 1, luckUntil: null, speedMult: 1, speedUntil: null, weather: null, weatherUntil: null });
      return { ok: true };
    }
    default:
      return { ok: false, error: "Unknown command" };
  }
}
