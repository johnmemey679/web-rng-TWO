import { AURA_BY_ID, getAura, type Aura } from "./auras";
import { discardAura, usedSlots, type GameState } from "./engine";
import { skillEffects } from "./skills";

export interface FusionOutcome { aura: Aura; percent: number }
export interface FusionPool { name: string; outcomes: FusionOutcome[] }

/**
 * All four percentages are exact; gear, potion and server luck do not alter fusion.
 * bias is the Fusion Savant skill: it moves weight from the commonest outcome to the rarest.
 */
export function fusionPool(ids: readonly string[], bias = 0): FusionPool {
  const special = ids.includes("infinity") && ids.includes("curse");
  const advanced = ids.length >= 2 && ids.every((id) => getAura(id).chance >= 1_000_000);
  const outcomes = special
    ? ["fusion-chimera", "fusion-cataclysm", "fusion-duality", "fusion-boundless"]
    : advanced
      ? ["fusion-resonance", "fusion-chimera", "fusion-cataclysm", "fusion-duality"]
      : ["fusion-alloy", "fusion-resonance", "fusion-chimera", "fusion-cataclysm"];
  const base = ids.length === 4 ? [40, 35, 15, 10] : ids.length === 3 ? [45, 35, 12, 8] : [50, 35, 10, 5];
  const percentages = [...base];
  if (bias > 0) {
    const first = percentages[0] ?? 0;
    const lastIndex = percentages.length - 1;
    const shift = Math.min(first - 1, 8 * bias);
    percentages[0] = first - shift;
    percentages[lastIndex] = (percentages[lastIndex] ?? 0) + shift;
  }
  return {
    name: special ? "Forbidden union" : advanced ? "Ascendant fusion" : "Elemental fusion",
    outcomes: outcomes.map((id, i) => ({ aura: getAura(id), percent: percentages[i] ?? 0 })),
  };
}

function consume(s: GameState, ids: readonly string[]): GameState {
  return ids.reduce((next, id) => discardAura(next, id, 1), s);
}

export function fusionError(s: GameState, ids: readonly string[]): string | null {
  if (ids.length < 2 || ids.length > 4) return "Select 2–4 auras.";
  const counts: Record<string, number> = {};
  for (const id of ids) {
    if (!AURA_BY_ID[id]) return "Unknown aura.";
    counts[id] = (counts[id] ?? 0) + 1;
    if ((s.storage[id] ?? 0) < counts[id]) return "A selected aura is no longer in storage.";
  }
  const remaining = consume(s, ids);
  if (usedSlots(remaining) >= remaining.maxSlots && fusionPool(ids).outcomes.some(({ aura }) => !(remaining.storage[aura.id] ?? 0))) {
    return "Storage full. Free one slot before fusing.";
  }
  return null;
}

export type FusionResult = { ok: true; state: GameState; aura: Aura } | { ok: false; state: GameState; error: string };

/** Validate first, then consume and store atomically. Never auto-delete the reward. */
export function fuseAuras(s: GameState, ids: readonly string[], rng: () => number = Math.random): FusionResult {
  const error = fusionError(s, ids);
  if (error) return { ok: false, state: s, error };
  const pool = fusionPool(ids, skillEffects(s).fusion);
  const sample = rng();
  if (!Number.isFinite(sample) || sample < 0 || sample >= 1) return { ok: false, state: s, error: "Fusion failed. Your auras were not consumed." };
  let cumulative = 0;
  const outcome = pool.outcomes.find((entry) => { cumulative += entry.percent; return sample * 100 < cumulative; });
  if (!outcome) return { ok: false, state: s, error: "Fusion failed. Your auras were not consumed." };
  const next = consume(s, ids);
  return {
    ok: true,
    aura: outcome.aura,
    state: {
      ...next,
      storage: { ...next.storage, [outcome.aura.id]: (next.storage[outcome.aura.id] ?? 0) + 1 },
      discovered: next.discovered.includes(outcome.aura.id) ? next.discovered : [...next.discovered, outcome.aura.id],
      fusions: next.fusions + 1,
    },
  };
}