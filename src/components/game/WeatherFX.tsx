import { Megaphone } from "lucide-react";
import { useMemo, type CSSProperties } from "react";
import { WEATHER_BY_ID } from "@/game/weather";

const SHAPE: Record<string, string> = {
  goldrush: "wx-coin",
  starfall: "wx-streak",
  bloodrain: "wx-rain",
  aurora: "wx-mote",
  eclipse: "wx-mote",
  glitchstorm: "wx-pixel",
  supernova: "wx-streak",
  voidstorm: "wx-rain",
  rain: "wx-rain",
  thunderstorm: "wx-rain",
  acidrain: "wx-rain",
  snowfall: "wx-mote",
  blizzard: "wx-mote",
  fog: "wx-mote",
  heatwave: "wx-mote",
  sandstorm: "wx-pixel",
  meteor: "wx-streak",
};

/** Full-screen weather layer: a soft tint plus falling particles in the weather's colour. */
export function WeatherFX({ weather }: { weather: string | null }) {
  const w = weather ? WEATHER_BY_ID[weather] : undefined;
  const bits = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: -Math.random() * 6,
        dur: 2.4 + Math.random() * 3.2,
        size: 0.6 + Math.random() * 0.9,
      })),
    // new particle layout per weather
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weather],
  );
  if (!w) return null;
  const shape = SHAPE[w.id] ?? "wx-mote";
  return (
    <div aria-hidden className="wx-layer pointer-events-none absolute inset-0 overflow-hidden" style={{ "--wx": w.color } as CSSProperties}>
      {(w.id === "aurora" || w.id === "supernova") && <div className="wx-aurora absolute inset-x-0 top-0 h-2/3" />}
      {bits.map((b) => (
        <span
          key={b.id}
          className={`wx-bit ${shape}`}
          style={{ left: `${b.left}%`, "--delay": `${b.delay}s`, "--dur": `${b.dur}s`, "--size": b.size } as CSSProperties}
        />
      ))}
    </div>
  );
}

export function AnnouncementBanner({ banner }: { banner: { id: number; text: string } | null }) {
  if (!banner) return null;
  return (
    <div key={banner.id} role="status" className="pointer-events-none absolute inset-x-0 top-16 z-30 flex justify-center px-4">
      <div className="adm-banner flex max-w-xl items-center gap-3 px-4 py-2.5">
        <Megaphone className="h-6 w-6 shrink-0" />
        <div className="min-w-0">
          <p className="adm-title text-[11px] tracking-widest opacity-90">ANNOUNCEMENT</p>
          <p className="adm-title break-words text-lg leading-tight">{banner.text}</p>
        </div>
      </div>
    </div>
  );
}
