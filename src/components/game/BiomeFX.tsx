import type { CSSProperties } from "react";
import type { BiomeId } from "@/game/biomes";

const SCENES = { void: "bm-void", sea: "bm-sea", rift: "bm-rift", stellar: "bm-stellar" };

export function BiomeFX({ biome, preview = false }: { biome: BiomeId; preview?: boolean }) {
  return (
    <div aria-hidden="true" className={`${SCENES[biome]} bm-scene pointer-events-none ${preview ? "relative h-24 w-full" : "absolute inset-0"}`}>
      {biome !== "void" && <>
        <svg className="bm-landscape absolute inset-0 h-full w-full" viewBox="0 0 1000 600" preserveAspectRatio="none">
          {biome === "sea" && <>
            <path d="M0 460 Q150 380 300 460 T600 460 T1000 460 V600 H0Z" />
            <path d="M0 510 Q200 450 400 510 T800 510 T1200 510 V600 H0Z" />
            <path d="M0 600 V470 L70 490 90 370 120 470 180 480 210 550 280 600 M1000 600 V400 L950 490 910 350 890 510 820 540 790 600" />
          </>}
          {biome === "rift" && <>
            <path d="M0 600 V340 L70 440 130 240 180 480 250 330 320 550 400 600 M1000 600 V380 L950 460 900 270 830 420 790 350 710 550 600 600" />
            <path className="bm-fissure" d="M510 600 L480 530 540 480 515 420 560 340 M470 540 L380 480 320 500 M530 475 L630 460 720 490" />
          </>}
          {biome === "stellar" && <>
            <ellipse className="bm-orbit" cx="500" cy="310" rx="410" ry="125" transform="rotate(-18 500 310)" />
            <ellipse className="bm-orbit" cx="500" cy="310" rx="350" ry="100" transform="rotate(24 500 310)" />
            <path d="M0 600 L80 520 160 550 230 490 320 550 420 600 M1000 600 L930 520 850 560 790 500 700 570 600 600" />
          </>}
        </svg>
        {Array.from({ length: preview ? 12 : 38 }, (_, i) => (
          <span key={i} className="bm-particle absolute" style={{ left: `${(i * 37 + 11) % 100}%`, top: `${(i * 23 + 9) % 100}%`, "--delay": `${-(i % 9)}s`, "--dur": `${5 + i % 6}s` } as CSSProperties} />
        ))}
      </>}
    </div>
  );
}