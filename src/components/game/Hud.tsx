import { Archive, BookOpen, ChevronDown, ChevronUp, Clover, CloudLightning, Coins, FlaskConical, GitMerge, Globe, Hammer, List, ShoppingBag, Sparkles, Trash2, Zap } from "lucide-react";
import { useState, type ReactNode } from "react";
import { getAura } from "@/game/auras";
import { GEAR_BY_ID } from "@/game/gears";
import {
  BONUS_EVERY,
  POTIONS,
  POTION_TONE,
  QUICK_ROLL_COST,
  activePotions,
  bestAura,
  getLuck,
  getSpeed,
  usedSlots,
  type GameState,
} from "@/game/engine";
import type { LiveServer } from "@/game/server";
import type { ChatMsg, RollPhase } from "@/game/useGame";
import { WEATHER_BY_ID } from "@/game/weather";
import { getBiome } from "@/game/biomes";
import { availablePoints } from "@/game/skills";
import { auraVar, fmt, mmss, mult } from "./util";

export type MenuId = "storage" | "collection" | "craft" | "fusion" | "skills" | "biomes" | "potions" | "merchant" | "autodelete" | "settings";

const CHAT_TONE: Record<ChatMsg["kind"], string> = {
  info: "text-chat-info",
  found: "text-chat-found",
  potion: "text-chat-potion",
  warn: "text-chat-warn",
  announce: "text-chat-announce",
  global: "text-chat-found",
};

export function ChatFeed({ chat }: { chat: ChatMsg[] }) {
  return (
    <div className="pointer-events-none absolute left-16 top-3 z-10 flex max-w-[calc(100vw-5rem)] flex-col gap-0.5 sm:left-24 sm:max-w-[calc(100vw-26rem)] lg:max-w-[min(34rem,60vw)]">
      {chat.map((m) => (
        <p key={m.id} className={`animate-chat-in text-outline text-sm font-semibold leading-snug sm:text-lg ${CHAT_TONE[m.kind]}`}>
          {m.text}
        </p>
      ))}
    </div>
  );
}

const MENU: { id: MenuId; label: string; icon: typeof Archive }[] = [
  { id: "storage", label: "Aura storage", icon: Archive },
  { id: "collection", label: "Collection", icon: BookOpen },
  { id: "craft", label: "Gear crafting", icon: Hammer },
  { id: "fusion", label: "Fusion", icon: GitMerge },
  { id: "skills", label: "Skill tree", icon: Sparkles },
  { id: "biomes", label: "Roll Dimensions", icon: Globe },
  { id: "potions", label: "Potions", icon: FlaskConical },
  { id: "autodelete", label: "Auto delete", icon: Trash2 },
  { id: "settings", label: "Settings", icon: List },
];

export function SideMenu({ onOpen, potionCount, merchantOpen }: { onOpen: (m: MenuId) => void; potionCount: number; merchantOpen?: boolean }) {
  return (
    <nav className="absolute left-3 top-3 z-10 flex max-h-[calc(100dvh-16rem)] flex-col gap-1.5 overflow-y-auto">
      {MENU.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          title={label}
          aria-label={label}
          onClick={() => onOpen(id)}
          className="panel panel-button relative flex h-8 w-8 shrink-0 items-center justify-center sm:h-9 sm:w-9 lg:h-10 lg:w-10"
        >
          <Icon className="h-6 w-6" strokeWidth={2.2} />
          {id === "potions" && potionCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 rounded-sm bg-stat-coin px-1 text-[10px] font-bold text-panel-strong">
              {potionCount}
            </span>
          )}
        </button>
      ))}
      {merchantOpen && (
        <button
          type="button"
          title="Mystery Traveller"
          aria-label="Mystery Traveller"
          onClick={() => onOpen("merchant")}
          className="panel panel-button relative flex h-8 w-8 shrink-0 items-center justify-center ring-1 ring-stat-coin sm:h-9 sm:w-9 lg:h-10 lg:w-10"
        >
          <ShoppingBag className="h-6 w-6 animate-pulse text-stat-coin" strokeWidth={2.2} />
        </button>
      )}
    </nav>
  );
}

function StatBar({ icon, value, tone, label }: { icon: ReactNode; value: string; tone: string; label: string }) {
  return (
    <div title={label} className={`panel flex h-7 w-40 items-center gap-2 border-l-0 px-2 text-sm font-bold ${tone}`}>
      <span className="flex h-full items-center">{icon}</span>
      <span className="sr-only">{label}</span>
      <span>{value}</span>
    </div>
  );
}

export function StatusBlock({ state, live }: { state: GameState; live: LiveServer }) {
  const weather = live.weather ? WEATHER_BY_ID[live.weather] : undefined;
  return (
    <div className="absolute bottom-24 left-3 z-10 flex flex-col gap-1">
      <div className="mb-1 text-[11px] font-semibold uppercase leading-tight tracking-wider text-muted-foreground">
        <div>v1.0</div>
        <div style={weather ? { color: weather.color } : undefined}>[{weather ? weather.name : "CALM"}]</div>
        {!weather && live.weatherNextLeft > 0 ? (
          <div className="text-muted-foreground">next biome {mmss(live.weatherNextLeft)}</div>
        ) : null}
        <div className="text-outline" style={auraVar(getBiome(state.biome).accent)}><span className="aura-text">{getBiome(state.biome).name.toUpperCase()}</span></div>
      </div>
      <StatBar label="Luck" tone="text-stat-luck ring-1 ring-stat-luck" icon={<Clover className="h-4 w-4" />} value={mult(getLuck(state, false, live.luck))} />
      <StatBar label="Roll speed" tone="text-stat-speed ring-1 ring-stat-speed" icon={<Zap className="h-4 w-4" />} value={mult(getSpeed(state, live.speed))} />
      <StatBar label="Coins" tone="text-stat-coin ring-1 ring-stat-coin" icon={<Coins className="h-4 w-4" />} value={fmt(state.coins)} />
    </div>
  );
}

interface RollControlsProps {
  state: GameState;
  phase: RollPhase;
  onRoll: () => void;
  onAuto: (on: boolean) => void;
  onQuick: () => void;
}

export function RollControls({ state, phase, onRoll, onAuto, onQuick }: RollControlsProps) {
  const progress = state.rolls % BONUS_EVERY;
  const busy = phase !== "idle";
  return (
    <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-end gap-2 sm:bottom-5 sm:gap-4">
      {state.oneRollPotion && <div role="status" className={`panel absolute -top-9 left-1/2 w-max max-w-[94vw] -translate-x-1/2 px-3 py-1 text-center text-xs font-bold ${POTION_TONE[state.oneRollPotion]}`}>{POTIONS[state.oneRollPotion].name} · {fmt(POTIONS[state.oneRollPotion].bonus)}× · NEXT ROLL</div>}
      <button
        type="button"
        onClick={() => onAuto(!state.autoRoll)}
        className="panel panel-button h-12 w-28 text-sm font-semibold sm:w-44 sm:text-lg"
      >
        Auto roll : {state.autoRoll ? "ON" : "OFF"}
      </button>
      <button
        type="button"
        onClick={onRoll}
        disabled={busy || state.autoRoll}
        className="panel panel-button flex h-16 w-36 flex-col items-center justify-center sm:w-64"
      >
        <span className="text-3xl font-bold leading-none tracking-wide sm:text-4xl">Roll</span>
        <span className={`mt-1 text-xs font-bold ${progress === BONUS_EVERY - 1 ? "text-stat-coin" : "text-panel-muted"}`}>
          {progress} / {BONUS_EVERY}
        </span>
      </button>
      <button
        type="button"
        onClick={onQuick}
        className="panel panel-button flex h-12 w-28 flex-col items-center justify-center sm:w-44"
      >
        <span className="text-sm font-semibold sm:text-lg">Quick roll : {state.quickRoll && state.quickRollUnlocked ? "ON" : "OFF"}</span>
        {!state.quickRollUnlocked && (
          <span className="text-[10px] font-semibold text-stat-luck">*Unlock: {QUICK_ROLL_COST} coins</span>
        )}
      </button>
    </div>
  );
}

export function ProfilePanel({ state }: { state: GameState }) {
  const [open, setOpen] = useState(true);
  const titleId = state.title ?? bestAura(state);
  const title = titleId ? getAura(titleId) : null;

  return (
    <aside className="panel absolute right-3 top-3 z-10 hidden w-72 flex-col gap-2 p-2 sm:flex">
      <button
        type="button"
        aria-expanded={open}
        title={open ? "Hide stats" : "Show stats"}
        onClick={() => setOpen((o) => !o)}
        className="flex cursor-pointer items-start gap-2 text-left"
      >
        <div className="panel panel-strong flex h-20 w-20 shrink-0 items-center justify-center" style={auraVar(title?.color ?? "oklch(0.8 0.01 250)")}>
          <div className="aura-orb h-12 w-12 rounded-full" />
        </div>
        <div className="min-w-0 flex-1 pt-1">
          <p className="truncate text-base font-bold">{state.playerName}</p>
          <p className="truncate text-sm text-panel-muted">(@{state.playerName.toLowerCase().replace(/\s+/g, "_")})</p>
        </div>
        {open ? <ChevronUp className="mt-1 h-5 w-5 shrink-0" /> : <ChevronDown className="mt-1 h-5 w-5 shrink-0" />}
      </button>
      {open && (
        <>
      <div className="grid grid-cols-2 gap-2">
        <div className="panel panel-strong flex flex-col items-center py-1.5">
          <span className="text-sm font-semibold">Rolls</span>
          <span className="text-2xl font-bold leading-tight">{fmt(state.rolls)}</span>
        </div>
        <div className="panel panel-strong flex flex-col items-center py-1.5">
          <span className="text-sm font-semibold">Title</span>
          {title ? (
            <span style={auraVar(title.color)} className="aura-text block max-w-full truncate text-sm font-bold leading-tight">
              {title.name}
            </span>
          ) : (
            <span className="text-xs text-panel-muted">No aura yet</span>
          )}
        </div>
      </div>
      <div className="panel panel-strong flex justify-between px-3 py-1.5 text-sm font-semibold text-panel-muted">
        <span>Storage</span>
        <span className="text-panel-foreground">
          {usedSlots(state)} / {state.maxSlots}
        </span>
      </div>
      <div className="panel panel-strong flex justify-between px-3 py-1.5 text-sm font-semibold text-panel-muted">
        <span>Gears</span>
        <span className="truncate pl-2 text-panel-foreground">
          {state.equipped.length ? state.equipped.map((g) => GEAR_BY_ID[g]?.name).join(", ") : "None"}
        </span>
      </div>
      <div className="panel panel-strong flex justify-between px-3 py-1.5 text-sm font-semibold text-panel-muted">
        <span>Skill points</span>
        <span className="text-amber-300">{availablePoints(state)}</span>
      </div>
        </>
      )}
    </aside>
  );
}

export function EffectsBar({ state, live }: { state: GameState; live: LiveServer }) {
  const items: { key: string; title: string; icon: ReactNode; label: string; tone: string }[] = [];
  const weather = live.weather ? WEATHER_BY_ID[live.weather] : undefined;
  if (live.luck > 1)
    items.push({ key: "server-luck", title: `Server luck ${mult(live.luck)}`, icon: <Globe className="h-5 w-5" />, label: mmss(live.luckLeft), tone: "text-stat-luck" });
  if (live.speed > 1)
    items.push({ key: "server-speed", title: `Server roll speed ${mult(live.speed)}`, icon: <Globe className="h-5 w-5" />, label: mmss(live.speedLeft), tone: "text-stat-speed" });
  if (weather)
    items.push({ key: "weather", title: `${weather.name} weather`, icon: <CloudLightning className="h-5 w-5" />, label: mmss(live.weatherLeft), tone: "text-chat-warn" });
  if (!weather && live.weatherNextLeft > 0)
    items.push({ key: "next-biome", title: "next biome", icon: <CloudLightning className="h-5 w-5" />, label: mmss(live.weatherNextLeft), tone: "text-muted-foreground" });
  for (const p of activePotions(state)) {
    const def = POTIONS[p.kind];
    items.push({
      key: p.kind,
      title: `${def.name} · +${Math.round(def.bonus * 100)}% ${def.icon === "luck" ? "luck" : "roll speed"}`,
      icon: def.icon === "luck" ? <Clover className="h-5 w-5" /> : <Zap className="h-5 w-5" />,
      label: mmss(p.remainingMs),
      tone: POTION_TONE[p.kind],
    });
  }
  for (const id of state.equipped) {
    const g = GEAR_BY_ID[id];
    if (g) items.push({ key: `gear-${id}`, title: g.name, icon: <Hammer className="h-5 w-5" />, label: g.name.split(" ")[0] ?? "", tone: "text-stat-coin" });
  }
  if (!items.length) return null;
  return (
    <div className="absolute bottom-20 right-3 z-10 flex gap-1.5 lg:bottom-3">
      {items.map((it) => (
        <div
          key={it.key}
          title={it.title}
          className={`panel flex h-12 w-12 flex-col items-center justify-center ${it.tone}`}
        >
          {it.icon}
          <span className="max-w-full truncate px-0.5 text-[9px] font-bold text-panel-foreground">{it.label}</span>
        </div>
      ))}
    </div>
  );
}
