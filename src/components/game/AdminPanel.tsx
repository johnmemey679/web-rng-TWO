import { Hammer, X } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { adminCommand, type AdminCommand } from "@/game/admin.functions";
import { ADMIN_LIMITS, type LiveServer } from "@/game/server";
import { WEATHERS, WEATHER_BY_ID } from "@/game/weather";
import { mmss, mult } from "./util";
import { AURAS } from "@/game/auras";
import { POTIONS, type PotionKind } from "@/game/engine";

type Tone = "green" | "red" | "pink" | "blue" | "purple" | "gold" | "gray";

function Btn({ tone = "green", children, onClick, disabled, wide }: { tone?: Tone; children: ReactNode; onClick: () => void; disabled?: boolean; wide?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{ "--btn": `var(--adm-${tone})` } as CSSProperties}
      className={`adm-btn adm-title h-8 shrink-0 px-3 text-xs ${wide ? "w-full" : ""}`}
    >
      {children}
    </button>
  );
}

function Box({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="adm-box flex flex-col gap-2 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="adm-title text-base leading-none">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

function Field({ label, value, onChange, max, placeholder }: { label: string; value: string; onChange: (v: string) => void; max?: number; placeholder?: string }) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="adm-title text-[10px] opacity-80">{label}</span>
      <input
        value={value}
        inputMode="decimal"
        placeholder={placeholder}
        maxLength={max ?? 8}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
        className="adm-input adm-title h-8 w-full min-w-0 px-2 text-sm"
      />
    </label>
  );
}

const num = (v: string, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export function AdminPanel({
  code,
  defaultCode,
  live,
  onClose,
}: {
  code: string;
  defaultCode?: boolean;
  live: LiveServer;
  onClose: () => void;
}) {
  const send = useServerFn(adminCommand);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [text, setText] = useState("");
  const [luck, setLuck] = useState("2");
  const [luckMin, setLuckMin] = useState("10");
  const [speed, setSpeed] = useState("2");
  const [speedMin, setSpeedMin] = useState("10");
  const [weatherMin, setWeatherMin] = useState("10");
  const [storm, setStorm] = useState("25");
  const [giftCoins, setGiftCoins] = useState("50000");
  const [giftAura, setGiftAura] = useState("curse");
  const [giftPotion, setGiftPotion] = useState<PotionKind>("luck");
  const [giftCount, setGiftCount] = useState("1");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const run = async (command: AdminCommand, done: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await send({ data: { code, command } });
      setNote(r.ok ? { ok: true, text: done } : { ok: false, text: r.error ?? "Failed" });
    } catch {
      setNote({ ok: false, text: "Could not reach the server" });
    } finally {
      setBusy(false);
    }
  };

  const weather = live.weather ? WEATHER_BY_ID[live.weather] : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-3" onClick={onClose}>
      <div role="dialog" aria-label="Admin Panel" onClick={(e) => e.stopPropagation()} className="adm-frame flex max-h-[94dvh] w-full max-w-3xl flex-col">
        <header className="adm-head flex items-center justify-between gap-3 px-3 py-2">
          <div className="flex items-center gap-3">
            <Hammer className="adm-icon h-8 w-8" strokeWidth={2.4} />
            <h2 className="adm-title text-2xl sm:text-3xl">Admin Panel</h2>
          </div>
          <button type="button" aria-label="Close admin panel" onClick={onClose} style={{ "--btn": "var(--adm-red)" } as CSSProperties} className="adm-btn flex h-10 w-10 items-center justify-center">
            <X className="adm-icon h-6 w-6" strokeWidth={4} />
          </button>
        </header>

        <div className="adm-body grid gap-2.5 overflow-y-auto p-3 sm:grid-cols-2">
          <div className="flex flex-col gap-2.5">
            <Box title="Give Everyone">
              <div className="flex items-end gap-2">
                <Field label="COINS (MAX 10M)" value={giftCoins} onChange={setGiftCoins} />
                <Btn tone="gold" disabled={busy} onClick={() => void run({ type: "gift", reward: { kind: "coins", amount: Math.floor(num(giftCoins, 50000)) } }, "Coins sent to everyone online")}>GIVE COINS</Btn>
              </div>
              <label className="adm-title flex flex-col gap-1 text-xs">AURA
                <select aria-label="Gift aura" className="adm-input h-8 w-full min-w-0 px-2" value={giftAura} onChange={(e) => setGiftAura(e.target.value)}>
                  {[...AURAS].reverse().map((a) => <option key={a.id} value={a.id}>{a.name} · {a.chance.toLocaleString("en-US")}</option>)}
                </select>
              </label>
              <Btn tone="pink" disabled={busy} wide onClick={() => void run({ type: "gift", reward: { kind: "aura", auraId: giftAura } }, "Aura gifted to everyone online")}>GIFT AURA</Btn>
              <div className="flex items-end gap-2">
                <select aria-label="Gift potion" className="adm-input adm-title h-8 min-w-0 flex-1 px-2 text-xs" value={giftPotion} onChange={(e) => setGiftPotion(e.target.value as PotionKind)}>
                  {Object.entries(POTIONS).map(([id, p]) => <option key={id} value={id}>{p.name}</option>)}
                </select>
                <div className="w-20"><Field label="COUNT ≤100" value={giftCount} onChange={setGiftCount} max={3} /></div>
              </div>
              <Btn tone="purple" disabled={busy} wide onClick={() => void run({ type: "gift", reward: { kind: "potion", potion: giftPotion, amount: Math.floor(num(giftCount, 1)) } }, "Potions gifted to everyone online")}>GIVE POTIONS</Btn>
              <Btn tone="blue" disabled={busy} wide onClick={() => void run({ type: "storm", count: 50 }, "Mega potion storm started")}>MEGA POTION STORM · 50</Btn>
            </Box>
            <Box title="Announcements">
              <div className="flex gap-2">
                <input
                  value={text}
                  maxLength={ADMIN_LIMITS.text}
                  placeholder="Type message..."
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && text.trim()) void run({ type: "announce", text }, "Announcement sent to everyone").then(() => setText(""));
                  }}
                  className="adm-input adm-title h-8 min-w-0 flex-1 px-2 text-sm"
                />
                <Btn disabled={busy || !text.trim()} onClick={() => void run({ type: "announce", text }, "Announcement sent to everyone").then(() => setText(""))}>
                  SEND
                </Btn>
              </div>
            </Box>

            <Box
              title="Server Luck"
              right={<Btn tone="pink" disabled={busy || live.luck <= 1} onClick={() => void run({ type: "luck", mult: 1, minutes: 0 }, "Server luck stopped")}>STOP</Btn>}
            >
              <div className="flex items-end gap-2">
                <Field label="LUCK X" value={luck} onChange={setLuck} />
                <Field label="MINUTES" value={luckMin} onChange={setLuckMin} max={4} />
                <Btn disabled={busy} onClick={() => void run({ type: "luck", mult: num(luck, 2), minutes: num(luckMin, 10) }, `${num(luck, 2)}x luck for everyone`)}>
                  START
                </Btn>
              </div>
            </Box>

            <Box
              title="Server Roll Speed"
              right={<Btn tone="pink" disabled={busy || live.speed <= 1} onClick={() => void run({ type: "speed", mult: 1, minutes: 0 }, "Server roll speed stopped")}>STOP</Btn>}
            >
              <div className="flex items-end gap-2">
                <Field label={`SPEED X (MAX ${ADMIN_LIMITS.speed})`} value={speed} onChange={setSpeed} max={4} />
                <Field label="MINUTES" value={speedMin} onChange={setSpeedMin} max={4} />
                <Btn tone="purple" disabled={busy} onClick={() => void run({ type: "speed", mult: num(speed, 2), minutes: num(speedMin, 10) }, `${Math.min(num(speed, 2), ADMIN_LIMITS.speed)}x roll speed for everyone`)}>
                  START
                </Btn>
              </div>
            </Box>
          </div>

          <div className="flex flex-col gap-2.5">
            <Box
              title="Weather"
              right={
                <div className="flex gap-1.5">
                  <Btn
                    tone="green"
                    disabled={busy}
                    onClick={() => void run({ type: "weatherAuto", on: !live.weatherAuto }, live.weatherAuto ? "Natural weather off" : "Natural weather on")}
                  >
                    AUTO: {live.weatherAuto ? "ON" : "OFF"}
                  </Btn>
                  <Btn tone="pink" disabled={busy || !weather} onClick={() => void run({ type: "weather", weather: null, minutes: 0 }, "Weather cleared")}>STOP</Btn>
                </div>
              }
            >
              <p className="adm-title mb-1 text-[10px] leading-tight opacity-80">
                AUTO lets biomes come and go on their own: rain, thunderstorm, snow, fog, sandstorm, heatwave, blizzard, acid
                rain, meteors. Each leaves its mutation on some rolls; thunderstorm, heatwave and meteors also bend luck.
                Starting one by hand pauses the rotation until it ends.
              </p>
              <Field label="MINUTES" value={weatherMin} onChange={setWeatherMin} max={4} />
              <div className="grid grid-cols-2 gap-1.5">
                {WEATHERS.map((w, i) => (
                  <button
                    key={w.id}
                    type="button"
                    disabled={busy}
                    onClick={() => void run({ type: "weather", weather: w.id, minutes: num(weatherMin, 10) }, `${w.name} started`)}
                    style={{ "--btn": `var(--adm-${(["gold", "blue", "red", "green", "purple", "green", "gold", "pink"] as const)[i % 8]})` } as CSSProperties}
                    className="adm-btn adm-title flex flex-col items-center px-1 py-1 text-xs leading-tight"
                  >
                    <span>{w.name.toUpperCase()}</span>
                    <span className="text-[9px] opacity-90">
                      {Math.round(w.chance * 100)}% {w.trait.name} · x{w.trait.coinMult} coins
                    </span>
                  </button>
                ))}
              </div>
            </Box>

            <Box title="Potion Storm">
              <div className="flex items-end gap-2">
                <Field label={`POTIONS (MAX ${ADMIN_LIMITS.storm})`} value={storm} onChange={setStorm} max={2} />
                <Btn tone="blue" disabled={busy} onClick={() => void run({ type: "storm", count: num(storm, 25) }, "Potion storm started")}>
                  START STORM
                </Btn>
              </div>
            </Box>

            <Box title="Live Now" right={<Btn tone="gray" disabled={busy} onClick={() => void run({ type: "reset" }, "All boosts and weather stopped")}>STOP ALL</Btn>}>
              <ul className="adm-title flex flex-col gap-0.5 text-xs">
                <li>LUCK: {live.luck > 1 ? `${mult(live.luck)} · ${mmss(live.luckLeft)}` : "OFF"}</li>
                <li>ROLL SPEED: {live.speed > 1 ? `${mult(live.speed)} · ${mmss(live.speedLeft)}` : "OFF"}</li>
                <li>WEATHER: {weather ? `${weather.name} · ${mmss(live.weatherLeft)}` : "CALM"}{live.weatherAuto ? " · AUTO" : ""}</li>
                {live.weatherLuck > 1 && <li>WEATHER LUCK: {mult(live.weatherLuck)}</li>}
              </ul>
            </Box>
          </div>
        </div>

        <footer className="adm-foot adm-title min-h-8 px-3 py-1.5 text-xs" role="status">
          {note ? (
            <span className={note.ok ? "text-adm-ok" : "text-adm-bad"}>{note.text}</span>
          ) : defaultCode ? (
            <span className="opacity-70">Default admin code in use — set ADMIN_CODE to change it.</span>
          ) : (
            <span className="opacity-70">Everything here affects every player online.</span>
          )}
        </footer>
      </div>
    </div>
  );
}
