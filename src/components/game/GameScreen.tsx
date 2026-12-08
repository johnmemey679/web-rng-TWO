import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { adminLogin } from "@/game/admin.functions";
import { QUICK_ROLL_COST, unlockQuickRoll } from "@/game/engine";
import { useGame } from "@/game/useGame";
import { AdminPanel } from "./AdminPanel";
import { BackgroundFX } from "./BackgroundFX";
import { BiomeFX } from "./BiomeFX";
import { Cutscene } from "./Cutscene";
import { FallingPotions } from "./FallingPotions";
import { ChatFeed, EffectsBar, ProfilePanel, RollControls, SideMenu, StatusBlock, type MenuId } from "./Hud";
import { MenuModal } from "./Menus";
import { RollDisplay } from "./RollDisplay";
import { AnnouncementBanner, WeatherFX } from "./WeatherFX";

const typedBuffer = { text: "", at: 0, busy: false };

export function GameScreen() {
  const game = useGame();
  const { state, roll, mutate } = game;
  const [menu, setMenu] = useState<MenuId | null>(null);

  const onQuick = useCallback(() => {
    if (!state.quickRollUnlocked) {
      if (state.coins >= QUICK_ROLL_COST) {
        mutate(unlockQuickRoll);
        game.say("Quick roll unlocked!", "potion");
      } else {
        game.say(`Quick roll costs ${QUICK_ROLL_COST} coins. Keep rolling!`, "warn");
      }
      return;
    }
    mutate((s) => ({ ...s, quickRoll: !s.quickRoll }));
  }, [state.quickRollUnlocked, state.coins, mutate, game]);

  // Secret admin code: type it anywhere and press Enter, or unlock from Settings.
  // It is checked on the server, never in the page.
  const [adminCode, setAdminCode] = useState<string | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminDefault, setAdminDefault] = useState(false);
  const login = useServerFn(adminLogin);
  const typed = useRef(typedBuffer);

  const unlockAdmin = useCallback(
    async (code: string) => {
      const clean = code.trim();
      if (!clean) return false;
      if (adminCode === clean) {
        setAdminOpen(true);
        return true;
      }
      try {
        const r = await login({ data: { code: clean } });
        if (!r.ok) return false;
        setAdminCode(clean);
        setAdminDefault(r.defaultCode);
        setAdminOpen(true);
        return true;
      } catch {
        return false;
      }
    },
    [adminCode, login],
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = typed.current;
      const now = Date.now();
      if (now - t.at > 4000) t.text = "";
      t.at = now;
      if (e.key.length === 1 && e.key !== " ") {
        t.text = (t.text + e.key).slice(-32);
        return;
      }
      if (e.key !== "Enter") return;
      const code = t.text;
      t.text = "";
      if (code.length < 6 || t.busy) return;
      e.preventDefault();
      t.busy = true;
      void unlockAdmin(code).finally(() => {
        t.busy = false;
      });
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [unlockAdmin]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || menu || adminOpen) return;
      if ((e.target as HTMLElement | null)?.tagName === "INPUT") return;
      e.preventDefault();
      if (!state.autoRoll) game.startRoll();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu, adminOpen, state.autoRoll, game]);

  // The traveller's visit is shared: when the timer ends, the shop closes itself.
  const merchantOpen = game.live.merchant.open;
  useEffect(() => {
    if (menu === "merchant" && !merchantOpen) setMenu(null);
  }, [menu, merchantOpen]);

  const fxActive = roll.phase === "cutscene" || roll.phase === "reveal";
  const shake = roll.phase === "reveal" && (roll.tier === "mythic" || roll.tier === "legendary");

  return (
    <main className={`relative h-dvh w-full select-none overflow-hidden bg-background ${shake ? "animate-shake" : ""}`}>
      <h1 className="sr-only">Aura RNG</h1>
      <BiomeFX biome={state.biome} />
      <WeatherFX weather={game.live.weather} />
      {roll.aura && <BackgroundFX tier={roll.tier} color={roll.aura.color} active={fxActive} seed={roll.id} />}
      <RollDisplay roll={roll} biome={state.biome} hasRolled={state.rolls > 0 && !!roll.aura} />
      <FallingPotions drops={game.drops} onGrab={game.grabDrop} />
      <ChatFeed chat={game.chat} />
      <SideMenu onOpen={(id) => { if (id === "fusion" || id === "biomes") game.setAutoRoll(false); setMenu(id); }} potionCount={Object.values(state.potions).reduce((sum, n) => sum + n, 0)} merchantOpen={merchantOpen} />
      <ProfilePanel state={state} />
      <StatusBlock state={state} live={game.live} />
      <RollControls state={state} phase={roll.phase} onRoll={game.startRoll} onAuto={game.setAutoRoll} onQuick={onQuick} />
      <EffectsBar state={state} live={game.live} />
      <AnnouncementBanner banner={game.banner} />
      {roll.phase === "cutscene" && roll.aura && (
        <Cutscene key={roll.id} auraId={roll.aura.id} tier={roll.tier} chance={roll.aura.chance} color={roll.aura.color} theme={roll.aura.theme} finale={roll.aura.finale} durationMs={roll.cutMs} soundVolume={state.soundEnabled ? state.soundVolume : 0} />
      )}
      {adminOpen && adminCode && <AdminPanel code={adminCode} defaultCode={adminDefault} live={game.live} onClose={() => setAdminOpen(false)} />}
      {menu && <MenuModal menu={menu} state={state} mutate={mutate} rolling={roll.phase !== "idle"} merchant={game.live.merchant} onAdminUnlock={unlockAdmin} onClose={() => setMenu(null)} />}
    </main>
  );
}
