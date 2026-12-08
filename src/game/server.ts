import { readGifts, type GiftEvent } from "./gifts";
import { weatherLuck } from "./weather";
/** Shared state every player reads live. Only the admin panel (server-checked) can change it. */
export interface ServerState {
  luckMult: number;
  luckUntil: number | null;
  speedMult: number;
  speedUntil: number | null;
  weather: string | null;
  weatherUntil: number | null;
  /** While calm: when the next natural biome is due to start. Null = nothing scheduled. */
  weatherNextAt: number | null;
  /** True while the admin has started a weather by hand; natural rotation then waits. */
  weatherPinned: boolean;
  /** When on, biomes come and go on their own. */
  weatherAuto: boolean;
  /** Counts natural weather changes, so clients can tell one biome from the next. */
  weatherSeq: number;
  announcement: string | null;
  announcementSeq: number;
  announcedAt: number | null;
  stormSeq: number;
  stormAt: number | null;
  stormCount: number;
  gifts: GiftEvent[];
  /** Recent rolls rare enough for the global chat feed, oldest first. */
  rares: RareEvent[];
}

/** A roll rare enough that every player sees it in chat. */
export interface RareEvent {
  id: string;
  player: string;
  auraId: string;
  aura: string;
  chance: number;
  /** Ready to print, e.g. "1 in 30 billion". */
  odds: string;
  /** 1 = the rarest aura in the game. Null when it only qualified on odds. */
  rank: number | null;
  at: number;
}

export const EMPTY_SERVER: ServerState = {
  luckMult: 1,
  luckUntil: null,
  speedMult: 1,
  speedUntil: null,
  weather: null,
  weatherUntil: null,
  weatherNextAt: null,
  weatherPinned: false,
  weatherAuto: true,
  weatherSeq: 0,
  announcement: null,
  announcementSeq: 0,
  announcedAt: null,
  stormSeq: 0,
  stormAt: null,
  stormCount: 0,
  gifts: [],
  rares: [],
};

export interface ServerRow {
  luck_mult: number | string;
  luck_until: string | null;
  speed_mult: number | string;
  speed_until: string | null;
  weather: string | null;
  weather_until: string | null;
  weather_next_at?: string | null;
  weather_pinned?: boolean | null;
  weather_auto?: boolean | null;
  weather_seq?: number | string | null;
  announcement: string | null;
  announcement_seq: number | string;
  announced_at: string | null;
  storm_seq: number | string;
  storm_at: string | null;
  storm_count: number | string;
  gift_events?: unknown;
  rare_events?: unknown;
}

const ms = (v: string | null) => (v ? Date.parse(v) : null);

export function fromRow(r: ServerRow): ServerState {
  return {
    luckMult: Number(r.luck_mult) || 1,
    luckUntil: ms(r.luck_until),
    speedMult: Number(r.speed_mult) || 1,
    speedUntil: ms(r.speed_until),
    weather: r.weather,
    weatherUntil: ms(r.weather_until),
    weatherNextAt: ms(r.weather_next_at ?? null),
    weatherPinned: r.weather_pinned === true,
    weatherAuto: r.weather_auto !== false,
    weatherSeq: Number(r.weather_seq) || 0,
    announcement: r.announcement,
    announcementSeq: Number(r.announcement_seq) || 0,
    announcedAt: ms(r.announced_at),
    stormSeq: Number(r.storm_seq) || 0,
    stormAt: ms(r.storm_at),
    stormCount: Number(r.storm_count) || 0,
    gifts: readGifts(r.gift_events),
    rares: readRares(r.rare_events),
  };
}

/** Safe read: the column is JSON, so a malformed value is dropped instead of crashing. */
export function readRares(value: unknown): RareEvent[] {
  if (!Array.isArray(value)) return [];
  const ok = value.filter((r): r is RareEvent => {
    if (!r || typeof r !== "object") return false;
    const e = r as Partial<RareEvent>;
    return typeof e.id === "string" && typeof e.aura === "string" && Number.isFinite(Number(e.chance));
  });
  return ok.slice(-12);
}

/** The line everyone reads: "[GLOBAL] NAME HAS GOTTEN Aura (1 in 30 billion · #2 RAREST)". */
export function rareMessage(r: RareEvent): string {
  const rank = r.rank ? ` · #${r.rank} RAREST` : "";
  return `[GLOBAL] ${r.player} HAS GOTTEN ${r.aura} (${r.odds}${rank})`;
}

export interface LiveServer {
  luck: number;
  luckLeft: number;
  speed: number;
  speedLeft: number;
  weather: string | null;
  weatherLeft: number;
  /** While calm: ms until the next natural biome starts (0 when one is active or none is due). */
  weatherNextLeft: number;
  /** Luck the active weather adds on its own (1 = none). */
  weatherLuck: number;
  weatherAuto: boolean;
}

/** What is in effect right now: a boost or weather counts only until its end time. */
export function liveServer(s: ServerState, now: number): LiveServer {
  const left = (until: number | null) => (until && until > now ? until - now : 0);
  const luckLeft = left(s.luckUntil);
  const speedLeft = left(s.speedUntil);
  const weatherLeft = s.weather ? left(s.weatherUntil) : 0;
  const activeWeather = weatherLeft > 0 ? s.weather : null;
  const weatherNextLeft = activeWeather ? 0 : left(s.weatherNextAt);
  const wLuck = weatherLuck(activeWeather);
  return {
    luck: (luckLeft > 0 ? s.luckMult : 1) * wLuck,
    luckLeft,
    speed: speedLeft > 0 ? s.speedMult : 1,
    speedLeft,
    weather: activeWeather,
    weatherLeft,
    weatherNextLeft,
    weatherLuck: wLuck,
    weatherAuto: s.weatherAuto,
  };
}

export const ADMIN_LIMITS = { luck: 1_000_000, speed: 20, minutes: 1440, storm: 60, text: 160 } as const;
