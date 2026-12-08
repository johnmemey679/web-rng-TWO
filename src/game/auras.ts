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
  // ── 150 extra auras: a few near-common, then rare → mythic → million → billion → beyond.
  // Cutscenes come from the shared theme layers (fire, water, frost, lightning, nature, drip,
  // galaxy, void, eclipse, glitch, prism); the rarest new ones also get a finale.
  { id: "ember", name: "Ember", chance: 34, color: "oklch(0.72 0.17 45)" },
  { id: "dewdrop", name: "Dewdrop", chance: 38, color: "oklch(0.86 0.09 190)" },
  { id: "pebble", name: "Pebble", chance: 42, color: "oklch(0.66 0.03 80)" },
  { id: "breeze", name: "Breeze", chance: 46, color: "oklch(0.9 0.06 165)" },
  { id: "clover", name: "Clover", chance: 52, color: "oklch(0.8 0.18 150)" },
  { id: "copper", name: "Copper", chance: 57, color: "oklch(0.68 0.12 55)" },
  { id: "drizzle", name: "Drizzle", chance: 61, color: "oklch(0.8 0.09 225)" },
  { id: "honey", name: "Honey", chance: 66, color: "oklch(0.84 0.15 80)" },
  { id: "sparrow", name: "Sparrow", chance: 72, color: "oklch(0.7 0.09 60)" },
  { id: "lantern", name: "Lantern", chance: 77, color: "oklch(0.86 0.14 75)" },
  { id: "driftwood", name: "Driftwood", chance: 83, color: "oklch(0.62 0.07 70)" },
  { id: "frostbloom", name: "Frostbloom", chance: 88, color: "oklch(0.88 0.08 200)" },
  { id: "sparkle", name: "Sparkle", chance: 93, color: "oklch(0.9 0.13 95)" },
  { id: "moonstone", name: "Moonstone", chance: 98, color: "oklch(0.86 0.06 260)" },

  { id: "ironbark", name: "Ironbark", chance: 104, color: "oklch(0.52 0.08 130)", theme: "nature" },
  { id: "tidepool", name: "Tidepool", chance: 112, color: "oklch(0.74 0.12 205)", theme: "water" },
  { id: "cinderstorm", name: "Cinderstorm", chance: 121, color: "oklch(0.66 0.19 40)", theme: "fire" },
  { id: "glacierite", name: "Glacierite", chance: 133, color: "oklch(0.86 0.08 215)", theme: "frost" },
  { id: "zephyr", name: "Zephyr", chance: 145, color: "oklch(0.9 0.09 185)", theme: "lightning" },
  { id: "sandstone", name: "Sandstone", chance: 158, color: "oklch(0.78 0.11 75)", theme: "nature" },
  { id: "inkblot", name: "Inkblot", chance: 172, color: "oklch(0.36 0.04 280)", theme: "drip" },
  { id: "nightjar", name: "Nightjar", chance: 187, color: "oklch(0.4 0.09 285)", theme: "void" },
  { id: "amberglow", name: "Amberglow", chance: 203, color: "oklch(0.82 0.14 65)", theme: "fire" },
  { id: "coralreef", name: "Coral Reef", chance: 219, color: "oklch(0.78 0.16 25)", theme: "water" },
  { id: "runic", name: "Runic", chance: 236, color: "oklch(0.76 0.15 175)", theme: "glitch" },
  { id: "moonpetal", name: "Moonpetal", chance: 254, color: "oklch(0.88 0.09 300)", theme: "nature" },
  { id: "staticveil", name: "Static Veil", chance: 273, color: "oklch(0.8 0.17 250)", theme: "lightning" },
  { id: "hollowbone", name: "Hollowbone", chance: 292, color: "oklch(0.82 0.03 90)", theme: "drip" },
  { id: "frostlace", name: "Frostlace", chance: 311, color: "oklch(0.92 0.06 210)", theme: "frost" },
  { id: "sunbeam", name: "Sunbeam", chance: 332, color: "oklch(0.9 0.16 90)", theme: "prism" },
  { id: "obsidianshard", name: "Obsidian Shard", chance: 354, color: "oklch(0.3 0.06 290)", theme: "void" },
  { id: "willowisp", name: "Will-o'-Wisp", chance: 377, color: "oklch(0.84 0.16 130)", theme: "galaxy" },
  { id: "venomdrop", name: "Venomdrop", chance: 402, color: "oklch(0.78 0.22 135)", theme: "nature" },
  { id: "cloudburst", name: "Cloudburst", chance: 428, color: "oklch(0.76 0.13 235)", theme: "water" },
  { id: "emberdrift", name: "Emberdrift", chance: 455, color: "oklch(0.74 0.2 50)", theme: "fire" },
  { id: "mirrored", name: "Mirrored", chance: 483, color: "oklch(0.88 0.07 200)", theme: "prism" },
  { id: "sandstorm", name: "Sandstorm", chance: 512, color: "oklch(0.8 0.12 70)", theme: "nature" },
  { id: "ironveil", name: "Ironveil", chance: 541, color: "oklch(0.58 0.06 250)", theme: "eclipse" },
  { id: "dustdevil", name: "Dust Devil", chance: 571, color: "oklch(0.76 0.1 65)", theme: "lightning" },
  { id: "gravecandle", name: "Gravecandle", chance: 602, color: "oklch(0.72 0.12 60)", theme: "drip" },
  { id: "aurorite", name: "Aurorite", chance: 634, color: "oklch(0.84 0.16 170)", theme: "prism" },
  { id: "brambleheart", name: "Brambleheart", chance: 667, color: "oklch(0.6 0.16 140)", theme: "nature" },
  { id: "stormglass", name: "Stormglass", chance: 701, color: "oklch(0.8 0.12 210)", theme: "water" },
  { id: "ashfall", name: "Ashfall", chance: 736, color: "oklch(0.68 0.1 45)", theme: "fire" },

  { id: "thunderveil", name: "Thunderveil", chance: 1_050, color: "oklch(0.86 0.16 100)", theme: "lightning" },
  { id: "frostsiren", name: "Frostsiren", chance: 1_240, color: "oklch(0.88 0.09 205)", theme: "frost" },
  { id: "lavafall", name: "Lavafall", chance: 1_470, color: "oklch(0.68 0.22 40)", theme: "fire" },
  { id: "dreamscape", name: "Dreamscape", chance: 1_730, color: "oklch(0.82 0.14 310)", theme: "prism" },
  { id: "marrow", name: "Marrow", chance: 2_020, color: "oklch(0.8 0.12 20)", theme: "drip" },
  { id: "sapphirewind", name: "Sapphire Wind", chance: 2_340, color: "oklch(0.66 0.19 255)", theme: "water" },
  { id: "specterlight", name: "Specterlight", chance: 2_700, color: "oklch(0.78 0.11 230)", theme: "void" },
  { id: "thorncrown", name: "Thorncrown", chance: 3_100, color: "oklch(0.62 0.18 135)", theme: "nature" },
  { id: "solstice", name: "Solstice", chance: 3_550, color: "oklch(0.88 0.15 85)", theme: "prism" },
  { id: "hexbolt", name: "Hexbolt", chance: 4_050, color: "oklch(0.8 0.22 150)", theme: "glitch" },
  { id: "rimeshard", name: "Rimeshard", chance: 4_600, color: "oklch(0.9 0.07 220)", theme: "frost" },
  { id: "wildfireheart", name: "Wildfire Heart", chance: 5_200, color: "oklch(0.7 0.23 35)", theme: "fire" },
  { id: "tidecaller", name: "Tidecaller", chance: 5_900, color: "oklch(0.72 0.15 215)", theme: "water" },
  { id: "gravesteel", name: "Gravesteel", chance: 6_700, color: "oklch(0.56 0.07 260)", theme: "drip" },
  { id: "starforge", name: "Starforge", chance: 7_600, color: "oklch(0.82 0.16 45)", theme: "galaxy" },
  { id: "venomcrown", name: "Venomcrown", chance: 8_600, color: "oklch(0.74 0.24 140)", theme: "nature" },
  { id: "thundercloud", name: "Thundercloud", chance: 9_700, color: "oklch(0.7 0.16 265)", theme: "lightning" },
  { id: "prismshard", name: "Prismshard", chance: 11_000, color: "oklch(0.88 0.14 330)", theme: "prism" },
  { id: "hollowmoon", name: "Hollow Moon", chance: 12_400, color: "oklch(0.86 0.09 75)", theme: "eclipse" },
  { id: "voidpetal", name: "Voidpetal", chance: 14_000, color: "oklch(0.46 0.19 295)", theme: "void" },
  { id: "cinderwake", name: "Cinderwake", chance: 15_800, color: "oklch(0.66 0.2 30)", theme: "fire" },
  { id: "frostrevenant", name: "Frost Revenant", chance: 17_800, color: "oklch(0.8 0.1 195)", theme: "frost" },
  { id: "sunshatter", name: "Sunshatter", chance: 20_000, color: "oklch(0.84 0.2 70)", theme: "fire" },
  { id: "abyssdive", name: "Abyssdive", chance: 22_500, color: "oklch(0.5 0.13 240)", theme: "water" },
  { id: "glitchwraith", name: "Glitchwraith", chance: 25_300, color: "oklch(0.78 0.24 160)", theme: "glitch" },
  { id: "nightsong", name: "Nightsong", chance: 28_400, color: "oklch(0.6 0.17 285)", theme: "galaxy" },
  { id: "dustempress", name: "Dust Empress", chance: 31_900, color: "oklch(0.78 0.11 60)", theme: "nature" },
  { id: "bloodquill", name: "Bloodquill", chance: 35_800, color: "oklch(0.52 0.21 20)", theme: "drip" },
  { id: "stormforged", name: "Stormforged", chance: 40_200, color: "oklch(0.84 0.15 110)", theme: "lightning" },
  { id: "mirrorlily", name: "Mirrorlily", chance: 45_100, color: "oklch(0.86 0.1 210)", theme: "water" },
  { id: "eclipsed", name: "Eclipsed", chance: 50_600, color: "oklch(0.8 0.13 70)", theme: "eclipse" },
  { id: "soulforge", name: "Soulforge", chance: 56_800, color: "oklch(0.62 0.2 305)", theme: "void" },

  { id: "seraphwing", name: "Seraphwing", chance: 100_500, color: "oklch(0.92 0.11 95)", theme: "prism" },
  { id: "chaosbloom", name: "Chaosbloom", chance: 113_000, color: "oklch(0.78 0.21 320)", theme: "nature" },
  { id: "tidewraith", name: "Tidewraith", chance: 127_000, color: "oklch(0.66 0.15 220)", theme: "water" },
  { id: "pyreking", name: "Pyreking", chance: 143_000, color: "oklch(0.7 0.23 35)", theme: "fire" },
  { id: "frostmonarch", name: "Frost Monarch", chance: 160_000, color: "oklch(0.88 0.08 210)", theme: "frost" },
  { id: "stormbreaker", name: "Stormbreaker", chance: 180_000, color: "oklch(0.82 0.18 245)", theme: "lightning" },
  { id: "voidcrown", name: "Voidcrown", chance: 202_000, color: "oklch(0.44 0.2 300)", theme: "void" },
  { id: "gravebloom", name: "Gravebloom", chance: 227_000, color: "oklch(0.62 0.16 330)", theme: "drip" },
  { id: "starfall", name: "Starfall", chance: 255_000, color: "oklch(0.8 0.16 265)", theme: "galaxy" },
  { id: "auricflame", name: "Auric Flame", chance: 286_000, color: "oklch(0.86 0.17 85)", theme: "fire" },
  { id: "mirrorsoul", name: "Mirrorsoul", chance: 321_000, color: "oklch(0.9 0.1 195)", theme: "prism" },
  { id: "thornlord", name: "Thornlord", chance: 361_000, color: "oklch(0.58 0.19 140)", theme: "nature" },
  { id: "deepfathom", name: "Deepfathom", chance: 405_000, color: "oklch(0.42 0.14 245)", theme: "water" },
  { id: "emberqueen", name: "Emberqueen", chance: 455_000, color: "oklch(0.74 0.2 25)", theme: "fire" },
  { id: "runeking", name: "Runeking", chance: 511_000, color: "oklch(0.8 0.2 175)", theme: "glitch" },
  { id: "nightshade", name: "Nightshade", chance: 574_000, color: "oklch(0.46 0.17 300)", theme: "drip" },
  { id: "sunlord", name: "Sunlord", chance: 645_000, color: "oklch(0.9 0.16 80)", theme: "eclipse" },
  { id: "frostoracle", name: "Frost Oracle", chance: 725_000, color: "oklch(0.9 0.07 200)", theme: "frost" },
  { id: "thunderlord", name: "Thunderlord", chance: 815_000, color: "oklch(0.88 0.17 105)", theme: "lightning" },
  { id: "voidbloom", name: "Voidbloom", chance: 916_000, color: "oklch(0.5 0.21 290)", theme: "void" },
  { id: "celestialking", name: "Celestial King", chance: 1_030_000, color: "oklch(0.86 0.13 255)", theme: "galaxy" },
  { id: "abyssking", name: "Abyssking", chance: 1_160_000, color: "oklch(0.48 0.15 250)", theme: "water" },
  { id: "pyreofages", name: "Pyre of Ages", chance: 1_300_000, color: "oklch(0.72 0.22 45)", theme: "fire" },
  { id: "glitchking", name: "Glitchking", chance: 1_460_000, color: "oklch(0.82 0.25 145)", theme: "glitch" },
  { id: "naturelord", name: "Naturelord", chance: 1_640_000, color: "oklch(0.76 0.2 130)", theme: "nature" },
  { id: "prismlord", name: "Prismlord", chance: 1_840_000, color: "oklch(0.88 0.15 300)", theme: "prism" },
  { id: "soulcollector", name: "Soul Collector", chance: 2_070_000, color: "oklch(0.58 0.2 320)", theme: "void" },
  { id: "bloodmoonrise", name: "Bloodmoon Rise", chance: 2_330_000, color: "oklch(0.56 0.24 22)", theme: "drip" },
  { id: "starweaver", name: "Starweaver", chance: 2_620_000, color: "oklch(0.78 0.18 275)", theme: "galaxy" },
  { id: "stormking", name: "Stormking", chance: 2_940_000, color: "oklch(0.84 0.19 230)", theme: "lightning" },

  { id: "eclipse-archon", name: "Eclipse Archon", chance: 12_600_000, color: "oklch(0.82 0.14 65)", theme: "eclipse" },
  { id: "frost-warden", name: "Frost Warden", chance: 15_500_000, color: "oklch(0.88 0.09 205)", theme: "frost" },
  { id: "pyre-tyrant", name: "Pyre Tyrant", chance: 19_100_000, color: "oklch(0.7 0.24 30)", theme: "fire" },
  { id: "void-herald", name: "Void Herald", chance: 23_600_000, color: "oklch(0.42 0.19 295)", theme: "void" },
  { id: "tide-regent", name: "Tide Regent", chance: 29_100_000, color: "oklch(0.64 0.16 215)", theme: "water" },
  { id: "glitch-vizier", name: "Glitch Vizier", chance: 35_900_000, color: "oklch(0.8 0.24 155)", theme: "glitch" },
  { id: "nature-oracle", name: "Nature Oracle", chance: 44_300_000, color: "oklch(0.74 0.19 135)", theme: "nature" },
  { id: "prism-monarch", name: "Prism Monarch", chance: 54_700_000, color: "oklch(0.9 0.14 320)", theme: "prism" },
  { id: "star-eidolon", name: "Star Eidolon", chance: 67_500_000, color: "oklch(0.76 0.18 270)", theme: "galaxy" },
  { id: "soul-praetor", name: "Soul Praetor", chance: 83_200_000, color: "oklch(0.56 0.21 315)", theme: "void" },
  { id: "blood-warden", name: "Blood Warden", chance: 102_000_000, color: "oklch(0.54 0.23 20)", theme: "drip" },
  { id: "thunder-tyrant", name: "Thunder Tyrant", chance: 126_000_000, color: "oklch(0.86 0.18 100)", theme: "lightning" },
  { id: "frost-regent", name: "Frost Regent", chance: 155_000_000, color: "oklch(0.9 0.08 215)", theme: "frost" },
  { id: "pyre-herald", name: "Pyre Herald", chance: 191_000_000, color: "oklch(0.72 0.23 40)", theme: "fire" },
  { id: "void-monarch", name: "Void Monarch", chance: 236_000_000, color: "oklch(0.4 0.2 300)", theme: "void" },
  { id: "tide-praetor", name: "Tide Praetor", chance: 291_000_000, color: "oklch(0.62 0.16 225)", theme: "water" },
  { id: "glitch-archon", name: "Glitch Archon", chance: 359_000_000, color: "oklch(0.82 0.25 165)", theme: "glitch" },
  { id: "nature-regent", name: "Nature Regent", chance: 443_000_000, color: "oklch(0.72 0.2 140)", theme: "nature" },
  { id: "prism-warden", name: "Prism Warden", chance: 547_000_000, color: "oklch(0.9 0.13 310)", theme: "prism" },
  { id: "star-archon", name: "Star Archon", chance: 675_000_000, color: "oklch(0.78 0.19 285)", theme: "galaxy" },
  { id: "soul-emperor", name: "Soul Emperor", chance: 832_000_000, color: "oklch(0.58 0.22 320)", theme: "void" },
  { id: "blood-archon", name: "Blood Archon", chance: 999_000_000, color: "oklch(0.5 0.24 18)", theme: "drip" },

  { id: "eclipse-overlord", name: "Eclipse Overlord", chance: 1_230_000_000, color: "oklch(0.84 0.15 70)", theme: "eclipse" },
  { id: "frost-deity", name: "Frost Deity", chance: 1_510_000_000, color: "oklch(0.92 0.08 200)", theme: "frost" },
  { id: "pyre-overlord", name: "Pyre Overlord", chance: 1_860_000_000, color: "oklch(0.74 0.24 35)", theme: "fire" },
  { id: "void-ascendant", name: "Void Ascendant", chance: 2_290_000_000, color: "oklch(0.44 0.21 285)", theme: "void" },
  { id: "tide-deity", name: "Tide Deity", chance: 2_820_000_000, color: "oklch(0.66 0.17 210)", theme: "water" },
  { id: "glitch-overlord", name: "Glitch Overlord", chance: 3_470_000_000, color: "oklch(0.84 0.25 150)", theme: "glitch" },
  { id: "nature-deity", name: "Nature Deity", chance: 4_270_000_000, color: "oklch(0.78 0.21 130)", theme: "nature" },
  { id: "prism-overlord", name: "Prism Overlord", chance: 5_250_000_000, color: "oklch(0.92 0.14 300)", theme: "prism" },
  { id: "star-deity", name: "Star Deity", chance: 6_460_000_000, color: "oklch(0.8 0.2 265)", theme: "galaxy" },
  { id: "soul-overlord", name: "Soul Overlord", chance: 7_950_000_000, color: "oklch(0.6 0.22 310)", theme: "void" },
  { id: "blood-deity", name: "Blood Deity", chance: 9_780_000_000, color: "oklch(0.56 0.25 15)", theme: "drip" },
  { id: "thunder-overlord", name: "Thunder Overlord", chance: 12_000_000_000, color: "oklch(0.88 0.19 95)", theme: "lightning" },
  { id: "eclipse-godking", name: "Eclipse Godking", chance: 14_800_000_000, color: "oklch(0.86 0.16 60)", theme: "eclipse" },
  { id: "frost-godking", name: "Frost Godking", chance: 18_200_000_000, color: "oklch(0.94 0.09 205)", theme: "frost" },
  { id: "pyre-apex", name: "Pyre Apex", chance: 22_400_000_000, color: "oklch(0.76 0.25 30)", theme: "fire" },
  { id: "void-apex", name: "Void Apex", chance: 27_600_000_000, color: "oklch(0.46 0.22 290)", theme: "void" },

  { id: "tempest-regent", name: "Tempest Regent", chance: 340_000_000_000, color: "oklch(0.88 0.2 220)", theme: "lightning", finale: "omega" },
  { id: "abyss-overlord", name: "Abyss Overlord", chance: 680_000_000_000, color: "oklch(0.44 0.16 240)", theme: "water", finale: "hollow" },
  { id: "solstice-prime", name: "Solstice Prime", chance: 1_400_000_000_000, color: "oklch(0.9 0.17 75)", theme: "eclipse", finale: "requiem" },
  { id: "plague-deity", name: "Plague Deity", chance: 2_800_000_000_000, color: "oklch(0.6 0.24 130)", theme: "drip", finale: "curse" },
  { id: "celestia", name: "Celestia", chance: 5_600_000_000_000, color: "oklch(0.92 0.15 265)", theme: "prism", finale: "omega" },
  { id: "genesis-prime", name: "Genesis Prime", chance: 1_120_000_000_000_000, color: "oklch(0.9 0.18 140)", theme: "nature", finale: "hollow" },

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
