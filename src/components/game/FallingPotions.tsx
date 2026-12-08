import { FlaskConical, Zap, Clover, Sparkles, Skull } from "lucide-react";
import type { CSSProperties } from "react";
import type { Drop } from "@/game/useGame";
import { POTIONS, POTION_TONE } from "@/game/engine";

const POTION_GLYPH = { luck: Clover, speed: Zap, heavenly: Sparkles, oblivion: Skull } as const;

export function FallingPotions({ drops, onGrab }: { drops: Drop[]; onGrab: (id: number) => void }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {drops.map((d) => {
        const def = POTIONS[d.kind];
        const Icon = POTION_GLYPH[def.icon];
        const tone = POTION_TONE[d.kind];
        return (
          <button
            key={d.id}
            type="button"
            aria-label={`Catch ${def.name}`}
            onClick={() => onGrab(d.id)}
            className="animate-fall pointer-events-auto absolute top-0 cursor-pointer"
            style={{ left: `${d.left}%`, "--dur": `${d.durationMs}ms` } as CSSProperties}
          >
            <span className={`animate-wobble relative flex flex-col items-center ${tone}`}>
              <FlaskConical className={`h-12 w-12 drop-shadow-[0_0_10px_currentColor] ${def.durationMs === 0 ? "potion-mega" : ""}`} fill="currentColor" strokeWidth={1.5} />
              <Icon className="absolute top-5 h-4 w-4 text-panel-foreground" />
              <span className="text-outline mt-1 whitespace-nowrap text-xs font-bold text-panel-foreground">
                {def.name}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
