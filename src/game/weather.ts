/**
 * While a weather is active, each rolled aura has a chance to gain its trait.
 * Admin weathers are started from the panel; natural weathers come and go on their own.
 */
export interface Trait {
  id: string;
  name: string;
  /** Coins from the roll are multiplied by this. */
  coinMult: number;
  color: string;
  /** A mutation is a permanent mark left by a biome. It never changes coins. */
  mutation?: boolean;
}

export interface Weather {
  id: string;
  name: string;
  blurb: string;
  /** Chance (0-1) that a rolled aura gains the trait. */
  chance: number;
  trait: Trait;
  color: string;
  /** Extra luck for every roll while this weather is active (1 = none). */
  luck?: number;
  /** Relative chance of the natural rotation picking this weather. */
  weight?: number;
  /** How long a natural weather lasts, in ms. */
  minMs?: number;
  maxMs?: number;
}

export const WEATHERS: Weather[] = [
  {
    id: "goldrush",
    name: "Gold Rush",
    blurb: "Coins rain from the sky.",
    chance: 0.35,
    color: "oklch(0.84 0.17 88)",
    trait: { id: "gilded", name: "Gilded", coinMult: 2, color: "oklch(0.84 0.17 88)" },
  },
  {
    id: "starfall",
    name: "Starfall",
    blurb: "Stars streak across the void.",
    chance: 0.25,
    color: "oklch(0.74 0.15 262)",
    trait: { id: "starlit", name: "Starlit", coinMult: 3, color: "oklch(0.74 0.15 262)" },
  },
  {
    id: "bloodrain",
    name: "Blood Rain",
    blurb: "A red rain falls.",
    chance: 0.2,
    color: "oklch(0.6 0.23 25)",
    trait: { id: "cursed", name: "Cursed", coinMult: 5, color: "oklch(0.6 0.23 25)" },
  },
  {
    id: "aurora",
    name: "Aurora",
    blurb: "Lights dance above.",
    chance: 0.1,
    color: "oklch(0.8 0.18 165)",
    trait: { id: "radiant", name: "Radiant", coinMult: 10, color: "oklch(0.8 0.18 165)" },
  },
  {
    id: "eclipse",
    name: "Solar Eclipse",
    blurb: "The sun goes dark.",
    chance: 0.15,
    color: "oklch(0.58 0.2 300)",
    trait: { id: "umbral", name: "Umbral", coinMult: 8, color: "oklch(0.58 0.2 300)" },
  },
  {
    id: "glitchstorm",
    name: "Glitchstorm",
    blurb: "Reality is breaking up.",
    chance: 0.08,
    color: "oklch(0.82 0.24 150)",
    trait: { id: "corrupted", name: "Corrupted", coinMult: 15, color: "oklch(0.82 0.24 150)" },
  },
  {
    id: "supernova",
    name: "Supernova",
    blurb: "A star just died overhead.",
    chance: 0.04,
    color: "oklch(0.85 0.17 60)",
    trait: { id: "transcendent", name: "Transcendent", coinMult: 25, color: "oklch(0.85 0.17 60)" },
  },
  {
    id: "voidstorm",
    name: "Void Storm",
    blurb: "Something is watching.",
    chance: 0.02,
    color: "oklch(0.55 0.24 330)",
    trait: { id: "voidborn", name: "Voidborn", coinMult: 50, color: "oklch(0.55 0.24 330)" },
  },
];

/** A mutation is a trait that marks an aura without changing its coin value. */
const mutation = (id: string, name: string, color: string): Trait => ({ id, name, coinMult: 1, color, mutation: true });

/**
 * Biomes that arrive and leave on their own. Each one leaves a mutation on some of the
 * auras rolled while it is active; a couple of them also bend luck a little.
 */
export const NATURAL_WEATHERS: Weather[] = [
  {
    id: "rain",
    name: "Rain",
    blurb: "Soft rain drifts across the void.",
    chance: 0.4,
    color: "oklch(0.72 0.12 235)",
    trait: mutation("rain", "Rain", "oklch(0.72 0.12 235)"),
    weight: 26,
    minMs: 90_000,
    maxMs: 210_000,
  },
  {
    id: "thunderstorm",
    name: "Thunderstorm",
    blurb: "Thunder rolls and the rain comes down hard.",
    chance: 0.45,
    luck: 1.25,
    color: "oklch(0.7 0.15 285)",
    trait: mutation("rain", "Rain", "oklch(0.72 0.12 235)"),
    weight: 18,
    minMs: 80_000,
    maxMs: 180_000,
  },
  {
    id: "snowfall",
    name: "Snowfall",
    blurb: "Quiet snow settles over everything.",
    chance: 0.28,
    color: "oklch(0.9 0.05 240)",
    trait: mutation("snow", "Snow", "oklch(0.9 0.05 240)"),
    weight: 14,
    minMs: 90_000,
    maxMs: 200_000,
  },
  {
    id: "fog",
    name: "Fog",
    blurb: "The void disappears into mist.",
    chance: 0.22,
    color: "oklch(0.75 0.03 250)",
    trait: mutation("mist", "Mist", "oklch(0.75 0.03 250)"),
    weight: 13,
    minMs: 70_000,
    maxMs: 160_000,
  },
  {
    id: "sandstorm",
    name: "Sandstorm",
    blurb: "Grit fills the air.",
    chance: 0.3,
    color: "oklch(0.78 0.12 75)",
    trait: mutation("sand", "Sand", "oklch(0.78 0.12 75)"),
    weight: 12,
    minMs: 80_000,
    maxMs: 170_000,
  },
  {
    id: "heatwave",
    name: "Heatwave",
    blurb: "The air shimmers and will not sit still.",
    chance: 0.26,
    luck: 1.1,
    color: "oklch(0.8 0.16 45)",
    trait: mutation("ember", "Ember", "oklch(0.8 0.16 45)"),
    weight: 11,
    minMs: 80_000,
    maxMs: 180_000,
  },
  {
    id: "blizzard",
    name: "Blizzard",
    blurb: "Snow and wind tear across the biome.",
    chance: 0.24,
    color: "oklch(0.86 0.07 220)",
    trait: mutation("frost", "Frost", "oklch(0.86 0.07 220)"),
    weight: 10,
    minMs: 80_000,
    maxMs: 180_000,
  },
  {
    id: "acidrain",
    name: "Acid Rain",
    blurb: "The rain hisses where it lands.",
    chance: 0.18,
    color: "oklch(0.8 0.2 130)",
    trait: mutation("acid", "Acid", "oklch(0.8 0.2 130)"),
    weight: 8,
    minMs: 70_000,
    maxMs: 150_000,
  },
  {
    id: "meteor",
    name: "Meteor Shower",
    blurb: "Burning stones fall through the sky.",
    chance: 0.12,
    luck: 1.5,
    color: "oklch(0.72 0.18 55)",
    trait: mutation("meteor", "Meteor", "oklch(0.72 0.18 55)"),
    weight: 5,
    minMs: 60_000,
    maxMs: 120_000,
  },
];

export const ALL_WEATHERS: Weather[] = [...WEATHERS, ...NATURAL_WEATHERS];
export const WEATHER_BY_ID: Record<string, Weather> = Object.fromEntries(ALL_WEATHERS.map((w) => [w.id, w]));
export const TRAIT_BY_ID: Record<string, Trait> = Object.fromEntries(ALL_WEATHERS.map((w) => [w.trait.id, w.trait]));

/** During a weather, a rolled aura has that weather's chance to gain its trait. No weather = no trait. */
export function rollTrait(weatherId: string | null, rng: () => number = Math.random): Trait | null {
  const w = weatherId ? WEATHER_BY_ID[weatherId] : undefined;
  if (!w) return null;
  return rng() < w.chance ? w.trait : null;
}

/** Luck a weather adds to every roll right now. Calm weather adds nothing. */
export function weatherLuck(weatherId: string | null): number {
  const w = weatherId ? WEATHER_BY_ID[weatherId] : undefined;
  return w?.luck && w.luck > 1 ? w.luck : 1;
}

const TOTAL_WEIGHT = NATURAL_WEATHERS.reduce((n, w) => n + (w.weight ?? 1), 0);

/** Weighted pick of the next natural weather. */
export function pickNaturalWeather(rng: () => number = Math.random): Weather {
  let roll = rng() * TOTAL_WEIGHT;
  for (const w of NATURAL_WEATHERS) {
    roll -= w.weight ?? 1;
    if (roll <= 0) return w;
  }
  return NATURAL_WEATHERS[NATURAL_WEATHERS.length - 1]!;
}

/** How long one natural weather lasts. */
export function naturalDuration(w: Weather, rng: () => number = Math.random): number {
  const min = w.minMs ?? 90_000;
  const max = w.maxMs ?? 210_000;
  return Math.round(min + rng() * Math.max(0, max - min));
}
