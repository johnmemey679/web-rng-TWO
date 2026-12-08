import { useEffect, useState } from "react";
import { AURAS, COMMON, TIER_LABEL, type Aura } from "@/game/auras";
import { canRollInBiome, type BiomeId } from "@/game/biomes";
import type { RollView } from "@/game/useGame";
import { auraVar, fmt } from "./util";

function randomSpinAura(biome: BiomeId): Aura {
  // Bias toward common names so a rare flash during the spin feels special
  const pool = AURAS.filter((a) => canRollInBiome(a, biome));
  const i = Math.floor(Math.pow(Math.random(), 2.2) * pool.length);
  return pool[i] ?? COMMON;
}

export function RollDisplay({ roll, hasRolled, biome }: { roll: RollView; hasRolled: boolean; biome: BiomeId }) {
  const [spin, setSpin] = useState<Aura>(() => AURAS[0] as Aura);

  useEffect(() => {
    if (roll.phase !== "spinning") return;
    const t = setInterval(() => setSpin(randomSpinAura(biome)), 75);
    return () => clearInterval(t);
  }, [roll.phase, biome]);

  const aura = roll.aura;

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div className="flex max-w-[calc(100vw-4rem)] flex-col items-center text-center">
        {roll.phase === "idle" && !hasRolled && (
          <p className="text-outline text-lg font-semibold tracking-widest text-panel-foreground">
            PRESS ROLL
          </p>
        )}

        {roll.phase === "spinning" && (
          <div style={auraVar(spin.color)} className="flex flex-col items-center">
            <span className="text-outline text-sm font-semibold text-panel-foreground">
              1 in {fmt(spin.chance)}
            </span>
            <span className="aura-text max-w-full text-3xl font-bold sm:text-5xl">{spin.name}</span>
          </div>
        )}

        {(roll.phase === "reveal" || (roll.phase === "idle" && hasRolled)) && aura && (
          <div
            key={roll.id}
            style={auraVar(aura.color)}
            className={`flex flex-col items-center gap-2 transition-opacity duration-500 ${
              roll.phase === "idle" ? "opacity-60" : "animate-reveal"
            }`}
          >
            {roll.tier !== "basic" && (
              <div className="aura-orb mb-2 h-16 w-16 rounded-full sm:h-20 sm:w-20" />
            )}
            <span className="text-outline text-sm font-semibold text-panel-foreground">
              1 in {fmt(aura.chance)}
              {roll.tier !== "basic" && <> · {TIER_LABEL[roll.tier]}</>}
            </span>
            <span className="aura-text max-w-full text-3xl font-bold sm:text-6xl">{aura.name}</span>
            <div className="flex gap-2">
              {roll.bonus && (
                <span className="panel px-2 py-0.5 text-xs font-semibold text-stat-coin">BONUS ROLL x2 LUCK</span>
              )}
              {roll.trait && (
                <span style={auraVar(roll.trait.color)} className="panel px-2 py-0.5 text-xs font-bold">
                  <span className="aura-text">{roll.trait.name.toUpperCase()}</span> · x{roll.trait.coinMult} COINS
                </span>
              )}
              {!roll.stored && (
                <span className="panel px-2 py-0.5 text-xs font-semibold text-chat-warn">
                  {roll.deleted ? "AUTO DELETED" : "STORAGE FULL"}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
