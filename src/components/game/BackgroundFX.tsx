import { useMemo, type CSSProperties } from "react";
import type { Tier } from "@/game/auras";
import { auraVar } from "./util";

interface Props {
  tier: Tier;
  color: string;
  active: boolean;
  seed: number;
}

function rand(n: number, make: (i: number) => CSSProperties) {
  return Array.from({ length: n }, (_, i) => make(i));
}

export function BackgroundFX({ tier, color, active, seed }: Props) {
  const bubbles = useMemo(
    () =>
      rand(tier === "rare" ? 30 : 14, () => {
        const size = 8 + Math.random() * 34;
        return {
          left: `${Math.random() * 100}%`,
          bottom: `-${size}px`,
          width: size,
          height: size,
          "--dur": `${3 + Math.random() * 3.5}s`,
          "--delay": `${Math.random() * 2}s`,
          "--drift": `${(Math.random() - 0.5) * 80}px`,
        } as CSSProperties;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed, tier],
  );
  const sparkles = useMemo(
    () =>
      rand(36, () => {
        const size = 8 + Math.random() * 20;
        return {
          left: `${Math.random() * 100}%`,
          top: `${Math.random() * 100}%`,
          width: size,
          height: size,
          "--dur": `${1 + Math.random() * 1.4}s`,
          "--delay": `${Math.random() * 1.5}s`,
        } as CSSProperties;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed],
  );
  const stars = useMemo(
    () =>
      rand(90, () => {
        const size = 1 + Math.random() * 3;
        return {
          left: `${Math.random() * 100}%`,
          top: `${Math.random() * 100}%`,
          width: size,
          height: size,
          "--dur": `${1.5 + Math.random() * 2.5}s`,
          "--delay": `${Math.random() * 2}s`,
        } as CSSProperties;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed],
  );

  if (tier === "basic") return null;
  const show = active ? "opacity-100" : "opacity-0";

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700 ${show}`}
      style={auraVar(color)}
    >
      {(tier === "legendary" || tier === "mythic") && (
        <div className={`absolute inset-0 ${tier === "mythic" ? "fx-cosmos" : "fx-dusk"}`} />
      )}
      {(tier === "legendary" || tier === "mythic") && (
        <div className="fx-rays absolute left-1/2 top-1/2 -ml-[75vmax] -mt-[75vmax] h-[150vmax] w-[150vmax]" />
      )}
      {tier === "mythic" &&
        stars.map((s, i) => <span key={i} className="fx-star absolute" style={s} />)}
      {(tier === "rare" || tier === "epic") && <div className="fx-water absolute inset-0" />}
      {(tier === "epic" || tier === "legendary") && <div className="fx-glow absolute inset-0" />}
      {(tier === "rare" || tier === "epic") &&
        bubbles.map((b, i) => <span key={i} className="fx-bubble absolute" style={b} />)}
      {tier !== "rare" &&
        sparkles
          .slice(0, tier === "epic" ? 22 : 36)
          .map((s, i) => <span key={i} className="fx-sparkle absolute" style={s} />)}
      {tier === "mythic" &&
        [44, 60, 78].map((size, i) => (
          <span
            key={size}
            className="fx-ring absolute left-1/2 top-1/2"
            style={{ width: `${size}vmin`, height: `${size}vmin`, "--dur": `${5 + i * 2.5}s` } as CSSProperties}
          />
        ))}
    </div>
  );
}
