import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { BEYOND_FROM, BLACKOUT_FROM, BLACKOUT_INTRO_MS, type Finale, type Theme, type Tier } from "@/game/auras";
import { auraVar } from "./util";
import { playCurseAudio, playInfinityAudio } from "@/game/cutsceneAudio";

interface Props {
  auraId?: string;
  tier: Tier;
  chance: number;
  color: string;
  theme: Theme | undefined;
  finale: Finale | undefined;
  durationMs: number;
  soundVolume: number;
}

/** Odds from which the screen cracks at the end of the cutscene. */
const CRACK_FROM = 1_000_000;

const LEVEL: Record<Tier, number> = { basic: 0, rare: 1, epic: 2, legendary: 3, mythic: 4 };
const TINT = ["0%", "0%", "16%", "34%", "26%", "30%", "34%"];
const STAR_SIZE = ["0", "30vmin", "44vmin", "54vmin", "60vmin", "66vmin", "74vmin"];

const r = (min: number, max: number) => min + Math.random() * (max - min);
const many = (n: number, make: () => object) => Array.from({ length: n }, make) as CSSProperties[];
const loop = (min: number, max: number) => ({ "--pd": `${r(min, max)}s`, "--delay": `${r(-max, 0)}s` });
const square = (min: number, max: number) => {
  const size = r(min, max);
  return { width: size, height: size };
};
const anywhere = () => ({ left: `${r(0, 100)}%`, top: `${r(0, 100)}%` });

function diamond(cx: number, cy: number, s: number) {
  return `M${cx} ${cy - s}L${cx + s} ${cy}L${cx} ${cy + s}L${cx - s} ${cy}Z`;
}
const EMBLEM = [
  [0, -42],
  [42, 0],
  [0, 42],
  [-42, 0],
] as const;
const OUTER = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  return [Math.cos(a) * 88, Math.sin(a) * 88] as const;
});
const TWELVE = Array.from({ length: 12 }, (_, i) => i * 30);
const RUNES = ["M-4 -93L0 -85L4 -93M0 -85V-80", "M-3 -93H3L-3 -81H3", "M0 -94V-80M-4 -90L4 -84M-4 -84L4 -90"];
const VINE_FLIPS = ["scale(1,1)", "scale(-1,1)", "scale(1,-1)", "scale(-1,-1)"];

function makeCracks() {
  return Array.from({ length: 15 }, (_, i) => {
    let a = (i / 15) * Math.PI * 2 + r(-0.12, 0.12);
    let d = 0;
    const pts = ["0,0"];
    const steps = 3 + Math.floor(Math.random() * 3);
    for (let k = 0; k < steps; k++) {
      d += r(12, 24);
      a += r(-0.13, 0.13);
      pts.push(`${(Math.cos(a) * d).toFixed(1)},${(Math.sin(a) * d).toFixed(1)}`);
    }
    return { thick: pts.slice(0, 3).join(" "), thin: pts.join(" ") };
  });
}

function makeBolt() {
  let x = r(-85, 85);
  let y = -62;
  const end = r(5, 58);
  const pts = [`${x.toFixed(1)},${y}`];
  while (y < end) {
    y += r(7, 15);
    x += r(-12, 12);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return { points: pts.join(" "), style: loop(0.5, 1.4) as CSSProperties };
}

/** Theme particles. `k` grows with rarity, so rarer auras get denser scenes. */
function themeBits(theme: Theme | undefined, k: number): { bits: CSSProperties[]; extra: CSSProperties[] } {
  const none: CSSProperties[] = [];
  switch (theme) {
    case "fire":
      return {
        bits: many(9 * k, () => ({ left: `${r(-6, 96)}%`, width: `${r(6, 15)}vw`, height: `${r(16, 30 + k * 9)}vh`, ...loop(0.35, 0.9) })),
        extra: many(12 * k, () => ({ left: `${r(0, 100)}%`, bottom: `${r(-5, 25)}%`, ...square(2, 7), ...loop(1.2, 2.8) })),
      };
    case "water":
      return { bits: many(12 * k, () => ({ left: `${r(0, 100)}%`, bottom: `${r(-12, 10)}%`, ...square(10, 48), ...loop(1.8, 3.8) })), extra: none };
    case "frost":
      return {
        bits: many(8 * k, () => ({ left: `${r(-4, 98)}%`, width: `${r(3, 9)}vw`, height: `${r(12, 22 + k * 8)}vh`, "--delay": `${r(0, 0.5)}s` })),
        extra: many(12 * k, () => ({ left: `${r(0, 100)}%`, top: "-6%", ...square(8, 24), "--dx": `${r(-80, 80)}px`, ...loop(2, 4.5) })),
      };
    case "nature":
      return {
        bits: many(12 * k, () => {
          const size = r(14, 34);
          return { left: `${r(-5, 100)}%`, top: `${r(-10, 80)}%`, width: size, height: size * 0.55, "--rot": `${r(0, 360)}deg`, "--dx": `${r(-140, 140)}px`, "--dy": `${r(80, 260)}px`, ...loop(1.8, 3.6) };
        }),
        extra: none,
      };
    case "drip":
      return {
        bits: many(9 * k, () => ({ left: `${r(0, 100)}%`, width: r(6, 24), height: `${r(14, 30 + k * 12)}vh`, "--pd": `${r(1, 2.4)}s`, "--delay": `${r(0, 1)}s` })),
        extra: none,
      };
    case "void":
      return { bits: many(18 * k, () => ({ ...square(3, 9), "--x": `${r(-60, 60)}vw`, "--y": `${r(-55, 55)}vh`, ...loop(0.9, 2.2) })), extra: none };
    case "glitch":
      return { bits: many(7 * k, () => ({ top: `${r(0, 96)}%`, height: `${r(1.5, 9)}vh`, "--hue": `${r(0, 360)}deg`, ...loop(0.25, 0.9) })), extra: none };
    case "galaxy":
    case "eclipse":
    case "prism":
      return { bits: many(26 * k, () => ({ ...anywhere(), ...square(1.5, 5), ...loop(0.8, 2.4) })), extra: none };
    default:
      return { bits: none, extra: none };
  }
}

function Center({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center" {...(style ? { style } : {})}>
      {children}
    </div>
  );
}

const spans = (items: CSSProperties[], className: string) => items.map((s, i) => <span key={i} className={className} style={s} />);

/** The rarest auras first turn the whole screen black slowly, then the scene plays on top. */
export function Cutscene(props: Props) {
  const blackout = props.chance >= BLACKOUT_FROM;
  const [started, setStarted] = useState(!blackout);
  useEffect(() => {
    if (!blackout) return;
    const t = setTimeout(() => setStarted(true), BLACKOUT_INTRO_MS);
    return () => clearTimeout(t);
  }, [blackout]);

  if (!blackout) return <Scene {...props} />;
  return (
    <>
      <div
        aria-hidden
        className={`${props.finale === "hollow" ? "cs-blackout-steps" : "cs-blackout"} pointer-events-none absolute inset-0 z-20`}
        style={{ "--intro": `${BLACKOUT_INTRO_MS}ms` } as CSSProperties}
      />
      {started && <Scene {...props} durationMs={props.durationMs - BLACKOUT_INTRO_MS} />}
    </>
  );
}

function Scene({ auraId, tier, chance, color, theme: auraTheme, finale, durationMs, soundVolume }: Props) {
  useEffect(() => {
    if (finale === "hollow") return playInfinityAudio(durationMs, soundVolume);
    if (finale === "curse") return playCurseAudio(durationMs, soundVolume);
    return undefined;
  }, [finale, durationMs, soundVolume]);
  const level = chance >= BLACKOUT_FROM ? 6 : chance >= BEYOND_FROM ? 5 : LEVEL[tier];
  const crack = chance >= CRACK_FROM;
  // Themed layers start at Epic and get denser with every level.
  const k = level >= 2 ? level - 1 : 0;
  const theme = k > 0 ? auraTheme : undefined;
  const customCenter = theme === "void" || theme === "glitch" || theme === "fire" || theme === "lightning" || theme === "frost";

  const fx = useMemo(
    () => ({
      motes: many(level === 2 ? 34 : 0, () => ({ left: `${r(0, 100)}%`, bottom: `${r(-5, 30)}%`, ...square(3, 10), ...loop(1.6, 3.4) })),
      petals: many(level >= 3 ? (level >= 6 ? 70 : level >= 4 ? 46 : 30) : 0, () => {
        const size = r(10, 26);
        return {
          left: `${r(-5, 100)}%`,
          top: `${r(-10, 90)}%`,
          width: size,
          height: size * 0.42,
          "--rot": `${r(0, 360)}deg`,
          "--dx": `${r(-90, 140)}px`,
          "--dy": `${r(60, 220)}px`,
          ...loop(1.8, 3.6),
        };
      }),
      streaks: many(level >= 3 ? [7, 16, 26, 40][level - 3] ?? 0 : 0, () => ({
        left: `${r(0, 100)}%`,
        height: `${r(18, 70)}vh`,
        width: level >= 4 ? r(1.5, 5) : r(1, 2.5),
        ...loop(0.9, 2.2),
      })),
      ...themeBits(theme, k),
      souls: many(finale === "requiem" ? 70 : 0, () => ({ ...square(3, 8), "--x": `${r(-60, 60)}vw`, "--y": `${r(-55, 55)}vh`, ...loop(0.9, 2.4) })),
      charge: many(finale === "hollow" ? 80 : 0, () => ({ ...square(2, 6), "--x": `${r(-34, 34)}vmin`, "--y": `${r(-34, 34)}vmin`, ...loop(0.4, 1.2) })),
      blast: many(finale === "hollow" ? 64 : 0, () => ({ "--angle": `${r(0, 360)}deg`, "--travel": `${r(55, 115)}vmax`, "--delay": `${r(0, 0.45)}s`, width: r(2, 5), height: `${r(2, 7)}vmin` })),
      crystals: many(finale === "omega" ? 18 : 0, () => ({ "--rad": `${r(22, 47)}vmin`, "--w": `${r(12, 30)}px`, ...loop(4, 9) })),
      curseSlashes: many(finale === "curse" ? 52 : 0, () => ({
        "--angle": `${r(0, 360)}deg`,
        "--x": `${r(-46, 46)}vw`,
        "--y": `${r(-42, 42)}vh`,
        "--len": `${r(24, 95)}vmax`,
        "--delay": `${r(0, 2.2)}s`,
        "--pd": `${r(0.1, 0.22)}s`,
        "--count": Math.floor(r(18, 32)),
      })),
      curseEmbers: many(finale === "curse" ? 64 : 0, () => ({ left: `${r(0, 100)}%`, bottom: `${r(-8, 70)}%`, ...square(2, 6), ...loop(0.4, 1.4) })),
      bolts: theme === "lightning" ? Array.from({ length: 2 + k * 2 }, makeBolt) : [],
      cracks: crack ? makeCracks() : [],
      shards: crack ? Array.from({ length: 10 }, () => ({ x: r(-34, 34), y: r(-30, 30), s: r(6, 11), a: r(0, 90) })) : [],
    }),
    [level, crack, theme, k, finale],
  );

  if (level === 0) return null;

  // Curse: blocky hands form the domain sign, the shrine arrives, then a storm of slashes.
  if (finale === "curse") {
    const hand = (
      <>
        <path className="cs-curse-arm" d="M0 218L116 166L146 232L0 282Z" />
        <path className="cs-curse-skin" d="M106 168L126 102L190 119L183 205L146 232Z" />
        <path className="cs-curse-skin" d="M126 105L133 48L154 51L157 113Z" />
        <path className="cs-curse-skin" d="M151 113L163 37L184 41L180 122Z" />
        <path className="cs-curse-skin" d="M177 122L198 59L217 68L201 140Z" />
        <path className="cs-curse-skin" d="M185 153L229 112L242 128L197 176Z" />
        <path className="cs-curse-hand-line" d="M132 159L176 172M143 132L183 145M151 190L174 194" />
      </>
    );
    return (
      <div aria-hidden className="cs-curse-scene pointer-events-none absolute inset-0 z-20 overflow-hidden" style={auraVar(color, { "--dur": `${durationMs}ms` } as CSSProperties)}>
        <div className="cs-curse-domain absolute inset-0" />
        <Center>
          <span className="cs-curse-domain-ring absolute h-[135vmin] w-[135vmin] shrink-0" />
        </Center>
        <div className="cs-curse-title">
          <span>DOMAIN EXPANSION</span>
          <strong>MALEVOLENT SHRINE</strong>
        </div>
        <Center>
          <svg viewBox="-200 -160 400 320" className="cs-curse-shrine h-[78vmin] w-[105vmin] shrink-0">
            <path className="cs-curse-shrine-body" d="M-180-28L-132-43L-102-98L-63-79L0-129L63-79L102-98L132-43L180-28L145-8L108-24H-108L-145-8Z" />
            <path className="cs-curse-shrine-line" d="M-180-28L-132-43L-102-98L-63-79L0-129L63-79L102-98L132-43L180-28M-145-8L-108-24H108L145-8M-113-44H113M-78-80H78" />
            <path className="cs-curse-shrine-body" d="M-111-22H111V104H-111ZM-142 104H142V124H-142ZM-164 126H164V144H-164Z" />
            <path className="cs-curse-shrine-void" d="M-72-13H72V91H-72Z" />
            <path className="cs-curse-shrine-body" d="M-133-34H-99V111H-133ZM99-34H133V111H99ZM-76-139L-45-110L-63-67L-101-83ZM76-139L45-110L63-67L101-83Z" />
            <path className="cs-curse-shrine-bone" d="M-57 2L-18 13L-49 32ZM57 2L18 13L49 32ZM-55 49L-38 43L-31 64L-17 43L-5 65L8 43L20 64L34 43L54 51L45 83H-44Z" />
            <path className="cs-curse-shrine-void" d="M-43 57L-31 70L-17 55L-5 73L8 55L20 70L34 56L40 75H-37Z" />
            <path className="cs-curse-shrine-line" d="M-111 91H111M-142 104H142M-164 126H164M-91-23V102M91-23V102M-72 91H72" />
            <path className="cs-curse-shrine-line" d="M-185 144H185M-154 153H154M-122 162H122" />
          </svg>
        </Center>
        <Center>
          <svg viewBox="0 0 400 300" className="cs-curse-hands h-[62vmin] w-[92vmin] shrink-0">
            <g className="cs-curse-hand-left">{hand}</g>
            <g transform="translate(400 0) scale(-1 1)"><g className="cs-curse-hand-right">{hand}</g></g>
          </svg>
        </Center>
        {spans(fx.curseEmbers, "cs-curse-ember absolute")}
        <div className="absolute left-1/2 top-1/2">{spans(fx.curseSlashes, "cs-curse-slash absolute")}</div>
        <div className="cs-curse-static absolute inset-0" />
        <div className="cs-curse-hit absolute inset-0" />
        <div className="cs-curse-final absolute inset-0" />
      </div>
    );
  }

  // Hollow: nothing but black, a red and a blue orb that crash into a purple boom.
  if (finale === "hollow") {
    const half = fx.charge.length / 2;
    return (
      <div aria-hidden className="cs-hp-scene pointer-events-none absolute inset-0 z-20 overflow-hidden" style={{ "--dur": `${durationMs}ms`, "--aura": "var(--hp-purple)" } as CSSProperties}>
        <div className="cs-blackout absolute inset-0" style={{ "--intro": "1ms" } as CSSProperties} />
        {(["red", "blue"] as const).map((side, i) => (
          <div
            key={side}
            className="absolute inset-0"
            style={
              {
                "--aura": side === "red" ? "var(--hp-red)" : "var(--hp-blue)",
                "--from": side === "red" ? "-32vmin" : "32vmin",
                "--arc": side === "red" ? "-9vmin" : "9vmin",
              } as CSSProperties
            }
          >
            <Center>
              <div className="cs-hp-body relative h-[22vmin] w-[22vmin] shrink-0">
                <span className="cs-hp-corona absolute -inset-3/4" />
                <span className="cs-hp-vortex absolute -inset-1/2" />
                {[0, 1, 2].map((n) => <span key={n} className="cs-hp-orbit absolute -inset-1/3" style={{ "--rot": `${n * 60}deg`, "--pd": `${1 + n * 0.25}s` } as CSSProperties} />)}
                <div className="absolute left-1/2 top-1/2">{spans(i ? fx.charge.slice(half) : fx.charge.slice(0, half), side === "red" ? "cs-hp-repel absolute" : "cs-suck absolute")}</div>
                <span className="cs-hp-orb absolute inset-0" />
                <svg viewBox="-50 -50 100 100" className="cs-hp-electric absolute -inset-1/2 h-[200%] w-[200%]" fill="none">
                  <path d="M-40 -9L-27 -16L-22 -5L-9 -26L4 -20L14 -37L24 -17L38 -6L29 8L43 23L19 20L6 36L-9 23L-27 32L-24 10Z" />
                </svg>
              </div>
            </Center>
          </div>
        ))}
        <Center>
          <svg viewBox="-100 -25 200 50" className="cs-hp-bridge h-[22vmin] w-[64vmin] shrink-0" fill="none">
            <path d="M-100 0L-77 -8L-59 6L-39 -12L-20 5L0 -7L22 11L41 -9L61 5L80 -6L100 0" />
            <path d="M-100 0L-72 10L-48 -4L-21 13L0 0L26 -12L55 8L78 5L100 0" />
          </svg>
        </Center>
        <Center>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="cs-hp-ring absolute h-[120vmin] w-[120vmin] shrink-0" style={{ "--delay": `${i * 0.18}s` } as CSSProperties} />
          ))}
          <span className="cs-hp-rays absolute h-[220vmax] w-[220vmax] shrink-0" />
          <span className="cs-hp-purple h-[26vmin] w-[26vmin] shrink-0" />
          <span className="cs-hp-singularity absolute h-[20vmin] w-[20vmin] shrink-0" />
        </Center>
        <div className="absolute left-1/2 top-1/2">{spans(fx.blast, "cs-hp-debris absolute")}</div>
        <svg viewBox="-100 -60 200 120" preserveAspectRatio="xMidYMid slice" className="cs-hp-tear absolute inset-0 h-full w-full" fill="none">
          {fx.cracks.map((c, i) => <polyline key={i} points={c.thin} />)}
        </svg>
        <div className="cs-hp-inversion absolute inset-0" />
        <div className="cs-hp-hit absolute inset-0" />
      </div>
    );
  }

  // Signature cinematics for the new ultra-rare auras. These are separate from
  // the shared theme effects so each top-tier pull has its own identity.
  const signature = auraId && [
    "void-emperor", "heavenfall", "timekeeper", "primordial", "absolute",
    "apex-of-all", "the-unwritten", "infinite-dawn", "zenith-prime", "creation",
  ].includes(auraId) ? auraId : undefined;
  if (signature) {
    const title = ({
      "void-emperor": "VOID EMPEROR",
      heavenfall: "HEAVENFALL",
      timekeeper: "TIMEKEEPER",
      primordial: "PRIMORDIAL AWAKENING",
      absolute: "THE ABSOLUTE",
      "apex-of-all": "APEX OF ALL",
      "the-unwritten": "THE UNWRITTEN",
      "infinite-dawn": "INFINITE DAWN",
      "zenith-prime": "ZENITH PRIME",
      creation: "CREATION",
    } as Record<string, string>)[signature] ?? "ASCENSION";
    return (
      <div aria-hidden className={`cs-signature cs-signature-${signature} pointer-events-none absolute inset-0 z-20 overflow-hidden`} style={auraVar(color, { "--dur": `${durationMs}ms` } as CSSProperties)}>
        <div className="cs-signature-backdrop absolute inset-0" />
        {signature === "void-emperor" && (
          <>
            <div className="cs-void-fold absolute inset-0" />
            <Center><span className="cs-void-sigil" /><span className="cs-void-core" /></Center>
            {Array.from({ length: 18 }, (_, i) => <span key={i} className="cs-void-shard" style={{ "--i": i } as CSSProperties} />)}
          </>
        )}
        {signature === "heavenfall" && (
          <>
            <div className="cs-heaven-rays absolute inset-0" />
            {Array.from({ length: 11 }, (_, i) => <span key={i} className="cs-heaven-pillar" style={{ "--i": i } as CSSProperties} />)}
            <Center><span className="cs-heaven-halo" /><span className="cs-heaven-star">✦</span></Center>
          </>
        )}
        {signature === "timekeeper" && (
          <>
            <Center><span className="cs-time-clock"><span>Ⅰ</span><span>Ⅱ</span><span>Ⅲ</span><span>Ⅳ</span><span>Ⅴ</span><span>Ⅵ</span><span>Ⅶ</span><span>Ⅷ</span><span>Ⅸ</span><span>Ⅹ</span><span>Ⅺ</span><span>Ⅻ</span></span><span className="cs-time-hand" /></Center>
            {Array.from({ length: 24 }, (_, i) => <span key={i} className="cs-time-fragment" style={{ "--i": i } as CSSProperties} />)}
            <div className="cs-time-rewind">REWINDING REALITY</div>
          </>
        )}
        {signature === "primordial" && (
          <>
            <Center><span className="cs-primordial-nebula" /><span className="cs-primordial-eye">✧</span></Center>
            {Array.from({ length: 5 }, (_, i) => <span key={i} className="cs-primordial-orbit" style={{ "--i": i } as CSSProperties} />)}
            {Array.from({ length: 32 }, (_, i) => <span key={i} className="cs-primordial-star" style={{ left: `${(i * 37 + 9) % 100}%`, top: `${(i * 61 + 7) % 100}%`, "--i": i } as CSSProperties} />)}
          </>
        )}
        {signature === "absolute" && (
          <>
            <Center>{Array.from({ length: 7 }, (_, i) => <span key={i} className="cs-absolute-frame" style={{ "--i": i } as CSSProperties} />)}<span className="cs-absolute-core">∞</span></Center>
            <div className="cs-absolute-scan absolute inset-0" />
          </>
        )}
        {signature === "apex-of-all" && (
          <>
            <Center>{Array.from({ length: 9 }, (_, i) => <span key={i} className="cs-apex-ring" style={{ "--i": i } as CSSProperties} />)}<span className="cs-apex-core">✦</span></Center>
            {Array.from({ length: 48 }, (_, i) => <span key={i} className="cs-apex-ray" style={{ "--i": i } as CSSProperties} />)}
          </>
        )}
        {signature === "the-unwritten" && (
          <>
            <div className="cs-unwritten-glitch absolute inset-0" />
            <Center><span className="cs-unwritten-page">?</span><span className="cs-unwritten-ink" /></Center>
            {Array.from({ length: 16 }, (_, i) => <span key={i} className="cs-unwritten-glyph" style={{ left: `${(i * 29 + 4) % 100}%`, top: `${(i * 53 + 8) % 100}%`, "--i": i } as CSSProperties}>{["∅", "◇", "✧", "∞"][i % 4]}</span>)}
          </>
        )}
        {signature === "infinite-dawn" && (
          <>
            <div className="cs-dawn-horizon absolute inset-x-0 bottom-0" />
            <Center><span className="cs-dawn-sun" /><span className="cs-dawn-rays" /></Center>
            {Array.from({ length: 14 }, (_, i) => <span key={i} className="cs-dawn-beam" style={{ "--i": i } as CSSProperties} />)}
          </>
        )}
        {signature === "zenith-prime" && (
          <>
            <Center><span className="cs-zenith-diamond">◇</span><span className="cs-zenith-ring" /></Center>
            {Array.from({ length: 12 }, (_, i) => <span key={i} className="cs-zenith-spire" style={{ "--i": i } as CSSProperties} />)}
          </>
        )}
        {signature === "creation" && (
          <>
            <Center><span className="cs-creation-seed">✧</span><span className="cs-creation-bloom" /></Center>
            {Array.from({ length: 20 }, (_, i) => <span key={i} className="cs-creation-petal" style={{ "--i": i } as CSSProperties} />)}
          </>
        )}
        <div className="cs-signature-title">{title}</div>
        <div className="cs-signature-flash absolute inset-0" />
      </div>
    );
  }

  const star = { width: STAR_SIZE[level], height: STAR_SIZE[level] } as CSSProperties;
  const half = Math.ceil(fx.bits.length / 2);

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 z-20 overflow-hidden ${theme === "prism" ? "cs-hue" : ""}`}
      style={auraVar(color, { "--dur": `${durationMs}ms`, "--tint": TINT[level] } as CSSProperties)}
    >
      <div className="cs-bg absolute inset-0" />
      {!customCenter && level >= 4 && <div className="cs-beams absolute inset-0" />}

      {/* ---- themed backdrop ---- */}
      {(theme === "galaxy" || theme === "eclipse" || theme === "prism") && spans(fx.bits, "cs-twinkle absolute")}
      {theme === "galaxy" && (
        <Center style={{ transform: "rotate(-18deg) scaleY(0.46)" }}>
          <span className="cs-galaxy h-[130vmin] w-[130vmin] shrink-0" />
        </Center>
      )}
      {theme === "eclipse" && (
        <Center>
          <span className="cs-corona h-[150vmin] w-[150vmin] shrink-0" />
        </Center>
      )}
      {theme === "prism" && (
        <Center>
          <span className="cs-prism h-[170vmax] w-[170vmax] shrink-0" />
        </Center>
      )}
      {theme === "void" && (
        <>
          <Center style={{ transform: "rotate(-12deg) scaleY(0.34)" }}>
            <span className="cs-accretion h-[96vmin] w-[96vmin] shrink-0" />
          </Center>
          <div className="absolute left-1/2 top-1/2">{spans(fx.bits, "cs-suck absolute")}</div>
        </>
      )}
      {theme === "fire" && (
        <>
          <div className="cs-fire-glow absolute inset-x-0 bottom-0 h-2/3" />
          {spans(fx.bits, "cs-flame absolute bottom-0")}
          {spans(fx.extra, "cs-mote absolute")}
        </>
      )}
      {theme === "water" && (
        <>
          <Center style={{ transform: "scaleY(0.36)" }}>
            {[0, 1, 2].map((i) => (
              <span key={i} className="cs-ripple absolute h-[120vmin] w-[120vmin]" style={{ "--delay": `${i * 0.55}s` } as CSSProperties} />
            ))}
          </Center>
          {spans(fx.bits, "cs-bubble absolute")}
        </>
      )}
      {theme === "frost" && (
        <>
          <div className="absolute inset-0">{spans(fx.bits.slice(0, half), "cs-ice absolute bottom-0")}</div>
          <div className="absolute inset-0 rotate-180">{spans(fx.bits.slice(half), "cs-ice absolute bottom-0")}</div>
          {spans(fx.extra, "cs-flake absolute")}
        </>
      )}
      {theme === "nature" && (
        <>
          <svg viewBox="-100 -60 200 120" preserveAspectRatio="xMidYMid slice" className="cs-vine absolute inset-0 h-full w-full" fill="none">
            {VINE_FLIPS.map((t) => (
              <g key={t} transform={t}>
                <path d="M-100 60C-78 38-92 8-62 6S-50 34-30 22-22-6-40-10" pathLength={1} className="cs-draw" strokeWidth="1.4" />
                <path d="M-100 18C-84 20-80 40-64 42S-52 30-56 24" pathLength={1} className="cs-draw cs-draw-late" strokeWidth="0.9" />
              </g>
            ))}
          </svg>
          {spans(fx.bits, "cs-leaf absolute")}
        </>
      )}
      {theme === "drip" && (
        <>
          <div className="cs-vignette absolute inset-0" />
          {spans(fx.bits, "cs-drip absolute top-0")}
        </>
      )}
      {theme === "lightning" && (
        <>
          <div className="cs-strobe absolute inset-0" />
          <svg viewBox="-100 -60 200 120" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" fill="none">
            {fx.bolts.map((b, i) => (
              <g key={i} className="cs-bolt" style={b.style}>
                <polyline points={b.points} strokeWidth="1.3" />
              </g>
            ))}
          </svg>
        </>
      )}

      {/* ---- finale backdrop: Requiem's dying sun, Omega's rune circle ---- */}
      {finale === "requiem" && (
        <>
          <Center>
            <span className="cs-rq-flare h-[170vmin] w-[170vmin] shrink-0" />
          </Center>
          <div className="cs-rq-veil absolute inset-0" />
          <Center>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="cs-rq-collapse absolute h-[110vmin] w-[110vmin] shrink-0" style={{ "--delay": `${i * 0.45}s` } as CSSProperties} />
            ))}
            {[0, 1].map((i) => (
              <span key={i} className="cs-rq-shock absolute h-[120vmin] w-[120vmin] shrink-0" style={{ "--delay": `${i * 1.25}s` } as CSSProperties} />
            ))}
          </Center>
          <div className="absolute left-1/2 top-1/2">{spans(fx.souls, "cs-suck absolute")}</div>
        </>
      )}
      {finale === "omega" && (
        <>
          <div className="cs-om-pillar absolute inset-y-0 left-1/2 w-[30vmin] -translate-x-1/2" />
          <Center>
            <svg viewBox="-100 -100 200 200" className="cs-om-mandala cs-om-reverse absolute h-[150vmin] w-[150vmin] shrink-0" fill="none">
              <circle r="98" strokeWidth="0.4" strokeDasharray="6 3 1 3" />
              <circle r="90" strokeWidth="0.3" />
              {OUTER.map(([x, y], i) => (
                <path key={i} d={diamond(x * 1.07, y * 1.07, 3.5)} strokeWidth="0.6" />
              ))}
            </svg>
            <svg viewBox="-100 -100 200 200" className="cs-om-mandala absolute h-[112vmin] w-[112vmin] shrink-0" fill="none">
              <circle r="97" strokeWidth="0.8" />
              <circle r="78" strokeWidth="0.5" strokeDasharray="2 3" />
              <circle r="60" strokeWidth="1" />
              <path d="M0 -60L52 30H-52ZM0 60L52 -30H-52Z" strokeWidth="1.2" />
              <path d={diamond(0, 0, 60)} strokeWidth="0.6" />
              {TWELVE.map((a, i) => (
                <g key={a} transform={`rotate(${a})`}>
                  <path d="M0 -60V-78" strokeWidth="0.5" />
                  <path d={RUNES[i % 3] ?? ""} strokeWidth="1" />
                </g>
              ))}
            </svg>
            {[0, 1, 2].map((i) => (
              <span key={i} className="cs-om-burst absolute h-[120vmin] w-[120vmin] shrink-0" style={{ "--delay": `${i * 0.66}s` } as CSSProperties} />
            ))}
          </Center>
        </>
      )}

      {!customCenter && spans(fx.streaks, "cs-streak absolute top-0")}

      {!customCenter && level >= 2 && (
        <Center>
          <span className="cs-ring" style={{ width: level >= 3 ? "64vmin" : "78vmin", height: level >= 3 ? "64vmin" : "78vmin" }} />
        </Center>
      )}
      {!customCenter && level >= 4 && (
        <Center>
          <span className="cs-ring cs-ring-late" style={{ width: "96vmin", height: "96vmin" }} />
        </Center>
      )}

      {!customCenter && level >= 5 && (
        <Center>
          <svg viewBox="-100 -100 200 200" className="cs-emblem cs-emblem-outer h-[128vmin] w-[128vmin] shrink-0" fill="none">
            <circle r="88" strokeWidth="0.5" strokeDasharray="1.5 4" />
            <circle r="97" pathLength={1} className="cs-draw cs-draw-late" strokeWidth="0.6" />
            {OUTER.map(([x, y], i) => (
              <path key={i} d={diamond(x, y, i % 2 ? 5 : 9)} pathLength={1} className="cs-draw" strokeWidth="1.2" />
            ))}
          </svg>
        </Center>
      )}
      {!customCenter && level >= 4 && (
        <Center>
          <svg viewBox="-100 -100 200 200" className="cs-emblem h-[86vmin] w-[86vmin]" fill="none">
            <circle r="58" pathLength={1} className="cs-draw" strokeWidth="0.8" />
            {EMBLEM.map(([x, y]) => (
              <g key={`${x}${y}`}>
                <path d={diamond(x, y, 40)} pathLength={1} className="cs-draw" strokeWidth="2.6" />
                <path d={diamond(x, y, 27)} pathLength={1} className="cs-draw cs-draw-late" strokeWidth="2" />
              </g>
            ))}
          </svg>
        </Center>
      )}

      {theme === "void" && (
        <Center>
          <div className="cs-vd-birth relative h-[48vmin] w-[48vmin] shrink-0">
            <span className="cs-vd-lens absolute -inset-1/2" />
            <span className="cs-vd-disk absolute -inset-1/2" />
            {level >= 4 && <span className="cs-vd-jet absolute -inset-y-full inset-x-1/3" />}
            <span className="cs-vd-core absolute inset-1/4" />
          </div>
        </Center>
      )}
      {theme === "glitch" && (
        <Center>
          <div className="cs-dg-assemble relative h-[48vmin] w-[48vmin] shrink-0">
            <svg viewBox="0 0 100 100" className="cs-dg-glyph absolute inset-0 h-full w-full" fill="none">
              <path d="M8 8H37V21H21V37H8ZM63 8H92V37H79V21H63ZM8 63H21V79H37V92H8ZM79 63H92V92H63V79H79Z" />
              <path d="M31 31H48V44H61V31H74V61H61V74H44V61H31ZM44 44V61H61V44Z" />
            </svg>
            {Array.from({ length: 6 + k * 2 }, (_, i) => (
              <span key={i} className="cs-dg-block absolute" style={{ "--i": i, "--dx": `${(i % 2 ? 1 : -1) * (18 + i * 3)}vmin`, "--dy": `${(i % 5 - 2) * 12}vmin`, "--delay": `${i * 0.047}s` } as CSSProperties} />
            ))}
            <span className="cs-dg-slice absolute inset-x-0 top-1/2" />
          </div>
        </Center>
      )}
      {theme === "fire" && (
        <Center>
          <div className="cs-sun-birth relative h-[38vmin] w-[38vmin] shrink-0">
            <svg viewBox="-100 -100 200 200" className="cs-sun-flare absolute -inset-1/2 h-[200%] w-[200%]" fill="none">
              {Array.from({ length: 5 + k * 2 }, (_, i) => (
                <g key={i} transform={`rotate(${i * 360 / (5 + k * 2)})`}>
                  <path d="M-15-38C-61-108 59-109 17-38C41-73-33-74-15-38" style={{ "--delay": `${i * -0.13}s` } as CSSProperties} />
                </g>
              ))}
            </svg>
            <span className="cs-sun-surface absolute inset-0" />
            <span className="cs-sun-eject absolute -inset-1/2" />
          </div>
        </Center>
      )}
      {theme === "lightning" && (
        <Center>
          <div className="cs-pl-birth relative h-[58vmin] w-[58vmin] shrink-0">
            <svg viewBox="-100 -100 200 200" className="cs-pl-arcs absolute inset-0 h-full w-full" fill="none">
              {Array.from({ length: 4 + k * 2 }, (_, i) => (
                <g key={i} transform={`rotate(${i * 360 / (4 + k * 2)})`}>
                  <path d="M0 0L9-21L-4-29L12-45L3-53L18-76L6-96M12-45L33-43L38-59M18-76L-4-71L-17-81" style={{ "--delay": `${i * -0.09}s` } as CSSProperties} />
                </g>
              ))}
            </svg>
            <span className="cs-pl-cage absolute inset-1/4" />
            <span className="cs-pl-core absolute inset-[38%]" />
          </div>
        </Center>
      )}
      {theme === "frost" && (
        <Center>
          <svg viewBox="-100 -100 200 200" className="cs-ic-birth h-[64vmin] w-[64vmin] shrink-0">
            {Array.from({ length: 6 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 60})`}>
                <path className="cs-ic-spire" d="M0-91L12-41L0-18L-12-41Z" style={{ "--delay": `${i * 0.055}s` } as CSSProperties} />
                {level >= 3 && <path className="cs-ic-branch" d="M0-37L-28-58L-18-28L0-18L18-28L28-58Z" />}
              </g>
            ))}
            <path className="cs-ic-body" d="M0-34L29-17V17L0 34L-29 17V-17Z" />
            <path className="cs-ic-facets" d="M0-34V34M-29-17L29 17M29-17L-29 17M0-34L-14 0L0 34L14 0Z" />
          </svg>
        </Center>
      )}
      {!customCenter && <div className="absolute inset-0 flex items-center justify-center">
        <div className="cs-star-wrap relative" style={star}>
          <span className={`absolute inset-0 ${level >= 3 ? "cs-star-bold" : "cs-star"}`} />
          {level >= 2 && <span className="cs-star absolute inset-0 rotate-45 scale-[0.55]" />}
          {level >= 3 && <span className="cs-core absolute left-1/2 top-1/2 h-1/4 w-1/4 -translate-x-1/2 -translate-y-1/2" />}
        </div>
      </div>}

      {/* ---- themed foreground ---- */}
      {theme === "eclipse" && finale !== "requiem" && (
        <Center>
          <span className="cs-eclipse h-[22vmin] w-[22vmin]" />
        </Center>
      )}
      {finale === "requiem" && !customCenter && (
        <Center>
          <span className="cs-rq-moon h-[34vmin] w-[34vmin] shrink-0" />
        </Center>
      )}
      {finale === "omega" &&
        fx.crystals.map((s, i) => (
          <div key={i} className="cs-om-orbit absolute left-1/2 top-1/2 h-0 w-0" style={s}>
            <span className="cs-om-shard absolute left-0 top-0" />
          </div>
        ))}
      {theme === "glitch" && (
        <>
          {spans(fx.bits, "cs-glitch absolute inset-x-0")}
          <div className="cs-scan absolute inset-0" />
        </>
      )}

      {spans(fx.motes, "cs-mote absolute")}
      {!customCenter && spans(fx.petals, "cs-petal absolute")}

      {crack ? (
        <div className="cs-crack absolute inset-0 flex items-center justify-center">
          <svg viewBox="-100 -60 200 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" fill="none">
            <circle r="17" className="cs-crack-hole" />
            {fx.cracks.map((c, i) => (
              <g key={i} className="cs-crack-line">
                <polyline points={c.thin} strokeWidth="0.5" />
                <polyline points={c.thick} strokeWidth="1.6" />
              </g>
            ))}
            {fx.shards.map((s, i) => (
              <rect key={i} x={s.x} y={s.y} width={s.s} height={s.s} transform={`rotate(${s.a} ${s.x} ${s.y})`} className="cs-crack-shard" />
            ))}
          </svg>
        </div>
      ) : (
        <div className="cs-flash absolute inset-0" />
      )}
    </div>
  );
}
