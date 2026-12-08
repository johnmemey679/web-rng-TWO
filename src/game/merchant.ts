import type { PotionKind } from "./engine";

/**
 * The Mystery Traveller — a shared merchant that wanders in for a couple of minutes every
 * ~50 minutes with a random shelf of potions. The visit lives on the server so every player
 * sees the same stock and the same remaining units.
 */
export type MerchantRarity = "common" | "uncommon" | "rare" | "extremely rare";

export interface MerchantOffer {
  potion: PotionKind;
  price: number;
  /** Units left on the shelf for this visit. */
  stock: number;
  rarity: MerchantRarity;
}

export interface MerchantVisit {
  /** +1 for every appearance, so a client can tell one visit from the next. */
  seq: number;
  /** When the traveller packs up (0 while they are away). */
  until: number;
  /** When the next visit is due. */
  nextAt: number;
  offers: MerchantOffer[];
}

/** How long the shop stays open once the traveller appears. */
export const MERCHANT_VISIT_MS = 2 * 60_000;
/** Visits happen roughly every 50 minutes. */
export const MERCHANT_GAP_MIN_MS = 45 * 60_000;
export const MERCHANT_GAP_MAX_MS = 55 * 60_000;
/** The very first visit comes sooner so a fresh server is not quiet for an hour. */
export const MERCHANT_FIRST_GAP_MIN_MS = 60_000;
export const MERCHANT_FIRST_GAP_MAX_MS = 150_000;
/** Never more than four things on the shelf. */
export const MERCHANT_MAX_OFFERS = 4;
/** The Heavenly potion is in stock on roughly 1% of visits. */
export const HEAVENLY_STOCK_CHANCE = 0.01;

export interface MerchantEntry {
  potion: PotionKind;
  rarity: MerchantRarity;
  price: number;
  /** Inclusive stock range for a single visit. */
  stock: [number, number];
  /** Chance this entry is picked for a visit. */
  chance: number;
  blurb: string;
}

export const MERCHANT_CATALOGUE: MerchantEntry[] = [
  { potion: "luck", rarity: "common", price: 400, stock: [2, 4], chance: 0.5, blurb: "+100% luck for 1:30." },
  { potion: "speed", rarity: "common", price: 500, stock: [2, 4], chance: 0.5, blurb: "+50% roll speed for 1:30." },
  { potion: "luck2", rarity: "uncommon", price: 1_600, stock: [1, 3], chance: 0.32, blurb: "+200% luck for 2:00." },
  { potion: "fortune", rarity: "rare", price: 12_000, stock: [1, 2], chance: 0.14, blurb: "+500% luck for 3:00. Rare stock." },
  {
    potion: "heavenly",
    rarity: "extremely rare",
    price: 120_000,
    stock: [1, 1],
    chance: HEAVENLY_STOCK_CHANCE,
    blurb: "100,000× luck for your next roll. Almost never in stock.",
  },
];

export const MERCHANT_ENTRY_BY_POTION: Partial<Record<PotionKind, MerchantEntry>> = Object.fromEntries(
  MERCHANT_CATALOGUE.map((entry) => [entry.potion, entry]),
);

/** Time until the next appearance: ~50 minutes, or sooner for the first one. */
export function merchantGap(rng: () => number = Math.random, first = false): number {
  const min = first ? MERCHANT_FIRST_GAP_MIN_MS : MERCHANT_GAP_MIN_MS;
  const max = first ? MERCHANT_FIRST_GAP_MAX_MS : MERCHANT_GAP_MAX_MS;
  return Math.round(min + rng() * (max - min));
}

/** A random shelf: one common potion is always stocked, the rest is luck of the draw. */
export function rollMerchantStock(rng: () => number = Math.random): MerchantOffer[] {
  const offers: MerchantOffer[] = [];
  const add = (entry: MerchantEntry) => {
    if (offers.length >= MERCHANT_MAX_OFFERS) return;
    if (offers.some((o) => o.potion === entry.potion)) return;
    const [min, max] = entry.stock;
    offers.push({
      potion: entry.potion,
      price: entry.price,
      rarity: entry.rarity,
      stock: min + Math.round(rng() * (max - min)),
    });
  };

  const heavenly = MERCHANT_CATALOGUE.find((e) => e.rarity === "extremely rare");
  const cheapest = MERCHANT_CATALOGUE.find((e) => e.rarity === "common");

  // Checked first so a rare Heavenly roll is never crowded off a full shelf.
  if (heavenly && rng() < heavenly.chance) add(heavenly);
  if (cheapest) add(cheapest);
  for (const entry of MERCHANT_CATALOGUE) {
    if (entry === heavenly || entry === cheapest) continue;
    if (rng() < entry.chance) add(entry);
  }
  return offers;
}

/**
 * Advance a visit to `now`: open a new one when it is due and close it when the timer runs
 * out. Returns the same object when nothing changed so callers can skip a write.
 */
export function rotateMerchantVisit(
  visit: MerchantVisit | null,
  now: number,
  rng: () => number = Math.random,
): MerchantVisit | null {
  if (visit && now < visit.until) return visit;

  if (visit && visit.offers.length > 0) {
    // The traveller just packed up: schedule the next wander.
    return { ...visit, offers: [], until: 0, nextAt: now + merchantGap(rng) };
  }

  if (!visit) {
    // First run: nothing is scheduled yet, so book the first appearance.
    return { seq: 0, until: 0, nextAt: now + merchantGap(rng, true), offers: [] };
  }

  if (now < visit.nextAt) return visit;

  return {
    seq: visit.seq + 1,
    until: now + MERCHANT_VISIT_MS,
    nextAt: visit.nextAt,
    offers: rollMerchantStock(rng),
  };
}

export function merchantOpen(visit: MerchantVisit | null, now: number): boolean {
  return !!visit && visit.until > now && visit.offers.length > 0;
}

export interface MerchantPurchaseOk {
  ok: true;
  visit: MerchantVisit;
  potion: PotionKind;
  price: number;
  /** Units left after this purchase. */
  stock: number;
}

export interface MerchantPurchaseErr {
  ok: false;
  error: string;
}

export type MerchantPurchase = MerchantPurchaseOk | MerchantPurchaseErr;

/** Take one unit off the shelf. Stock is shared, so the last bottle goes to whoever is first. */
export function purchase(visit: MerchantVisit | null, potion: string, now: number): MerchantPurchase {
  if (!visit || visit.until <= now || visit.offers.length === 0) {
    return { ok: false, error: "The Mystery Traveller has already left." };
  }
  const index = visit.offers.findIndex((offer) => offer.potion === potion);
  if (index < 0) return { ok: false, error: "That potion is not in stock." };
  const offer = visit.offers[index];
  if (!offer) return { ok: false, error: "That potion is not in stock." };
  if (offer.stock <= 0) return { ok: false, error: "Sold out!" };

  const offers = visit.offers.map((o, i) => (i === index ? { ...o, stock: o.stock - 1 } : o));
  return { ok: true, visit: { ...visit, offers }, potion: offer.potion, price: offer.price, stock: offer.stock - 1 };
}

/** Why BUY is unavailable for this offer, or null when the player can afford it. */
export function buyBlocker(offer: MerchantOffer, coins: number): string | null {
  if (offer.stock <= 0) return "Sold out";
  if (coins < offer.price) return "Not enough coins";
  return null;
}

export function merchantBlurb(potion: PotionKind): string {
  return MERCHANT_ENTRY_BY_POTION[potion]?.blurb ?? "";
}
