import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, GitMerge, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AURAS, getAura, type Aura } from "@/game/auras";
import type { GameState } from "@/game/engine";
import { fuseAuras, fusionError, fusionPool } from "@/game/fusion";
import { auraVar, fmt } from "./util";

export function FusionMenu({ state, mutate, rolling }: {
  state: GameState;
  mutate: (fn: (s: GameState) => GameState) => void;
  rolling: boolean;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<Aura | null>(null);
  const [animating, setAnimating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const pool = fusionPool(selected);
  const invalid = fusionError(state, selected);
  const entries = AURAS.filter((a) => (state.storage[a.id] ?? 0) > 0).sort((a, b) => b.chance - a.chance);
  const change = (ids: string[]) => { setSelected(ids); setConfirming(false); setError(null); setResult(null); };

  const fuse = () => {
    if (animating || rolling) return;
    let won: Aura | null = null;
    mutate((s) => {
      const next = fuseAuras(s, selected);
      if (!next.ok) { setError(next.error); return s; }
      won = next.aura;
      return next.state;
    });
    if (!won) return;
    setResult(won);
    setConfirming(false);
    setAnimating(true);
    timer.current = setTimeout(() => { setAnimating(false); setSelected([]); timer.current = null; }, 1800);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 border-b border-panel-line pb-2">
        <span className="text-sm font-bold uppercase text-stat-coin">{pool.name}</span>
        <span className="text-xs text-panel-muted">{selected.length} / 4 offerings</span>
      </div>
      {animating ? (
        <div className="fusion-stage relative flex h-44 items-center justify-center overflow-hidden" aria-label="Fusion in progress">
          <span className="fusion-ring absolute h-28 w-28 rounded-full border-2 border-stat-coin" />
          {selected.map((id, i) => (
            <span key={`${id}-${i}`} className="fusion-mote absolute" style={auraVar(getAura(id).color, { "--fusion-angle": `${i * 360 / selected.length}deg` } as CSSProperties)}>
              <span className="aura-orb block h-9 w-9 rounded-full" />
            </span>
          ))}
          <GitMerge className="h-10 w-10 text-stat-coin" />
        </div>
      ) : result ? (
        <div role="status" className="flex flex-col items-center gap-2 py-5" style={auraVar(result.color)}>
          <div className="aura-orb animate-reveal-pop h-16 w-16 rounded-full" />
          <span className="text-xs font-bold tracking-wide text-stat-coin">FUSION SUCCESS</span>
          <h3 className="aura-text text-center text-3xl font-bold">{result.name}</h3>
          <p className="text-sm text-panel-muted">Added to storage · Fusion power {fmt(result.chance)}</p>
          <Button variant="game" onClick={() => setResult(null)}>Fuse again</Button>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 4 }, (_, i) => {
            const id = selected[i];
            const aura = id ? getAura(id) : null;
            return (
              <Button key={i} variant="game" aria-label={aura ? `Remove offering ${i + 1}: ${aura.name}` : `Empty offering ${i + 1}`}
                disabled={!aura} onClick={() => change(selected.filter((_, at) => at !== i))}
                className="relative h-24 min-w-0 flex-col gap-2 whitespace-normal px-1 text-center" style={aura ? auraVar(aura.color) : undefined}>
                {aura ? <><span className="aura-orb h-7 w-7 shrink-0 rounded-full" /><span className="aura-text w-full truncate text-xs">{aura.name}</span><X className="absolute right-1 top-1" /></> : <><Plus /><span className="text-xs text-panel-muted">{i < 2 ? "Required" : "Optional"}</span></>}
              </Button>
            );
          })}
        </div>
      )}
      {!animating && !result && <>
        <div className="border-y border-panel-line py-3">
          <div className="mb-2 flex justify-between text-xs font-bold"><span>POSSIBLE RESULTS</span><span>100% total</span></div>
          <div className="grid gap-2 sm:grid-cols-2">
            {pool.outcomes.map(({ aura, percent }) => (
              <div key={aura.id} style={auraVar(aura.color)} className="flex items-center gap-2 border-l-2 border-panel-line pl-2">
                <span className="aura-orb h-6 w-6 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1"><span className="aura-text block truncate text-sm font-bold">{aura.name}</span><span className="text-[10px] text-panel-muted">Fusion power {fmt(aura.chance)}</span></div>
                <strong className="text-stat-coin">{percent}%</strong>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-panel-muted">3–4 offerings improve jackpot odds. All offerings ≥1M unlock Ascendant; Infinity + Curse unlock Forbidden.</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-chat-warn">{confirming ? `Permanently consume ${selected.length} auras?` : "Offerings are consumed. One fusion aura is guaranteed."}</span>
          <div className="flex gap-2">
            {confirming && <Button variant="game" size="sm" onClick={() => setConfirming(false)}>Cancel</Button>}
            <Button variant="game" disabled={!!invalid || rolling} onClick={() => confirming ? fuse() : setConfirming(true)}>
              {confirming ? <Check /> : <GitMerge />}{confirming ? "Confirm sacrifice" : "Fuse"}
            </Button>
          </div>
        </div>
        {(error || rolling || (selected.length >= 2 && invalid)) && <p role="alert" className="text-sm text-destructive">{error ?? (rolling ? "Wait for the current roll to finish." : invalid)}</p>}
        <div>
          <h3 className="mb-2 text-xs font-bold uppercase text-panel-muted">Your auras</h3>
          {!entries.length ? <p className="py-4 text-center text-sm text-panel-muted">No auras in storage yet.</p> : <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {entries.map((aura) => {
              const remaining = (state.storage[aura.id] ?? 0) - selected.filter((id) => id === aura.id).length;
              return <Button key={aura.id} variant="game" disabled={selected.length >= 4 || remaining <= 0} aria-label={`Add ${aura.name} to fusion`}
                onClick={() => change([...selected, aura.id])} style={auraVar(aura.color)} className="h-16 min-w-0 justify-start px-2">
                <span className="aura-orb h-6 w-6 shrink-0 rounded-full" />
                <span className="min-w-0 text-left"><span className="aura-text block truncate font-bold">{aura.name}</span><span className="block text-xs text-panel-muted">{remaining} available</span></span>
              </Button>;
            })}
          </div>}
        </div>
      </>}
    </div>
  );
}