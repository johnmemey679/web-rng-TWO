export interface Gear {
  id: string;
  name: string;
  /** Added to the luck multiplier, e.g. 0.25 = +25% luck. */
  luck: number;
  /** Added to the roll speed multiplier. */
  speed: number;
  coins: number;
  /** auraId -> amount consumed when crafting */
  recipe: Record<string, number>;
}

export const GEARS: readonly Gear[] = [
  { id: "luck-glove", name: "Luck Glove", luck: 0.25, speed: 0, coins: 20, recipe: { common: 4, uncommon: 2, good: 1 } },
  { id: "swift-band", name: "Swift Band", luck: 0, speed: 0.15, coins: 30, recipe: { uncommon: 3, natural: 2, rare: 1 } },
  { id: "lunar-device", name: "Lunar Device", luck: 0.6, speed: 0, coins: 80, recipe: { divinus: 2, crystallized: 1, rare: 2 } },
  { id: "solar-device", name: "Solar Device", luck: 0.4, speed: 0.2, coins: 120, recipe: { topaz: 1, rage: 2, divinus: 1 } },
  { id: "tempest-gear", name: "Tempest Gear", luck: 0, speed: 0.4, coins: 200, recipe: { wind: 1, aquamarine: 1, natural: 5 } },
  { id: "gemstone-gauntlet", name: "Gemstone Gauntlet", luck: 1.25, speed: 0, coins: 350, recipe: { ruby: 1, emerald: 1, sapphire: 1 } },
  { id: "exo-gauntlet", name: "Exo Gauntlet", luck: 2, speed: 0.3, coins: 800, recipe: { gilded: 1, jackpot: 1, forbidden: 2 } },
  { id: "gravitational-device", name: "Gravitational Device", luck: 4, speed: 0.2, coins: 2000, recipe: { magnetic: 1, undead: 1, precious: 1 } },
  { id: "starshaper", name: "Starshaper", luck: 10, speed: 0.6, coins: 6000, recipe: { starscourge: 1, lostsoul: 1, bleeding: 1 } },
  // Late game: each one eats at least one of the rarest auras in the game.
  { id: "chrono-gauntlet", name: "Chrono Gauntlet", luck: 25, speed: 0.8, coins: 25_000, recipe: { genesis: 1, singularity: 1, eclipse: 1 } },
  { id: "paradox-engine", name: "Paradox Engine", luck: 60, speed: 1, coins: 75_000, recipe: { paradox: 1, genesis: 1, galaxy: 2 } },
  { id: "requiem-core", name: "Requiem Core", luck: 150, speed: 1.5, coins: 250_000, recipe: { requiem: 1, paradox: 1, singularity: 2 } },
  { id: "omega-crown", name: "Omega Crown", luck: 400, speed: 2, coins: 1_000_000, recipe: { omega: 1, requiem: 1, genesis: 2 } },
  { id: "infinity-gauntlet", name: "Infinity Gauntlet", luck: 1000, speed: 3, coins: 5_000_000, recipe: { infinity: 1, eternity: 1, omega: 1 } },
  { id: "verdant-charm", name: "Verdant Charm", luck: 0.8, speed: 0.1, coins: 900, recipe: { blossom: 2, flora: 1, emerald: 2 } },
  { id: "storm-bracers", name: "Storm Bracers", luck: 0.5, speed: 0.55, coins: 2400, recipe: { voltage: 1, thunder: 2, magnetic: 2 } },
  { id: "abyss-engine", name: "Abyss Engine", luck: 2.8, speed: 0.25, coins: 8500, recipe: { drowned: 1, abyssal: 1, tidal: 2 } },
  { id: "phoenix-core", name: "Phoenix Core", luck: 3.5, speed: 0.45, coins: 18000, recipe: { wildfire: 1, solar: 2, cinder: 1 } },
  { id: "mirage-module", name: "Mirage Module", luck: 5.5, speed: 0.6, coins: 42000, recipe: { mirage: 1, phantom: 1, arcane: 2 } },
  { id: "nebula-drive", name: "Nebula Drive", luck: 8, speed: 0.75, coins: 90000, recipe: { nebula: 1, quasar: 1, stardust: 2 } },
  { id: "chronos-relic", name: "Chronos Relic", luck: 12, speed: 0.9, coins: 180000, recipe: { chronos: 1, timekeeper: 1, paradox: 1 } },
  { id: "eclipse-reactor", name: "Eclipse Reactor", luck: 18, speed: 1.1, coins: 400000, recipe: { eclipse: 1, blackout: 1, eventhorizon: 1 } },
  { id: "seraphic-wings", name: "Seraphic Wings", luck: 26, speed: 1.25, coins: 900000, recipe: { seraphim: 1, heavenfall: 1, celestial: 2 } },
  { id: "worldcore", name: "Worldcore", luck: 38, speed: 1.4, coins: 2000000, recipe: { worldsoul: 1, genesis: 1, extinction: 1 } },
  { id: "primordial-frame", name: "Primordial Frame", luck: 55, speed: 1.65, coins: 5000000, recipe: { primordial: 1, ragnarok: 1, "null-sovereign": 1 } },
  { id: "omni-device", name: "Omni Device", luck: 80, speed: 1.9, coins: 12000000, recipe: { omni: 1, "apex-of-all": 1, "fusion-boundless": 1 } },
];

export const GEAR_BY_ID: Record<string, Gear> = Object.fromEntries(GEARS.map((g) => [g.id, g]));
