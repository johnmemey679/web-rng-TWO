import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PotionsMenu } from "./Menus";
import { POTION_ORDER, POTIONS, initialState } from "@/game/engine";

const mutate = () => {};

describe("potion inventory rendering", () => {
  it("shows the empty state and hides every potion when all counts are zero", () => {
    const html = renderToStaticMarkup(<PotionsMenu state={initialState()} mutate={mutate} />);
    expect(html).toContain("No potions yet");
    for (const kind of POTION_ORDER) {
      expect(html).not.toContain(POTIONS[kind].name);
      expect(html).not.toContain("Owned:");
    }
  });

  it("lists only the potions the player owns, with their counts", () => {
    const base = initialState();
    const state = { ...base, potions: { ...base.potions, luck3: 2, heavenly: 1 } };
    const html = renderToStaticMarkup(<PotionsMenu state={state} mutate={mutate} />);
    expect(html).toContain("Lucky III Potion");
    expect(html).toContain("Heavenly Potion");
    expect(html).toContain("Owned: 2");
    expect(html).toContain("Owned: 1");
    expect(html).not.toContain("No potions yet");
    // Zero-count potions stay hidden even while others are listed.
    expect(html).not.toContain(POTIONS.luck.name);
    expect(html).not.toContain(POTIONS.speed.name);
    expect(html).not.toContain(POTIONS.speed3.name);
    expect(html).not.toContain(POTIONS.oblivion.name);
  });

  it("shows a running timer for an active tier potion", () => {
    const base = initialState();
    const state = {
      ...base,
      potions: { ...base.potions, speed2: 1 },
      effects: { ...base.effects, speed2: 65_000 },
    };
    const html = renderToStaticMarkup(<PotionsMenu state={state} mutate={mutate} />);
    expect(html).toContain("Speed II Potion");
    expect(html).toContain("Active 1:05");
  });
});
