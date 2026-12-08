import { AURAS } from "./auras";
import { POTIONS, usedSlots, type GameState, type PotionKind } from "./engine";

export type GiftReward =
  | { kind: "coins"; amount: number }
  | { kind: "aura"; auraId: string }
  | { kind: "potion"; potion: PotionKind; amount: number };
export type GiftEvent = GiftReward & { id: string; at: number };

export function validGift(value: unknown): GiftReward | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const amount = Number(v["amount"]);
  if (v["kind"] === "coins" && Number.isInteger(amount) && amount >= 1 && amount <= 10_000_000) return { kind: "coins", amount };
  if (v["kind"] === "aura" && AURAS.some((a) => a.id === v["auraId"])) return { kind: "aura", auraId: String(v["auraId"]) };
  if (v["kind"] === "potion" && typeof v["potion"] === "string" && Object.hasOwn(POTIONS, v["potion"]) && Number.isInteger(amount) && amount >= 1 && amount <= 100) return { kind: "potion", potion: v["potion"] as PotionKind, amount };
  return null;
}

export function readGifts(value: unknown): GiftEvent[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v: unknown) => {
    const reward = validGift(v);
    if (!reward || !v || typeof v !== "object") return [];
    const e = v as Record<string, unknown>;
    return typeof e["id"] === "string" && typeof e["at"] === "number" ? [{ ...reward, id: e["id"], at: e["at"] }] : [];
  });
}

/** Only players already online receive gifts; saved IDs prevent replay after reload. */
export function receiveGift(s: GameState, event: GiftEvent, joinedAt: number): GameState {
  if (event.at < joinedAt || s.receivedGifts.includes(event.id)) return s;
  const next = { ...s, receivedGifts: [...s.receivedGifts.slice(-99), event.id] };
  if (event.kind === "coins") return { ...next, coins: s.coins + event.amount };
  if (event.kind === "potion") return { ...next, potions: { ...s.potions, [event.potion]: s.potions[event.potion] + event.amount } };
  const storage = { ...s.storage, [event.auraId]: (s.storage[event.auraId] ?? 0) + 1 };
  return { ...next, storage, maxSlots: Math.max(s.maxSlots, usedSlots({ ...s, storage })), discovered: s.discovered.includes(event.auraId) ? s.discovered : [...s.discovered, event.auraId] };
}

export function giftLabel(event: GiftReward): string {
  if (event.kind === "coins") return `${event.amount.toLocaleString("en-US")} coins`;
  if (event.kind === "potion") return `${event.amount} ${POTIONS[event.potion].name}${event.amount === 1 ? "" : "s"}`;
  return AURAS.find((a) => a.id === event.auraId)?.name ?? "aura";
}