import {
  Archive,
  Boxes,
  Check,
  Clover,
  Crown,
  Eye,
  FlaskConical,
  Gem,
  Gift,
  Lock,
  RefreshCw,
  Sparkles,
  Timer,
  Wind,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import type { GameState } from "@/game/engine";
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_POINTS,
  BRANCHES,
  DISCOVERY_POINT_CAP,
  NODE_BY_ID,
  ROLL_MILESTONES,
  TREE_COST,
  achievementPoints,
  availablePoints,
  blockReason,
  buySkill,
  discoveryPoints,
  earnedPoints,
  milestonePoints,
  missingRequirements,
  nodeState,
  nodesOf,
  spentPoints,
  type IconKey,
} from "@/game/skills";

type Mutate = (fn: (s: GameState) => GameState) => void;

const ICONS: Record<IconKey, LucideIcon> = {
  clover: Clover,
  cloverPlus: Clover,
  crown: Crown,
  eye: Eye,
  gem: Gem,
  zap: Zap,
  wind: Wind,
  refresh: RefreshCw,
  timer: Timer,
  boxes: Boxes,
  archive: Archive,
  gift: Gift,
  flask: FlaskConical,
  sparkles: Sparkles,
};

const STATE_LABEL = {
  owned: "Unlocked",
  available: "Unlock",
  unaffordable: "Need points",
  locked: "Locked",
} as const;

export function SkillTreeMenu({
  state,
  mutate,
  onSay,
}: {
  state: GameState;
  mutate: Mutate;
  onSay?: (text: string) => void;
}) {
  const [flash, setFlash] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const available = availablePoints(state);
  const earned = earnedPoints(state);
  const spent = spentPoints(state);

  const buy = (id: string) => {
    const node = NODE_BY_ID[id];
    if (!node) return;
    const reason = blockReason(state, id);
    if (reason) {
      setMessage({ text: reason, ok: false });
      return;
    }
    mutate((s) => {
      const result = buySkill(s, id);
      return result.ok ? result.state : s;
    });
    setMessage({ text: `${node.name} unlocked — ${node.effect}.`, ok: true });
    setFlash(id);
    window.setTimeout(() => setFlash((current) => (current === id ? null : current)), 900);
    onSay?.(`Skill unlocked: ${node.name} (${node.effect})`);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Skill points */}
      <div className="panel panel-strong flex items-center justify-between gap-3 px-3 py-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-7 w-7 text-amber-300" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-panel-muted">Skill points</p>
            <p className="text-2xl font-bold leading-none text-amber-300">{available}</p>
          </div>
        </div>
        <div className="text-right text-xs font-semibold text-panel-muted">
          <p>
            Earned <span className="text-panel-foreground">{earned}</span>
          </p>
          <p>
            Spent <span className="text-panel-foreground">{spent}</span> / {TREE_COST}
          </p>
        </div>
      </div>

      {/* How points are earned */}
      <div className="panel flex flex-col gap-1 px-3 py-2 text-xs font-semibold text-panel-muted">
        <p className="text-[11px] uppercase tracking-wide">Earn points by</p>
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          <span>
            Discoveries <span className="text-panel-foreground">{discoveryPoints(state)}/{DISCOVERY_POINT_CAP}</span>
          </span>
          <span>
            Milestones <span className="text-panel-foreground">{milestonePoints(state)}</span>
          </span>
          <span>
            Achievements <span className="text-panel-foreground">{achievementPoints(state)}/{ACHIEVEMENT_POINTS}</span>
          </span>
        </div>
      </div>

      {message && (
        <p
          role="status"
          className={`panel px-3 py-2 text-sm font-bold ${message.ok ? "text-success" : "text-chat-warn"}`}
        >
          {message.text}
        </p>
      )}

      {/* Branches */}
      {BRANCHES.map((branch) => (
        <section key={branch.id} className="flex flex-col gap-2">
          <div className={`flex items-baseline justify-between border-b ${branch.border} pb-1`}>
            <h3 className={`text-sm font-bold uppercase tracking-wide ${branch.tone}`}>{branch.name}</h3>
            <span className="text-xs font-semibold text-panel-muted">{branch.blurb}</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {nodesOf(branch.id).map((node) => {
              const status = nodeState(state, node.id);
              const Icon = ICONS[node.icon];
              const missing = missingRequirements(state, node);
              const owned = status === "owned";
              return (
                <button
                  key={node.id}
                  type="button"
                  aria-label={`${node.name} — ${node.effect}`}
                  aria-disabled={owned}
                  onClick={() => !owned && buy(node.id)}
                  className={`panel ${branch.border} relative flex w-full items-start gap-2 p-2 text-left ${
                    owned ? "opacity-100" : status === "available" ? "panel-button cursor-pointer" : "cursor-pointer opacity-70"
                  } ${flash === node.id ? "animate-skill-unlock" : ""}`}
                >
                  <span
                    className={`panel panel-strong flex h-9 w-9 shrink-0 items-center justify-center ${
                      owned ? branch.tone : "text-panel-muted"
                    }`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2.2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1">
                      <span className="truncate text-sm font-bold">{node.name}</span>
                      {owned && <Check className="h-3.5 w-3.5 shrink-0 text-success" />}
                      {status === "locked" && <Lock className="h-3 w-3 shrink-0 text-panel-muted" />}
                    </span>
                    <span className={`block text-xs font-semibold ${owned ? branch.tone : "text-panel-muted"}`}>
                      {node.effect}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-tight text-panel-muted">{node.description}</span>
                    {missing.length > 0 && (
                      <span className="mt-0.5 block text-[11px] font-semibold text-chat-warn">
                        Requires {missing.map((m) => m.name).join(" + ")}
                      </span>
                    )}
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span
                      className={`rounded-sm px-1.5 py-0.5 text-[11px] font-bold ${
                        owned
                          ? "bg-success/20 text-success"
                          : status === "available"
                            ? "bg-amber-400/20 text-amber-300"
                            : "bg-panel-line/30 text-panel-muted"
                      }`}
                    >
                      {owned ? STATE_LABEL.owned : `${node.cost} SP`}
                    </span>
                    <span className="text-[10px] font-semibold uppercase text-panel-muted">
                      {owned ? "" : STATE_LABEL[status]}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {/* Achievements */}
      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between border-b border-panel-line pb-1">
          <h3 className="text-sm font-bold uppercase tracking-wide text-panel-foreground">Achievements</h3>
          <span className="text-xs font-semibold text-panel-muted">Skill points</span>
        </div>
        <div className="grid gap-1 sm:grid-cols-2">
          {ACHIEVEMENTS.map((a) => {
            const done = a.done(state);
            return (
              <div key={a.id} className="panel flex items-center gap-2 px-2 py-1.5">
                {done ? (
                  <Check className="h-4 w-4 shrink-0 text-success" />
                ) : (
                  <Lock className="h-4 w-4 shrink-0 text-panel-muted" />
                )}
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-xs font-bold ${done ? "text-success" : ""}`}>{a.name}</p>
                  <p className="truncate text-[11px] text-panel-muted">{a.description}</p>
                </div>
                <span className="shrink-0 text-[11px] font-bold text-amber-300">+{a.points}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Milestones */}
      <section className="flex flex-col gap-1">
        <h3 className="text-sm font-bold uppercase tracking-wide text-panel-foreground">Roll milestones</h3>
        <div className="flex flex-wrap gap-1.5">
          {ROLL_MILESTONES.map((m) => {
            const reached = state.rolls >= m.rolls;
            return (
              <span
                key={m.rolls}
                className={`rounded-sm px-1.5 py-0.5 text-[11px] font-bold ${
                  reached ? "bg-success/20 text-success" : "bg-panel-line/30 text-panel-muted"
                }`}
              >
                {m.rolls.toLocaleString("en-US")} rolls · +{m.points}
              </span>
            );
          })}
        </div>
      </section>
    </div>
  );
}
