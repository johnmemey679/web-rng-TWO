import type { BiomeId } from "./biomes";

export type Tier = "basic" | "rare" | "epic" | "legendary" | "mythic";

export interface Aura {
  id: string;
  name: string;
  /** Shown as "1 in N". */
  chance: number;
  color: string;
  /** Extra cutscene layers that match the aura (shown from Epic up). */
  theme?: Theme;
  /** A one-of-a-kind set of cutscene layers, only for the blackout auras. */
  finale?: Finale;
  fusionOnly?: boolean;
  biomeOnly?: BiomeId;
}

export type Finale = "requiem" | "omega" | "hollow" | "curse";

export type Theme =
  | "fire"
  | "water"
  | "frost"
  | "lightning"
  | "nature"
  | "drip"
  | "galaxy"
  | "void"
  | "eclipse"
  | "glitch"
  | "prism";

/** Odds from which a cutscene gets its longest, most detailed form. */
export const BEYOND_FROM = 10_000_000;

/** Odds from which the screen slowly turns black before the cutscene starts. */
export const BLACKOUT_FROM = 10_000_000_000;
export const BLACKOUT_INTRO_MS = 4000;
export const BLACKOUT_CUTSCENE_MS = 10_000;

/** Ordered from most common to rarest. "common" is the fallback roll. */
export const AURAS: readonly Aura[] = ([
  { id: "common", name: "Common", chance: 2, color: "oklch(0.78 0.01 250)" },
  { id: "uncommon", name: "Uncommon", chance: 4, color: "oklch(0.82 0.15 145)" },
  { id: "good", name: "Good", chance: 5, color: "oklch(0.7 0.15 240)" },
  { id: "natural", name: "Natural", chance: 8, color: "oklch(0.68 0.17 140)" },
  { id: "rare", name: "Rare", chance: 16, color: "oklch(0.58 0.2 260)" },
  { id: "divinus", name: "Divinus", chance: 32, color: "oklch(0.9 0.1 95)" },
  { id: "crystallized", name: "Crystallized", chance: 64, color: "oklch(0.76 0.15 330)" },
  { id: "rage", name: "Rage", chance: 128, color: "oklch(0.62 0.23 27)" },
  { id: "topaz", name: "Topaz", chance: 150, color: "oklch(0.78 0.16 65)" },
  { id: "ruby", name: "Ruby", chance: 350, color: "oklch(0.56 0.22 15)" },
  { id: "forbidden", name: "Forbidden", chance: 404, color: "oklch(0.52 0.14 160)" },
  { id: "emerald", name: "Emerald", chance: 500, color: "oklch(0.72 0.18 160)" },
  { id: "sapphire", name: "Sapphire", chance: 800, color: "oklch(0.56 0.2 265)" },
  { id: "aquamarine", name: "Aquamarine", chance: 900, color: "oklch(0.84 0.1 195)" },
  { id: "gilded", name: "Gilded", chance: 1024, color: "oklch(0.83 0.15 85)" },
  { id: "wind", name: "Wind", chance: 1200, color: "oklch(0.9 0.07 170)" },
  { id: "jackpot", name: "Jackpot", chance: 1777, color: "oklch(0.86 0.17 95)" },
  { id: "ink", name: "Ink", chance: 2222, color: "oklch(0.4 0.03 270)", theme: "drip" },
  { id: "flora", name: "Flora", chance: 2500, color: "oklch(0.8 0.2 140)", theme: "nature" },
  { id: "diaboli", name: "Diaboli", chance: 4004, color: "oklch(0.5 0.22 20)", theme: "fire" },
  { id: "precious", name: "Precious", chance: 5000, color: "oklch(0.76 0.13 210)", theme: "frost" },
  { id: "glacier", name: "Glacier", chance: 6000, color: "oklch(0.88 0.08 220)", theme: "frost" },
  { id: "magnetic", name: "Magnetic", chance: 8192, color: "oklch(0.62 0.18 250)", theme: "lightning" },
  { id: "undead", name: "Undead", chance: 12000, color: "oklch(0.72 0.15 130)", theme: "nature" },
  { id: "corrosive", name: "Corrosive", chance: 15000, color: "oklch(0.82 0.2 125)" },
  { id: "lostsoul", name: "Lost Soul", chance: 22000, color: "oklch(0.8 0.08 220)" },
  { id: "solar", name: "Solar", chance: 40000, color: "oklch(0.82 0.18 70)", theme: "fire" },
  { id: "bleeding", name: "Bleeding", chance: 50000, color: "oklch(0.52 0.22 25)", theme: "drip" },
  { id: "thunder", name: "Thunder", chance: 75000, color: "oklch(0.88 0.17 100)", theme: "lightning" },
  { id: "starscourge", name: "Starscourge", chance: 100000, color: "oklch(0.76 0.17 50)", theme: "fire" },
  { id: "hades", name: "Hades", chance: 166000, color: "oklch(0.5 0.18 300)", theme: "fire" },
  { id: "tidal", name: "Tidal", chance: 250000, color: "oklch(0.7 0.15 230)", theme: "water" },
  { id: "celestial", name: "Celestial", chance: 350000, color: "oklch(0.93 0.08 90)", theme: "galaxy" },
  { id: "bloodmoon", name: "Bloodmoon", chance: 500000, color: "oklch(0.55 0.24 25)", theme: "drip" },
  { id: "abyssal", name: "Abyssal", chance: 800000, color: "oklch(0.45 0.12 250)", theme: "water" },
  { id: "glitch", name: "Glitch", chance: 1210000, color: "oklch(0.8 0.25 150)", theme: "glitch" },
  { id: "astral", name: "Astral", chance: 1336000, color: "oklch(0.58 0.22 300)", theme: "galaxy" },
  { id: "arcane", name: "Arcane", chance: 3000000, color: "oklch(0.72 0.15 200)", theme: "lightning" },
  { id: "supernova", name: "Supernova", chance: 5000000, color: "oklch(0.8 0.19 55)", theme: "fire" },
  { id: "oblivion", name: "Oblivion", chance: 10000000, color: "oklch(0.4 0.16 320)", theme: "void" },
  { id: "galaxy", name: "Galaxy", chance: 25000000, color: "oklch(0.65 0.22 285)", theme: "galaxy" },
  { id: "eclipse", name: "Eclipse", chance: 50000000, color: "oklch(0.85 0.14 80)", theme: "eclipse" },
  { id: "nebula", name: "Nebula", chance: 50000000, color: "oklch(0.72 0.2 290)", theme: "galaxy" },
  { id: "quasar", name: "Quasar", chance: 100000000, color: "oklch(0.86 0.18 195)", theme: "galaxy" },
  { id: "singularity", name: "Singularity", chance: 200000000, color: "oklch(0.6 0.25 310)", theme: "void" },
  { id: "eventhorizon", name: "Event Horizon", chance: 300000000, color: "oklch(0.68 0.19 275)", theme: "void" },
  { id: "genesis", name: "Genesis", chance: 1000000000, color: "oklch(0.85 0.2 20)", theme: "prism" },
  { id: "paradox", name: "Paradox", chance: 2000000000, color: "oklch(0.78 0.2 190)", theme: "glitch" },
  { id: "requiem", name: "Requiem", chance: 10000000000, color: "oklch(0.62 0.26 15)", theme: "eclipse", finale: "requiem" },
  { id: "omega", name: "Omega", chance: 20000000000, color: "oklch(0.92 0.12 100)", theme: "prism", finale: "omega" },
  { id: "eternity", name: "Eternity", chance: 50000000000, color: "oklch(0.72 0.19 250)", theme: "void", finale: "requiem" },
  { id: "infinity", name: "Infinity", chance: 100000000000, color: "oklch(0.8 0.22 330)", finale: "hollow" },
  { id: "nightmare", name: "Nightmare", chance: 150000000000, color: "oklch(0.46 0.2 350)", theme: "drip", finale: "requiem" },
  { id: "curse", name: "Curse", chance: 250000000000, color: "oklch(0.58 0.25 22)", theme: "drip", finale: "curse" },
  { id: "blossom", name: "Blossom", chance: 3_333, color: "var(--potion-luck)", theme: "nature" },
  { id: "wildfire", name: "Wildfire", chance: 18_000, color: "var(--biome-rift)", theme: "fire" },
  { id: "voltage", name: "Voltage", chance: 90_000, color: "var(--biome-pulsar)", theme: "lightning" },
  { id: "monsoon", name: "Monsoon", chance: 650_000, color: "var(--biome-sea)", theme: "water" },
  { id: "phantom", name: "Phantom", chance: 2_500_000, color: "var(--fusion-boundless)", theme: "void" },
  { id: "absolute-zero", name: "Absolute Zero", chance: 12_000_000, color: "var(--biome-frost)", theme: "frost" },
  { id: "overdrive", name: "Overdrive", chance: 75_000_000, color: "var(--potion-luck)", theme: "glitch" },
  { id: "extinction", name: "Extinction", chance: 450_000_000, color: "var(--hp-red)", theme: "fire" },
  { id: "chronos", name: "Chronos", chance: 6_000_000_000, color: "var(--fusion-resonance)", theme: "glitch" },
  { id: "ragnarok", name: "Ragnarok", chance: 75_000_000_000, color: "var(--biome-rift)", theme: "fire" },
  { id: "seraphim", name: "Seraphim", chance: 180_000_000_000, color: "var(--potion-heavenly)", theme: "prism" },
  { id: "null-sovereign", name: "Null Sovereign", chance: 500_000_000_000, color: "var(--potion-oblivion)", theme: "void" },
  { id: "drowned", name: "Drowned", chance: 120_000_000, color: "var(--fusion-resonance)", theme: "water", biomeOnly: "sea" },
  { id: "poseidon", name: "Poseidon", chance: 60_000_000_000, color: "var(--biome-frost)", theme: "frost", biomeOnly: "sea" },
  { id: "cinder", name: "Cinder", chance: 200_000_000, color: "var(--biome-ash)", theme: "fire", biomeOnly: "rift" },
  { id: "apocalypse", name: "Apocalypse", chance: 90_000_000_000, color: "var(--curse-red)", theme: "fire", biomeOnly: "rift" },
  { id: "comet", name: "Comet", chance: 600_000_000, color: "var(--fusion-boundless)", theme: "galaxy", biomeOnly: "stellar" },
  { id: "astral-king", name: "Astral King", chance: 120_000_000_000, color: "var(--biome-stellar)", theme: "void", biomeOnly: "stellar" },
  { id: "leviathan", name: "Leviathan", chance: 500_000_000, color: "var(--biome-sea)", theme: "water", biomeOnly: "sea" },
  { id: "permafrost", name: "Permafrost", chance: 3_000_000_000, color: "var(--biome-frost)", theme: "frost", biomeOnly: "sea" },
  { id: "ocean-sovereign", name: "Ocean Sovereign", chance: 30_000_000_000, color: "var(--biome-sea)", theme: "water", finale: "omega", biomeOnly: "sea" },
  { id: "hellfire", name: "Hellfire", chance: 500_000_000, color: "var(--biome-rift)", theme: "fire", biomeOnly: "rift" },
  { id: "ashen-king", name: "Ashen King", chance: 5_000_000_000, color: "var(--biome-ash)", theme: "fire", biomeOnly: "rift" },
  { id: "infernal-emperor", name: "Infernal Emperor", chance: 30_000_000_000, color: "var(--biome-rift)", theme: "fire", finale: "requiem", biomeOnly: "rift" },
  { id: "stardust", name: "Stardust", chance: 750_000_000, color: "var(--biome-stellar)", theme: "galaxy", biomeOnly: "stellar" },
  { id: "pulsar", name: "Pulsar", chance: 8_000_000_000, color: "var(--biome-pulsar)", theme: "lightning", biomeOnly: "stellar" },
  { id: "cosmic-monarch", name: "Cosmic Monarch", chance: 40_000_000_000, color: "var(--biome-stellar)", theme: "galaxy", finale: "omega", biomeOnly: "stellar" },
  { id: "petalstorm", name: "Petalstorm", chance: 2_800, color: "oklch(0.82 0.19 335)", theme: "nature" },
  { id: "stormcaller", name: "Stormcaller", chance: 9_500, color: "oklch(0.78 0.2 245)", theme: "lightning" },
  { id: "mirage", name: "Mirage", chance: 28_000, color: "oklch(0.78 0.14 55)", theme: "prism" },
  { id: "deepwood", name: "Deepwood", chance: 62_000, color: "oklch(0.48 0.15 145)", theme: "nature" },
  { id: "sunforge", name: "Sunforge", chance: 130_000, color: "oklch(0.82 0.19 65)", theme: "fire" },
  { id: "moonlit", name: "Moonlit", chance: 210_000, color: "oklch(0.76 0.12 265)", theme: "galaxy" },
  { id: "frostbite", name: "Frostbite", chance: 420_000, color: "oklch(0.82 0.12 215)", theme: "frost" },
  { id: "maelstrom", name: "Maelstrom", chance: 950_000, color: "oklch(0.62 0.18 225)", theme: "water" },
  { id: "dreamweaver", name: "Dreamweaver", chance: 1_800_000, color: "oklch(0.75 0.18 305)", theme: "prism" },
  { id: "radiant", name: "Radiant", chance: 3_800_000, color: "oklch(0.9 0.16 95)", theme: "prism" },
  { id: "voidwalker", name: "Voidwalker", chance: 8_200_000, color: "oklch(0.45 0.18 285)", theme: "void" },
  { id: "afterimage", name: "Afterimage", chance: 16_000_000, color: "oklch(0.7 0.2 190)", theme: "glitch" },
  { id: "starborn", name: "Starborn", chance: 32_000_000, color: "oklch(0.82 0.16 250)", theme: "galaxy" },
  { id: "blackout", name: "Blackout", chance: 68_000_000, color: "oklch(0.28 0.04 275)", theme: "void" },
  { id: "aurora", name: "Aurora", chance: 125_000_000, color: "oklch(0.82 0.2 160)", theme: "prism" },
  { id: "worldender", name: "Worldender", chance: 240_000_000, color: "oklch(0.55 0.23 20)", theme: "fire" },
  { id: "celestial-flare", name: "Celestial Flare", chance: 480_000_000, color: "oklch(0.88 0.18 70)", theme: "fire" },
  { id: "timekeeper", name: "Timekeeper", chance: 900_000_000, color: "oklch(0.72 0.16 185)", theme: "glitch" },
  { id: "dream-eater", name: "Dream Eater", chance: 1_800_000_000, color: "oklch(0.5 0.19 310)", theme: "void" },
  { id: "divine-judgement", name: "Divine Judgement", chance: 3_600_000_000, color: "oklch(0.9 0.12 100)", theme: "prism" },
  { id: "void-emperor", name: "Void Emperor", chance: 7_200_000_000, color: "oklch(0.38 0.2 290)", theme: "void" },
  { id: "stellar-wrath", name: "Stellar Wrath", chance: 14_000_000_000, color: "oklch(0.78 0.2 30)", theme: "fire" },
  { id: "heavenfall", name: "Heavenfall", chance: 28_000_000_000, color: "oklch(0.86 0.15 210)", theme: "galaxy" },
  { id: "dreadnought", name: "Dreadnought", chance: 56_000_000_000, color: "oklch(0.42 0.15 250)", theme: "eclipse" },
  { id: "zenith", name: "Zenith", chance: 110_000_000_000, color: "oklch(0.92 0.14 85)", theme: "prism" },
  { id: "eon", name: "Eon", chance: 220_000_000_000, color: "oklch(0.7 0.2 195)", theme: "glitch" },
  { id: "worldsoul", name: "Worldsoul", chance: 440_000_000_000, color: "oklch(0.7 0.18 145)", theme: "nature" },
  { id: "absolute", name: "The Absolute", chance: 880_000_000_000, color: "oklch(0.9 0.16 300)", theme: "void" },
  { id: "primordial", name: "Primordial", chance: 1_600_000_000_000, color: "oklch(0.78 0.2 45)", theme: "eclipse" },
  { id: "last-light", name: "Last Light", chance: 3_200_000_000_000, color: "oklch(0.94 0.12 95)", theme: "prism" },
  { id: "godspeed", name: "Godspeed", chance: 6_400_000_000_000, color: "oklch(0.82 0.2 205)", theme: "lightning" },
  { id: "endless-night", name: "Endless Night", chance: 12_800_000_000_000, color: "oklch(0.3 0.14 285)", theme: "void" },
  { id: "omni", name: "Omni", chance: 25_600_000_000_000, color: "oklch(0.86 0.2 320)", theme: "prism" },
  { id: "astral-apex", name: "Astral Apex", chance: 51_200_000_000_000, color: "oklch(0.76 0.18 260)", theme: "galaxy" },
  { id: "creation", name: "Creation", chance: 102_400_000_000_000, color: "oklch(0.88 0.17 145)", theme: "nature" },
  { id: "finality", name: "Finality", chance: 204_800_000_000_000, color: "oklch(0.52 0.2 15)", theme: "eclipse" },
  { id: "zenith-prime", name: "Zenith Prime", chance: 409_600_000_000_000, color: "oklch(0.92 0.15 85)", theme: "prism" },
  { id: "infinite-dawn", name: "Infinite Dawn", chance: 819_200_000_000_000, color: "oklch(0.9 0.17 60)", theme: "fire" },
  { id: "the-unwritten", name: "The Unwritten", chance: 1_638_400_000_000_000, color: "oklch(0.7 0.2 285)", theme: "glitch" },
  { id: "apex-of-all", name: "Apex of All", chance: 3_276_800_000_000_000, color: "oklch(0.88 0.18 200)", theme: "void" },
  { id: "fusion-alloy", name: "Alloy", chance: 2000, color: "var(--fusion-alloy)", theme: "lightning", fusionOnly: true },
  { id: "fusion-resonance", name: "Resonance", chance: 2000000, color: "var(--fusion-resonance)", theme: "water", fusionOnly: true },
  { id: "fusion-chimera", name: "Chimera", chance: 500000000, color: "var(--fusion-chimera)", theme: "fire", fusionOnly: true },
  { id: "fusion-cataclysm", name: "Cataclysm", chance: 5000000000, color: "var(--fusion-cataclysm)", theme: "lightning", fusionOnly: true },
  { id: "fusion-duality", name: "Duality", chance: 500000000000, color: "var(--fusion-duality)", theme: "prism", finale: "omega", fusionOnly: true },
  { id: "fusion-boundless", name: "Boundless Void", chance: 1000000000000, color: "var(--fusion-boundless)", theme: "void", finale: "hollow", fusionOnly: true },
] satisfies Aura[]).sort((a, b) => a.chance - b.chance);

export const AURA_BY_ID: Record<string, Aura> = Object.fromEntries(AURAS.map((a) => [a.id, a]));

export const COMMON: Aura = AURAS[0] as Aura;

export function getAura(id: string): Aura {
  return AURA_BY_ID[id] ?? COMMON;
}

/** Which screen effect an aura triggers. */
export function tierOf(chance: number): Tier {
  if (chance >= 100_000) return "mythic";
  if (chance >= 10_000) return "legendary";
  if (chance >= 1_000) return "epic";
  if (chance >= 100) return "rare";
  return "basic";
}

export const TIER_LABEL: Record<Tier, string> = {
  basic: "Basic",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
  mythic: "Mythic",
};

/** Rarest first. Fusion-only auras are left out: nobody can roll them. */
export const ROLLABLE_BY_RARITY: readonly Aura[] = AURAS.filter((a) => !a.fusionOnly).sort(
  (a, b) => b.chance - a.chance,
);

/** How many of the rarest auras are announced to everyone in chat. */
export const GLOBAL_TOP_N = 10;
/** A single roll at 1 in a quadrillion or rarer is announced even if the list grows. */
export const GLOBAL_MIN_CHANCE = 1_000_000_000_000_000;

/** 1-based place in the rarest-aura list, or null for fusion-only auras. */
export function rarityRank(aura: Aura): number | null {
  const i = ROLLABLE_BY_RARITY.findIndex((a) => a.id === aura.id);
  return i < 0 ? null : i + 1;
}

/** True for the top 10 rarest auras and for anything 1 in a quadrillion or rarer. */
export function isGlobalRoll(aura: Aura): boolean {
  if (aura.chance >= GLOBAL_MIN_CHANCE) return true;
  const rank = rarityRank(aura);
  return rank !== null && rank <= GLOBAL_TOP_N;
}

const SCALES: readonly (readonly [number, string])[] = [
  [1_000_000_000_000_000, "quadrillion"],
  [1_000_000_000_000, "trillion"],
  [1_000_000_000, "billion"],
  [1_000_000, "million"],
];

/** "1 in 30 billion" for big odds, plain thousands separators for small ones. */
export function oddsLabel(chance: number): string {
  for (const [size, name] of SCALES) {
    if (chance >= size) {
      const n = Math.round((chance / size) * 100) / 100;
      return `1 in ${n.toLocaleString("en-US")} ${name}`;
    }
  }
  return `1 in ${Math.round(chance).toLocaleString("en-US")}`;
}
