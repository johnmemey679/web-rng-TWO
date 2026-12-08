import { Check, Clover, FlaskConical, Minus, MoveRight, Trash2, Volume2, VolumeX, X, Zap, Sparkles, Skull } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { LiveMerchant } from "@/game/merchant";
import { MerchantShop } from "./MerchantShop";
import { AURAS, getAura, tierOf, TIER_LABEL } from "@/game/auras";
import { GEARS } from "@/game/gears";
import {
  MAX_EQUIPPED,
  POTIONS,
  POTION_TONE,
  bestAura,
  buySlot,
  canCraft,
  clearSave,
  craftGear,
  discardAura,
  initialState,
  isOneRollPotion,
  ownedPotions,
  effectRemaining,
  setAutoDelete,
  setSkipCutscenes,
  setSoundVolume,
  slotCost,
  toggleEquip,
  usePotion,
  usedSlots,
  type GameState,
} from "@/game/engine";
import { TRAIT_BY_ID } from "@/game/weather";
import { SkillTreeMenu } from "./SkillTree";
import type { MenuId } from "./Hud";
import { auraVar, fmt, mmss } from "./util";
import { FusionMenu } from "./FusionMenu";
import { BIOMES, biomeLuck, getBiome } from "@/game/biomes";
import { BiomeFX } from "./BiomeFX";

type Mutate = (fn: (s: GameState) => GameState) => void;

const POTION_ICON = { luck: Clover, speed: Zap, heavenly: Sparkles, oblivion: Skull } as const;

function GameModal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-overlay p-3" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="panel panel-strong flex max-h-[88dvh] w-full max-w-3xl flex-col"
      >
        <header className="flex items-center justify-between border-b border-panel-line px-4 py-2.5">
          <h2 className="text-xl font-bold tracking-wide">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="panel panel-button flex h-8 w-8 items-center justify-center">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="overflow-y-auto p-4">{children}</div>
        {footer && <footer className="border-t border-panel-line px-4 py-3">{footer}</footer>}
      </div>
    </div>
  );
}

function ActionButton({ children, onClick, disabled, tone = "" }: { children: ReactNode; onClick: () => void; disabled?: boolean; tone?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`panel panel-button flex h-8 items-center justify-center gap-1 px-3 text-sm font-semibold ${tone}`}
    >
      {children}
    </button>
  );
}

function BiomesMenu({ state, mutate, rolling, onClose }: { state: GameState; mutate: Mutate; rolling: boolean; onClose: () => void }) {
  return <div className="grid gap-3 sm:grid-cols-2">
    {BIOMES.map((biome) => (
      <div key={biome.id} className="panel overflow-hidden">
        <BiomeFX biome={biome.id} preview />
        <div className="flex flex-col gap-3 p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-bold" style={auraVar(biome.accent)}><span className="aura-text">{biome.name}</span></h3>
            {state.biome === biome.id && <Check className="h-4 w-4 shrink-0 text-success" aria-label="Current biome" />}
          </div>
          <div className="text-xs font-semibold text-panel-muted">{biome.themes.length ? `2× luck · ${biome.themes.join(" / ")}` : "Standard luck · original aura pool"}</div>
          <div className="flex min-h-20 flex-col gap-1 text-xs">
            {AURAS.filter((a) => a.biomeOnly === biome.id).map((a) => <div key={a.id} className="flex flex-wrap justify-between gap-x-2" style={auraVar(a.color)}>
              <span className="aura-text font-bold">{a.name}</span><span className="text-panel-muted">1 in {fmt(a.chance)}{biomeLuck(a, biome.id) > 1 ? " · 2×" : ""}</span>
            </div>)}
            {biome.id === "void" && <span className="text-panel-muted">No exclusive auras</span>}
          </div>
          <ActionButton disabled={rolling || state.biome === biome.id} onClick={() => { mutate((s) => ({ ...s, biome: biome.id })); onClose(); }}>
            <MoveRight className="h-4 w-4" /> {state.biome === biome.id ? "Here" : rolling ? "Roll in progress" : `Travel to ${biome.name}`}
          </ActionButton>
        </div>
      </div>
    ))}
  </div>;
}

function StorageMenu({ state, mutate }: { state: GameState; mutate: Mutate }) {
  const entries = AURAS.filter((a) => (state.storage[a.id] ?? 0) > 0).sort((a, b) => b.chance - a.chance);
  const empty = Math.max(0, state.maxSlots - entries.length);
  const cost = slotCost(state.slotUpgrades);
  return (
    <>
      <p className="mb-3 text-sm text-panel-muted">
        Each aura type takes one slot. Same auras stack. When storage is full, new aura types are lost.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {entries.map((a) => (
          <div key={a.id} style={auraVar(a.color)} className="panel flex flex-col gap-1 p-2.5">
            <span className="aura-text truncate text-lg font-bold">{a.name}</span>
            <span className="text-xs text-panel-muted">{a.fusionOnly ? "FUSION · power " : "1 in "}{fmt(a.chance)}</span>
            {a.biomeOnly && <span className="text-[10px] font-semibold text-panel-muted">{getBiome(a.biomeOnly).name} · EXCLUSIVE</span>}
            {(state.traits[a.id]?.length ?? 0) > 0 && (
              <div className="flex flex-wrap gap-1">
                {state.traits[a.id]?.map((t) => {
                  const trait = TRAIT_BY_ID[t];
                  return trait ? (
                    <span key={t} style={{ color: trait.color }} className="panel panel-strong px-1 text-[10px] font-bold">
                      {trait.name}
                    </span>
                  ) : null;
                })}
              </div>
            )}
            <div className="mt-1 flex items-center justify-between">
              <span className="text-sm font-bold">x{fmt(state.storage[a.id] ?? 0)}</span>
              <div className="flex gap-1">
                <button type="button" aria-label={`Discard one ${a.name}`} onClick={() => mutate((s) => discardAura(s, a.id, 1))} className="panel panel-button flex h-7 w-7 items-center justify-center">
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label={`Discard all ${a.name}`} onClick={() => mutate((s) => discardAura(s, a.id, "all"))} className="panel panel-button flex h-7 w-7 items-center justify-center text-destructive">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
        {Array.from({ length: empty }, (_, i) => (
          <div key={`e${i}`} className="flex min-h-24 items-center justify-center border border-dashed border-panel-line text-xs text-panel-muted">
            Empty slot
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">
          {usedSlots(state)} / {state.maxSlots} slots
        </span>
        <ActionButton onClick={() => mutate(buySlot)} disabled={state.coins < cost} tone="text-stat-coin">
          Buy +1 slot · {fmt(cost)} coins
        </ActionButton>
      </div>
    </>
  );
}

function CollectionMenu({ state, mutate }: { state: GameState; mutate: Mutate }) {
  const current = state.title ?? bestAura(state);
  return (
    <>
      <p className="mb-3 text-sm text-panel-muted">
        {state.discovered.length} / {AURAS.length} discovered. Tap a found aura to wear it as your title.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {AURAS.map((a) => {
          const found = state.discovered.includes(a.id);
          const isTitle = current === a.id;
          return (
            <button
              key={a.id}
              type="button"
              disabled={!found}
              onClick={() => mutate((s) => ({ ...s, title: a.id }))}
              style={auraVar(a.color)}
              className={`panel panel-button flex flex-col items-start p-2.5 text-left ${isTitle ? "ring-2 ring-stat-coin" : ""}`}
            >
              <span className={`truncate text-lg font-bold ${found ? "aura-text" : "text-panel-muted"}`}>{found ? a.name : "???"}</span>
              <span className="text-xs text-panel-muted">
                {a.fusionOnly ? "FUSION · power " : "1 in "}{fmt(a.chance)} · {TIER_LABEL[tierOf(a.chance)]}
              </span>
              {isTitle && <span className="mt-1 text-[10px] font-bold text-stat-coin">TITLE</span>}
              {a.biomeOnly && <span className="mt-1 text-[10px] font-semibold text-panel-muted">{getBiome(a.biomeOnly).name} ONLY</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}

function CraftMenu({ state, mutate }: { state: GameState; mutate: Mutate }) {
  return (
    <>
      <p className="mb-3 text-sm text-panel-muted">
        Craft gears using auras from your storage. You can equip {MAX_EQUIPPED} gears at once ({state.equipped.length}/{MAX_EQUIPPED}).
      </p>
      <div className="flex flex-col gap-2">
        {GEARS.map((g) => {
          const owned = state.gears.includes(g.id);
          const equipped = state.equipped.includes(g.id);
          return (
            <div key={g.id} className="panel flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold">{g.name}</span>
                  {equipped && <span className="text-[10px] font-bold text-success">EQUIPPED</span>}
                </div>
                <div className="flex gap-3 text-sm font-semibold">
                  {g.luck > 0 && (
                    <span className="flex items-center gap-1 text-stat-luck">
                      <Clover className="h-3.5 w-3.5" /> +{Math.round(g.luck * 100)}% luck
                    </span>
                  )}
                  {g.speed > 0 && (
                    <span className="flex items-center gap-1 text-stat-speed">
                      <Zap className="h-3.5 w-3.5" /> +{Math.round(g.speed * 100)}% speed
                    </span>
                  )}
                </div>
                {!owned && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                    {Object.entries(g.recipe).map(([id, n]) => {
                      const a = getAura(id);
                      const have = state.storage[id] ?? 0;
                      const known = state.discovered.includes(id);
                      return (
                        <span key={id} className={`panel panel-strong px-1.5 py-0.5 font-semibold ${have >= n ? "text-success" : "text-destructive"}`}>
                          {known ? a.name : `??? (1 in ${fmt(a.chance)})`} {Math.min(have, n)}/{n}
                        </span>
                      );
                    })}
                    <span className={`panel panel-strong px-1.5 py-0.5 font-semibold ${state.coins >= g.coins ? "text-stat-coin" : "text-destructive"}`}>
                      {fmt(g.coins)} coins
                    </span>
                  </div>
                )}
              </div>
              <div className="shrink-0">
                {owned ? (
                  <ActionButton
                    onClick={() => mutate((s) => toggleEquip(s, g.id))}
                    disabled={!equipped && state.equipped.length >= MAX_EQUIPPED}
                    tone={equipped ? "text-chat-warn" : "text-success"}
                  >
                    {equipped ? "Unequip" : "Equip"}
                  </ActionButton>
                ) : (
                  <ActionButton onClick={() => mutate((s) => craftGear(s, g))} disabled={!canCraft(state, g)}>
                    Craft
                  </ActionButton>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function PotionsMenu({ state, mutate }: { state: GameState; mutate: Mutate }) {
  const owned = ownedPotions(state);
  return (
    <>
      <p className="mb-3 text-sm text-panel-muted">
        Potions rarely fall from the top of the screen. Tap them to catch them! Only potions you own are listed here.
      </p>
      {owned.length === 0 ? (
        <div className="panel flex flex-col items-center gap-2 p-6 text-center">
          <FlaskConical className="h-8 w-8 text-panel-muted" />
          <p className="font-bold">No potions yet</p>
          <p className="text-sm text-panel-muted">Catch a falling bottle and it will show up here.</p>
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {owned.map((k) => {
            const p = POTIONS[k];
            const Icon = POTION_ICON[p.icon];
            const single = isOneRollPotion(k);
            const active = effectRemaining(state, k);
            return (
              <div key={k} className="panel flex flex-col gap-2 p-3">
                <div className={`flex items-center gap-2 text-lg font-bold ${POTION_TONE[k]}`}>
                  <Icon className="h-5 w-5" /> {p.name}
                </div>
                <p className="text-sm text-panel-muted">
                  {single
                    ? `${fmt(p.bonus)}× luck · next roll only`
                    : `+${Math.round(p.bonus * 100)}% ${p.icon === "luck" ? "luck" : "roll speed"} for ${mmss(p.durationMs)}`}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">Owned: {state.potions[k]}</span>
                  {active > 0 && <span className="text-sm font-semibold text-success">Active {mmss(active)}</span>}
                  {state.oneRollPotion === k && <span className="text-xs font-bold text-success">ARMED</span>}
                  <ActionButton onClick={() => mutate((s) => usePotion(s, k))} disabled={single && state.oneRollPotion !== null}>
                    {single ? "Arm" : "Use"}
                  </ActionButton>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function AutoDeleteMenu({ state, mutate }: { state: GameState; mutate: Mutate }) {
  const [value, setValue] = useState(state.autoDeleteBelow > 0 ? String(state.autoDeleteBelow) : "");
  const limit = state.autoDeleteBelow;
  const draft = Math.max(0, Math.floor(Number(value) || 0));
  const sorted = [...AURAS].sort((a, b) => a.chance - b.chance);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-panel-muted">
        Set a number. Any aura more common than 1 in that number is deleted when you roll it. Auras at exactly that number or rarer are kept.
        You still get coins and collection progress for deleted auras.
      </p>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Delete everything under 1 in...</span>
        <div className="flex flex-wrap gap-2">
          <input
            value={value}
            inputMode="numeric"
            placeholder="e.g. 100"
            maxLength={9}
            onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))}
            className="panel h-9 min-w-0 flex-1 px-3 text-sm outline-none focus:ring-1 focus:ring-ring"
          />
          <ActionButton onClick={() => mutate((s) => setAutoDelete(s, draft))} disabled={draft === limit}>
            <Check className="h-4 w-4" /> Save
          </ActionButton>
          <ActionButton
            tone="text-destructive"
            disabled={limit === 0}
            onClick={() => {
              setValue("");
              mutate((s) => setAutoDelete(s, 0));
            }}
          >
            Turn off
          </ActionButton>
        </div>
      </label>
      <p className={`text-sm font-bold ${limit > 0 ? "text-success" : "text-panel-muted"}`}>
        {limit > 0 ? `Auto delete is ON: deleting auras under 1 in ${fmt(limit)}` : "Auto delete is OFF"}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {sorted.map((a) => {
          const gone = limit > 0 && a.chance < limit;
          const known = state.discovered.includes(a.id);
          return (
            <div key={a.id} style={auraVar(a.color)} className={`panel flex flex-col p-2 ${gone ? "opacity-50" : ""}`}>
              <span className={`truncate text-sm font-bold ${known ? "aura-text" : "text-panel-muted"}`}>{known ? a.name : "???"}</span>
              <span className="text-xs text-panel-muted">1 in {fmt(a.chance)}</span>
              <span className={`text-[10px] font-bold ${gone ? "text-destructive" : "text-success"}`}>{gone ? "DELETED" : "KEPT"}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SettingsMenu({
  state,
  mutate,
  onClose,
  onAdminUnlock,
}: {
  state: GameState;
  mutate: Mutate;
  onClose: () => void;
  onAdminUnlock: (code: string) => Promise<boolean>;
}) {
  const [name, setName] = useState(state.playerName);
  const [confirm, setConfirm] = useState(false);
  const [adminInput, setAdminInput] = useState("");
  const [adminState, setAdminState] = useState<"idle" | "busy" | "bad">("idle");
  const [cut, setCut] = useState(state.skipCutscenesBelow > 0 ? String(state.skipCutscenesBelow) : "");
  const cutLimit = state.skipCutscenesBelow;
  const cutDraft = Math.max(0, Math.floor(Number(cut) || 0));

  const submitAdmin = async () => {
    setAdminState("busy");
    const ok = await onAdminUnlock(adminInput);
    if (!ok) return setAdminState("bad");
    setAdminInput("");
    setAdminState("idle");
    onClose();
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 border-b border-panel-line pb-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-semibold">Cutscene sounds</span>
          <ActionButton onClick={() => mutate((s) => ({ ...s, soundEnabled: !s.soundEnabled }))}>
            {state.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {state.soundEnabled ? "Sound on" : "Muted"}
          </ActionButton>
        </div>
        <label className="flex items-center gap-3 text-sm">
          <span>Volume</span>
          <input type="range" aria-label="Cutscene volume" min="0" max="100" value={Math.round(state.soundVolume * 100)}
            onChange={(e) => mutate((s) => setSoundVolume(s, Number(e.target.value) / 100))}
            className="min-w-0 flex-1 accent-stat-speed" />
          <span className="w-10 text-right tabular-nums">{Math.round(state.soundVolume * 100)}%</span>
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Player name</span>
        <div className="flex gap-2">
          <input
            value={name}
            maxLength={20}
            onChange={(e) => setName(e.target.value)}
            className="panel h-9 flex-1 px-3 text-sm outline-none focus:ring-1 focus:ring-ring"
          />
          <ActionButton onClick={() => mutate((s) => ({ ...s, playerName: name.trim() || "Player" }))}>
            <Check className="h-4 w-4" /> Save
          </ActionButton>
        </div>
      </label>
      <div className="flex flex-col gap-1.5">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Skip cutscenes under 1 in...</span>
          <div className="flex flex-wrap gap-2">
            <input
              value={cut}
              inputMode="numeric"
              placeholder="e.g. 1000000"
              maxLength={12}
              onChange={(e) => setCut(e.target.value.replace(/\D/g, ""))}
              className="panel h-9 min-w-0 flex-1 px-3 text-sm outline-none focus:ring-1 focus:ring-ring"
            />
            <ActionButton onClick={() => mutate((s) => setSkipCutscenes(s, cutDraft))} disabled={cutDraft === cutLimit}>
              <Check className="h-4 w-4" /> Save
            </ActionButton>
            <ActionButton
              tone="text-destructive"
              disabled={cutLimit === 0}
              onClick={() => {
                setCut("");
                mutate((s) => setSkipCutscenes(s, 0));
              }}
            >
              Turn off
            </ActionButton>
          </div>
        </label>
        <p className={`text-sm font-bold ${cutLimit > 0 ? "text-success" : "text-panel-muted"}`}>
          {cutLimit > 0
            ? `Cutscenes only play for auras at 1 in ${fmt(cutLimit)} or rarer`
            : "All cutscenes play (no limit set)"}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Reset progress</span>
        <p className="text-sm text-panel-muted">Deletes all auras, coins, gears and potions.</p>
        <div>
          {confirm ? (
            <ActionButton
              tone="text-destructive"
              onClick={() => {
                clearSave();
                mutate(() => initialState());
                setConfirm(false);
                onClose();
              }}
            >
              Yes, reset everything
            </ActionButton>
          ) : (
            <ActionButton tone="text-destructive" onClick={() => setConfirm(true)}>
              Reset save
            </ActionButton>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-1.5 border-t border-panel-line pt-4">
        <span className="text-sm font-semibold">Admin panel</span>
        <p className="text-sm text-panel-muted">
          Enter the admin code to control luck, roll speed, weather, potion storms and gifts for everyone playing.
        </p>
        <div className="flex gap-2">
          <input
            type="password"
            aria-label="Admin code"
            autoComplete="off"
            value={adminInput}
            onChange={(e) => {
              setAdminInput(e.target.value);
              setAdminState("idle");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") void submitAdmin();
            }}
            placeholder="Admin code"
            className="panel h-9 min-w-0 flex-1 px-3 text-sm outline-none focus:ring-1 focus:ring-ring"
          />
          <ActionButton disabled={adminState === "busy" || !adminInput.trim()} onClick={() => void submitAdmin()}>
            {adminState === "busy" ? "Checking..." : "Unlock"}
          </ActionButton>
        </div>
        {adminState === "bad" && <p className="text-sm font-bold text-destructive">Wrong admin code</p>}
        <p className="text-xs text-panel-muted">The code is checked on the server. Set the ADMIN_CODE environment variable to change it.</p>
      </div>
      <p className="text-xs text-panel-muted">Tip: press Space to roll.</p>
    </div>
  );
}

const TITLES: Record<MenuId, string> = {
  storage: "Aura Storage",
  collection: "Collection",
  craft: "Gear Crafting",
  fusion: "Aura Fusion",
  skills: "Skill Tree",
  biomes: "Roll Dimensions",
  potions: "Potions",
  merchant: "Mystery Traveller",
  autodelete: "Auto Delete",
  settings: "Settings",
};

export function MenuModal({
  menu,
  state,
  mutate,
  onClose,
  rolling,
  merchant,
  onAdminUnlock,
}: {
  menu: MenuId;
  state: GameState;
  mutate: Mutate;
  onClose: () => void;
  rolling: boolean;
  merchant?: LiveMerchant;
  onAdminUnlock: (code: string) => Promise<boolean>;
}) {
  return (
    <GameModal title={TITLES[menu]} onClose={onClose}>
      {menu === "storage" && <StorageMenu state={state} mutate={mutate} />}
      {menu === "collection" && <CollectionMenu state={state} mutate={mutate} />}
      {menu === "craft" && <CraftMenu state={state} mutate={mutate} />}
      {menu === "fusion" && <FusionMenu state={state} mutate={mutate} rolling={rolling} />}
      {menu === "skills" && <SkillTreeMenu state={state} mutate={mutate} />}
      {menu === "biomes" && <BiomesMenu state={state} mutate={mutate} rolling={rolling} onClose={onClose} />}
      {menu === "potions" && <PotionsMenu state={state} mutate={mutate} />}
      {menu === "merchant" && merchant && <MerchantShop state={state} mutate={mutate} merchant={merchant} onClose={onClose} />}
      {menu === "autodelete" && <AutoDeleteMenu state={state} mutate={mutate} />}
      {menu === "settings" && (
        <SettingsMenu state={state} mutate={mutate} onClose={onClose} onAdminUnlock={onAdminUnlock} />
      )}
    </GameModal>
  );
}
