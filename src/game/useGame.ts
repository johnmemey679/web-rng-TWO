import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AURAS, isGlobalRoll, tierOf, type Aura, type Tier } from "./auras";
import {
  POTIONS,
  applyRoll,
  cutsceneDuration,
  shouldSkipCutscene,
  getLuck,
  getSpeed,
  initialState,
  isBonusRoll,
  loadState,
  revealDuration,
  rollAura,
  saveState,
  spinDuration,
  tickEffects,
  collectPotion,
  consumeRollPotion,
  randomPotion,
  type GameState,
  type PotionKind,
} from "./engine";
import { useServerState } from "./useServerState";
import { reportRareRoll } from "./state.functions";
import { rareMessage } from "./server";
import { WEATHER_BY_ID, rollTrait, type Trait } from "./weather";
import { unlockCutsceneAudio } from "./cutsceneAudio";
import { giftLabel, receiveGift } from "./gifts";
import { secretOdds, skillEffects } from "./skills";

export type RollPhase = "idle" | "spinning" | "cutscene" | "reveal";

export interface RollView {
  id: number;
  phase: RollPhase;
  aura: Aura | null;
  tier: Tier;
  bonus: boolean;
  stored: boolean;
  deleted: boolean;
  trait: Trait | null;
  spinMs: number;
  cutMs: number;
}

export type ChatKind = "info" | "found" | "potion" | "warn" | "announce" | "global";
export interface ChatMsg {
  id: number;
  text: string;
  kind: ChatKind;
}

export interface Drop {
  id: number;
  kind: PotionKind;
  left: number;
  durationMs: number;
}

const DROP_CHECK_MS = 3000;
const DROP_CHANCE = 0.09;
const DROP_FALL_MS = 7500;
const STORM_GAP_MS = 280;
/** An announcement or storm older than this is not replayed to someone who just opened the game. */
const FRESH_MS = 20_000;
const BANNER_MS = 9000;

let uid = 1;
const nextId = () => uid++;

const FLAVOR = [
  "[Calm]: The void is quiet. Perfect for rolling.",
  "[Windy]: A refreshing and cool wind passes through the void.",
  "[Starfall]: Faint stars flicker at the edge of the screen.",
  "[Rainy]: Droplets of luck drift down from above.",
];

export function useGame() {
  const [state, setState] = useState<GameState>(initialState);
  const stateRef = useRef(state);
  const [loaded, setLoaded] = useState(false);
  const joinedAt = useRef(Date.now());
  const [roll, setRoll] = useState<RollView>({
    id: 0,
    phase: "idle",
    aura: null,
    tier: "basic",
    bonus: false,
    stored: true,
    deleted: false,
    trait: null,
    spinMs: 0,
    cutMs: 0,
  });
  const phaseRef = useRef<RollPhase>("idle");
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [drops, setDrops] = useState<Drop[]>([]);
  const dropsRef = useRef<Drop[]>([]);
  const updateDrops = useCallback((fn: (d: Drop[]) => Drop[]) => {
    dropsRef.current = fn(dropsRef.current);
    setDrops(dropsRef.current);
  }, []);
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const startRollRef = useRef<() => void>(() => {});
  const { server, live, ready } = useServerState();
  const reportRare = useServerFn(reportRareRoll);
  const liveRef = useRef(live);
  liveRef.current = live;
  const [banner, setBanner] = useState<{ id: number; text: string } | null>(null);

  const mutate = useCallback((fn: (s: GameState) => GameState) => {
    const next = fn(stateRef.current);
    if (next === stateRef.current) return;
    stateRef.current = next;
    setState(next);
  }, []);

  const later = useCallback((ms: number, fn: () => void) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  }, []);

  const say = useCallback((text: string, kind: ChatKind = "info") => {
    setChat((c) => [...c.slice(-6), { id: nextId(), text, kind }]);
  }, []);

  // Load save + greeting
  useEffect(() => {
    const s = loadState();
    stateRef.current = s;
    setState(s);
    setLoaded(true);
    setChat([{ id: nextId(), kind: "info", text: FLAVOR[Math.floor(Math.random() * FLAVOR.length)] ?? "The void is quiet." }]);
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (loaded) saveState(state);
  }, [state, loaded]);

  // Potion effect timers
  useEffect(() => {
    const t = setInterval(() => mutate((s) => tickEffects(s, 1000)), 1000);
    return () => clearInterval(t);
  }, [mutate]);

  // Potions rarely fall from the top of the screen
  useEffect(() => {
    const t = setInterval(() => {
      if (Math.random() >= DROP_CHANCE) return;
      const drop: Drop = {
        id: nextId(),
        kind: randomPotion(),
        left: 6 + Math.random() * 82,
        durationMs: DROP_FALL_MS,
      };
      updateDrops((d) => (d.length >= 3 ? d : [...d, drop]));
      setTimeout(() => updateDrops((d) => d.filter((x) => x.id !== drop.id)), DROP_FALL_MS);
    }, DROP_CHECK_MS);
    return () => clearInterval(t);
  }, [updateDrops]);

  const spawnDrop = useCallback(() => {
    const drop: Drop = {
      id: nextId(),
      kind: Math.random() < 0.5 ? "luck" : "speed",
      left: 6 + Math.random() * 82,
      durationMs: DROP_FALL_MS * (0.7 + Math.random() * 0.5),
    };
    updateDrops((d) => [...d, drop]);
    setTimeout(() => updateDrops((d) => d.filter((x) => x.id !== drop.id)), drop.durationMs);
  }, [updateDrops]);

  // Server events pushed by the admin: announcements, potion storms, boosts and weather
  useEffect(() => {
    if (!ready || !loaded) return;
    for (const event of server.gifts) {
      const next = receiveGift(stateRef.current, event, joinedAt.current);
      if (next === stateRef.current) continue;
      mutate(() => next);
      saveState(next);
      const text = `Everyone received ${giftLabel(event)}!`;
      say(`[SERVER GIFT]: ${text}`, "announce");
      const id = nextId();
      setBanner({ id, text });
      later(BANNER_MS, () => setBanner((b) => b?.id === id ? null : b));
    }
  }, [server.gifts, ready, loaded, mutate, say, later]);

  const seen = useRef<{ ann: number; storm: number; luck: number; speed: number; weather: string | null; merchant: number; merchantOpen: boolean } | null>(null);
  useEffect(() => {
    if (!ready) return;
    const now = Date.now();
    const prev = seen.current;
    const fresh = (at: number | null) => at !== null && now - at < FRESH_MS;

    if (prev ? server.announcementSeq !== prev.ann : fresh(server.announcedAt)) {
      if (server.announcement) {
        say(`[ANNOUNCEMENT]: ${server.announcement}`, "announce");
        const id = nextId();
        setBanner({ id, text: server.announcement });
        later(BANNER_MS, () => setBanner((b) => (b?.id === id ? null : b)));
      }
    }
    if (prev ? server.stormSeq !== prev.storm : fresh(server.stormAt)) {
      say("[SERVER]: POTION STORM! Catch them!", "potion");
      for (let i = 0; i < server.stormCount; i++) later(i * STORM_GAP_MS, spawnDrop);
    }
    if (live.luck !== (prev?.luck ?? 1)) {
      say(live.luck > 1 ? `[SERVER]: ${live.luck}x LUCK for everyone!` : "[SERVER]: Server luck boost ended.", "announce");
    }
    if (live.speed !== (prev?.speed ?? 1)) {
      say(live.speed > 1 ? `[SERVER]: ${live.speed}x ROLL SPEED for everyone!` : "[SERVER]: Server roll speed boost ended.", "announce");
    }
    if (live.weather !== (prev?.weather ?? null)) {
      const w = live.weather ? WEATHER_BY_ID[live.weather] : undefined;
      const luck = w?.luck && w.luck > 1 ? ` and ${w.luck}x luck` : "";
      const effect = w
        ? w.trait.mutation
          ? `${Math.round(w.chance * 100)}% chance for the ${w.trait.name} mutation${luck}.`
          : `${Math.round(w.chance * 100)}% chance for ${w.trait.name} auras (x${w.trait.coinMult} coins)${luck}.`
        : "";
      say(w ? `[${w.name}]: ${w.blurb} ${effect}` : "[Calm]: The weather has cleared. The next biome is a long way off.", "info");
    }
    // The Mystery Traveller's visit is shared, so everyone is told when they arrive or leave.
    if (prev ? server.merchant.seq !== prev.merchant : fresh(server.merchant.until)) {
      if (server.merchant.open) say("🌟 MYSTERY TRAVELLER HAS APPEARED!", "announce");
    }
    if (prev?.merchantOpen && !server.merchant.open) say("THE MYSTERY TRAVELLER HAS LEFT!", "announce");
    seen.current = { ann: server.announcementSeq, storm: server.stormSeq, luck: live.luck, speed: live.speed, weather: live.weather, merchant: server.merchant.seq, merchantOpen: server.merchant.open };
  }, [ready, server, live.luck, live.speed, live.weather, say, later, spawnDrop]);

  // Rare rolls from any player show up in the shared chat feed for everyone.
  const seenRares = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!ready) return;
    const list = server.rares ?? [];
    if (!seenRares.current) {
      // Skip the backlog on join, but keep anything reported after this client opened.
      seenRares.current = new Set(list.filter((r) => r.at < joinedAt.current).map((r) => r.id));
    }
    for (const r of list) {
      if (seenRares.current.has(r.id)) continue;
      seenRares.current.add(r.id);
      say(rareMessage(r), "global");
    }
  }, [ready, server.rares, say]);

  const grabDrop = useCallback(
    (id: number) => {
      const drop = dropsRef.current.find((x) => x.id === id);
      if (!drop) return;
      updateDrops((d) => d.filter((x) => x.id !== id));
      mutate((s) => collectPotion(s, drop.kind));
      say(`You caught a ${POTIONS[drop.kind].name}!`, "potion");
    },
    [mutate, say, updateDrops],
  );

  const startRoll = useCallback(() => {
    if (stateRef.current.soundEnabled) unlockCutsceneAudio();
    if (phaseRef.current !== "idle") return;
    const s = stateRef.current;
    const bonus = isBonusRoll(s.rolls);
    const sv = liveRef.current;
    const aura = rollAura(getLuck(s, bonus, sv.luck), Math.random, s.biome, secretOdds(s));
    const consumed = consumeRollPotion(s);
    if (consumed !== s) {
      stateRef.current = consumed;
      setState(consumed);
      saveState(consumed);
      say(`${POTIONS[s.oneRollPotion ?? "heavenly"].name} used for this roll!`, "potion");
    }
    const trait = rollTrait(sv.weather);
    const tier = tierOf(aura.chance);
    const speed = getSpeed(s, sv.speed);
    const quick = s.quickRoll && s.quickRollUnlocked;
    const spinMs = spinDuration(speed, quick);
    const cutMs = shouldSkipCutscene(s, aura) ? 0 : cutsceneDuration(tier, quick, aura.chance);
    const id = nextId();

    phaseRef.current = "spinning";
    setRoll({ id, phase: "spinning", aura, tier, bonus, stored: true, deleted: false, trait, spinMs, cutMs });

    later(spinMs, () => {
      if (cutMs > 0) {
        phaseRef.current = "cutscene";
        setRoll((r) => ({ ...r, phase: "cutscene" }));
      }
      later(cutMs, () => {
        const result = applyRoll(stateRef.current, aura, trait);
        stateRef.current = result.state;
        setState(result.state);
        phaseRef.current = "reveal";
        setRoll((r) => ({ ...r, phase: "reveal", stored: result.stored, deleted: result.deleted }));

        const odds = aura.chance.toLocaleString("en-US");
        if (aura.chance >= 1000) {
          say(`${result.state.playerName} HAS FOUND ${aura.name}, CHANCE OF 1 IN ${odds}`, "found");
        } else if (result.firstTime && aura.chance >= 16) {
          say(`New aura discovered: ${aura.name} (1 in ${odds})`, "info");
        }
        if (isGlobalRoll(aura)) {
          // Top-10 / 1-in-a-quadrillion rolls are announced to everyone in the shared chat.
          void reportRare({ data: { player: result.state.playerName, aura: aura.id, chance: aura.chance } }).catch(() => {});
        }
        if (trait) {
          say(
            trait.mutation
              ? `${trait.name} mutation on ${aura.name}!`
              : `${trait.name} ${aura.name}! x${trait.coinMult} coins (+${result.coins})`,
            "potion",
          );
        }
        if (!result.stored && !result.deleted) say(`Storage full! ${aura.name} was lost. Buy more slots in Storage.`, "warn");

        later(revealDuration(tier, speed, skillEffects(s).cooldown), () => {
          phaseRef.current = "idle";
          setRoll((r) => ({ ...r, phase: "idle" }));
          if (stateRef.current.autoRoll) startRollRef.current();
        });
      });
    });
  }, [later, say, reportRare]);

  startRollRef.current = startRoll;

  const setAutoRoll = useCallback(
    (on: boolean) => {
      mutate((s) => ({ ...s, autoRoll: on }));
      if (on && phaseRef.current === "idle") startRoll();
    },
    [mutate, startRoll],
  );

  // Resume auto roll after a reload
  useEffect(() => {
    if (loaded && stateRef.current.autoRoll && phaseRef.current === "idle") startRollRef.current();
  }, [loaded]);

  return { state, mutate, roll, chat, say, drops, grabDrop, startRoll, setAutoRoll, auras: AURAS, server, live, banner };
}

export type Game = ReturnType<typeof useGame>;
