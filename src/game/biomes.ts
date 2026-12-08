import type { Aura, Theme } from "./auras";

export type BiomeId = "void" | "sea" | "rift" | "stellar";
export interface Biome {
  id: BiomeId;
  name: string;
  themes: readonly Theme[];
  accent: string;
}
export const BIOMES: readonly Biome[] = [
  { id: "void", name: "White Void", themes: [], accent: "var(--panel-muted)" },
  { id: "sea", name: "Abyssal Sea", themes: ["water", "frost"], accent: "var(--biome-sea)" },
  { id: "rift", name: "Ember Rift", themes: ["fire", "drip"], accent: "var(--biome-rift)" },
  { id: "stellar", name: "Stellar Expanse", themes: ["galaxy", "void"], accent: "var(--biome-stellar)" },
];
export function getBiome(id: string): Biome {
  return BIOMES.find((b) => b.id === id) ?? { id: "void", name: "White Void", themes: [], accent: "var(--panel-muted)" };
}
export function canRollInBiome(aura: Aura, biome: BiomeId): boolean {
  return !aura.fusionOnly && (!aura.biomeOnly || aura.biomeOnly === biome);
}
export function biomeLuck(aura: Aura, biome: BiomeId): number {
  return aura.theme && getBiome(biome).themes.includes(aura.theme) ? 2 : 1;
}