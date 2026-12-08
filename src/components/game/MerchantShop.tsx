import { Clover, Skull, Sparkles, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { POTIONS, POTION_TONE, buyMerchantPotion, type GameState } from "@/game/engine";
import { buyBlocker, merchantBlurb, type MerchantOffer } from "@/game/merchant";
import type { LiveMerchant } from "@/game/server";
import { buyFromTraveller } from "@/game/state.functions";
import { fmt, mmss } from "./util";

type Mutate = (fn: (s: GameState) => GameState) => void;

/** Same icon language as the potions menu, keyed by the potion's stat icon. */
const ICONS = { luck: Clover, speed: Zap, heavenly: Sparkles, oblivion: Skull } as const;

/**
 * The Mystery Traveller's shop. Stock and remaining units come from the shared server
 * visit, so every player sees the same shelf; coins and the potion itself live in the
 * player's own save.
 */
export function MerchantShop({ state, mutate, merchant, onClose }: { state: GameState; mutate: Mutate; merchant: LiveMerchant; onClose: () => void }) {
  const buy = useServerFn(buyFromTraveller);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);
  const [sold, setSold] = useState<Record<string, number>>({});
  const [now, setNow] = useState(() => Date.now());
  const deadline = useRef(Date.now() + merchant.closesInMs);

  // A new visit restarts the countdown and clears the optimistic stock overrides.
  useEffect(() => {
    deadline.current = Date.now() + merchant.closesInMs;
    setSold({});
    setNote(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [merchant.seq]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const remaining = Math.max(0, deadline.current - now);
  const stockOf = (offer: MerchantOffer) => Math.max(0, (sold[offer.potion] ?? offer.stock));

  const onBuy = async (offer: MerchantOffer) => {
    const blocker = buyBlocker({ ...offer, stock: stockOf(offer) }, state.coins);
    if (blocker) {
      setNote({ text: blocker, bad: true });
      return;
    }
    setBusy(offer.potion);
    try {
      const result = await buy({ data: { potion: offer.potion } });
      if (!result.ok) {
        setNote({ text: result.error, bad: true });
        return;
      }
      if (state.coins < result.price) {
        setNote({ text: "Not enough coins.", bad: true });
        return;
      }
      // Coins out of the player's save, potion into the normal inventory.
      mutate((s) => buyMerchantPotion(s, result.potion, result.price) ?? s);
      setSold((m) => ({ ...m, [result.potion]: result.stock }));
      setNote({ text: `Bought ${POTIONS[result.potion].name}!`, bad: false });
    } catch {
      setNote({ text: "Could not reach the traveller. Try again.", bad: true });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-sm font-bold">
        <span className={remaining > 30_000 ? "text-panel-muted" : "text-destructive"}>Leaves in {mmss(remaining)}</span>
        <span className="text-stat-coin">Your coins: {fmt(state.coins)}</span>
      </div>
      {note && <p className={`text-sm font-bold ${note.bad ? "text-destructive" : "text-stat-coin"}`}>{note.text}</p>}
      {merchant.offers.length === 0 && <p className="text-sm text-panel-muted">The traveller is packing up...</p>}
      {merchant.offers.map((offer) => {
        const stock = stockOf(offer);
        const blocker = buyBlocker({ ...offer, stock }, state.coins);
        const Icon = ICONS[POTIONS[offer.potion].icon];
        const tone = POTION_TONE[offer.potion];
        return (
          <div key={offer.potion} className="panel flex items-center gap-3 p-2">
            <Icon className={`h-8 w-8 shrink-0 ${tone}`} strokeWidth={2.2} />
            <div className="min-w-0 flex-1">
              <p className={`truncate text-sm font-bold ${tone}`}>{POTIONS[offer.potion].name}</p>
              <p className="text-xs text-panel-muted">{merchantBlurb(offer.potion)}</p>
              <p className="text-xs font-bold text-panel-muted">
                {offer.rarity} · {stock > 0 ? `${stock} left` : "sold out"}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="text-sm font-bold text-stat-coin">{fmt(offer.price)}</span>
              <button
                type="button"
                disabled={!!blocker || busy === offer.potion}
                onClick={() => void onBuy(offer)}
                className="panel panel-button h-8 px-3 text-xs font-bold disabled:opacity-50"
              >
                {busy === offer.potion ? "..." : (blocker ?? "BUY")}
              </button>
            </div>
          </div>
        );
      })}
      <button type="button" onClick={onClose} className="panel panel-button h-8 text-sm font-bold">
        Leave
      </button>
    </div>
  );
}
