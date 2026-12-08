/** Weathers are started from the admin panel. While one is active, each rolled aura has a chance to gain its trait. */
export interface Trait {
  id: string;
  name: string;
  /** Coins from the roll are multiplied by this. */
  coinMult: number;
  color: string;
}

export interface Weather {
  id: string;
  name: string;
  blurb: string;
  /** Chance (0-1) that a rolled aura gains the trait. */
  chance: number;
  trait: Trait;
  color: string;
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

export const WEATHER_BY_ID: Record<string, Weather> = Object.fromEntries(WEATHERS.map((w) => [w.id, w]));
export const TRAIT_BY_ID: Record<string, Trait> = Object.fromEntries(WEATHERS.map((w) => [w.trait.id, w.trait]));

/** During a weather, a rolled aura has that weather's chance to gain its trait. No weather = no trait. */
export function rollTrait(weatherId: string | null, rng: () => number = Math.random): Trait | null {
  const w = weatherId ? WEATHER_BY_ID[weatherId] : undefined;
  if (!w) return null;
  return rng() < w.chance ? w.trait : null;
}
