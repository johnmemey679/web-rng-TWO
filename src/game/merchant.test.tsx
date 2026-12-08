import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SideMenu } from "@/components/game/Hud";
import { EMPTY_SERVER, liveServer } from "./server";
import { buyMerchantPotion, initialState, POTIONS } from "./engine";
import {
  HEAVENLY_STOCK_CHANCE,
  MERCHANT_CATALOGUE,
  MERCHANT_MAX_OFFERS,
  MERCHANT_VISIT_MS,
  buyBlocker,
  merchantGap,
  purchase,
  rollMerchantStock,
  rotateMerchantVisit,
  type MerchantVisit,
} from "./merchant";

const rngOf = (values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

const openVisit = (over: Partial<MerchantVisit> = {}): MerchantVisit => ({
  seq: 1,
  until: 2_000,
  nextAt: 1_000,
  offers: [{ potion: "luck", price: 400, stock: 2, rarity: "common" }],
  ...over,
});

describe("merchant stock", () => {
  it("always stocks at least one common potion and never more than the shelf limit", () => {
    for (const r of [0, 0.25, 0.5, 0.75, 0.99]) {
      const offers = rollMerchantStock(() => r);
      expect(offers.length).toBeGreaterThan(0);
      expect(offers.length).toBeLessThanOrEqual(MERCHANT_MAX_OFFERS);
      expect(offers.some((o) => o.rarity === "common")).toBe(true);
      expect(new Set(offers.map((o) => o.potion)).size).toBe(offers.length);
      for (const offer of offers) {
        const entry = MERCHANT_CATALOGUE.find((e) => e.potion === offer.potion)!;
        expect(offer.price).toBe(entry.price);
        expect(offer.rarity).toBe(entry.rarity);
        expect(offer.stock).toBeGreaterThanOrEqual(entry.stock[0]);
        expect(offer.stock).toBeLessThanOrEqual(entry.stock[1]);
      }
    }
  });

  it("keeps the Heavenly potion extremely rare in stock", () => {
    let visits = 0;
    for (let i = 0; i < 1000; i++) {
      if (rollMerchantStock().some((o) => o.potion === "heavenly")) visits++;
    }
    expect(visits).toBeLessThan(50);
    expect(HEAVENLY_STOCK_CHANCE).toBeLessThanOrEqual(0.01);
  });

  it("never crowds a rare Heavenly roll off a full shelf", () => {
    const offers = rollMerchantStock(() => 0);
    expect(offers).toHaveLength(MERCHANT_MAX_OFFERS);
    expect(offers[0]!.potion).toBe("heavenly");
    expect(offers[0]!.stock).toBe(1);
  });
});

describe("merchant visits", () => {
  it("schedules the first appearance, then opens for two minutes", () => {
    const scheduled = rotateMerchantVisit(null, 0, () => 0.5);
    expect(scheduled).not.toBeNull();
    expect(scheduled!.until).toBe(0);
    expect(scheduled!.offers).toHaveLength(0);
    // The very first visit is sooner than the regular ~50 minute wander.
    expect(scheduled!.nextAt).toBe(merchantGap(() => 0.5, true));

    const opened = rotateMerchantVisit(scheduled, scheduled!.nextAt, () => 0.5);
    expect(opened!.seq).toBe(1);
    expect(opened!.until).toBe(scheduled!.nextAt + MERCHANT_VISIT_MS);
    expect(MERCHANT_VISIT_MS).toBe(2 * 60_000);
    expect(opened!.offers.length).toBeGreaterThan(0);
  });

  it("opens a visit once its scheduled time arrives", () => {
    const waiting = rotateMerchantVisit(null, 0, () => 0);
    const due = waiting!.nextAt;
    expect(rotateMerchantVisit(waiting, due - 1, () => 0)).toBe(waiting);
    const opened = rotateMerchantVisit(waiting, due, () => 0);
    expect(opened!.seq).toBe(waiting!.seq + 1);
    expect(opened!.until).toBe(due + MERCHANT_VISIT_MS);
    expect(opened!.offers.length).toBeGreaterThan(0);
  });

  it("closes when the timer runs out and schedules the next wander", () => {
    const visit = openVisit();
    expect(rotateMerchantVisit(visit, 1_999, () => 0)).toBe(visit);
    const closed = rotateMerchantVisit(visit, 2_000, () => 0.5);
    expect(closed!.offers).toHaveLength(0);
    expect(closed!.until).toBe(0);
    expect(closed!.nextAt).toBe(2_000 + merchantGap(() => 0.5));
    expect(merchantGap(() => 0.5)).toBeGreaterThanOrEqual(45 * 60_000);
    expect(merchantGap(() => 0.5)).toBeLessThanOrEqual(55 * 60_000);
  });
});

describe("buying from the traveller", () => {
  it("takes one unit off the shared shelf", () => {
    const result = purchase(openVisit(), "luck", 1_000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.price).toBe(400);
    expect(result.stock).toBe(1);
    expect(result.visit.offers[0]!.stock).toBe(1);
  });

  it("refuses a sold out, unknown or expired purchase", () => {
    expect(purchase(openVisit({ offers: [{ potion: "luck", price: 400, stock: 0, rarity: "common" }] }), "luck", 1_000)).toMatchObject({
      ok: false,
      error: "Sold out!",
    });
    expect(purchase(openVisit(), "oblivion", 1_000)).toMatchObject({ ok: false });
    expect(purchase(openVisit(), "luck", 2_000)).toMatchObject({ ok: false });
    expect(purchase(null, "luck", 1_000)).toMatchObject({ ok: false });
  });

  it("blocks the button when the player is short on coins", () => {
    const offer = openVisit().offers[0]!;
    expect(buyBlocker(offer, 399)).toBe("Not enough coins");
    expect(buyBlocker(offer, 400)).toBeNull();
    expect(buyBlocker({ ...offer, stock: 0 }, 10_000)).toBe("Sold out");
  });
});

describe("buying with the player's own save", () => {
  it("deducts coins and adds the potion to the existing inventory", () => {
    const start = { ...initialState(), coins: 1_000 };
    const next = buyMerchantPotion(start, "fortune", 12_000)!;
    expect(next).toBeNull();
    const bought = buyMerchantPotion(start, "fortune", 400)!;
    expect(bought.coins).toBe(600);
    expect(bought.potions.fortune).toBe(start.potions.fortune + 1);
    expect(POTIONS.fortune.durationMs).toBe(180_000);
  });

  it("rejects a purchase the player cannot afford", () => {
    const poor = { ...initialState(), coins: 399 };
    expect(buyMerchantPotion(poor, "luck", 400)).toBeNull();
  });
});

describe("shared live state", () => {
  it("publishes the same stock and countdown to every player", () => {
    const visit = openVisit();
    const live = liveServer({ ...EMPTY_SERVER, merchant: visit }, 1_000).merchant;
    expect(live.open).toBe(true);
    expect(live.closesInMs).toBe(1_000);
    expect(live.offers).toEqual(visit.offers);

    const after = liveServer({ ...EMPTY_SERVER, merchant: visit }, 2_000).merchant;
    expect(after.open).toBe(false);
    expect(after.offers).toHaveLength(0);
  });
});

describe("sidebar button", () => {
  it("only shows the traveller button while the shop is open", () => {
    const closed = renderToStaticMarkup(<SideMenu onOpen={() => {}} potionCount={0} />);
    expect(closed).not.toContain("Mystery Traveller");
    const open = renderToStaticMarkup(<SideMenu onOpen={() => {}} potionCount={0} merchantOpen />);
    expect(open).toContain("Mystery Traveller");
    expect(open).toContain("aria-label=\"Mystery Traveller\"");
  });
});
