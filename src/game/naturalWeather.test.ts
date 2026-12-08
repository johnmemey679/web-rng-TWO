import { describe, expect, it } from "vitest";
import { EMPTY_SERVER, liveServer } from "./server";
import { CALM_CHANCE, rotateWeather } from "./store.server";
import { NATURAL_WEATHERS, WEATHER_BY_ID, naturalDuration, pickNaturalWeather, rollTrait, weatherLuck } from "./weather";

const base = () => ({ ...EMPTY_SERVER, gifts: [] });

describe("natural biomes", () => {
  it("every natural biome leaves a mutation and can be picked", () => {
    expect(NATURAL_WEATHERS.length).toBeGreaterThanOrEqual(8);
    for (const w of NATURAL_WEATHERS) {
      expect(w.trait.mutation).toBe(true);
      expect(w.trait.coinMult).toBe(1);
      expect(w.weight ?? 0).toBeGreaterThan(0);
      expect(w.chance).toBeGreaterThan(0);
      expect(WEATHER_BY_ID[w.id]).toBe(w);
    }
  });

  it("rain gives the Rain mutation", () => {
    const rain = WEATHER_BY_ID["rain"]!;
    expect(rain.trait.id).toBe("rain");
    expect(rollTrait("rain", () => rain.chance - 0.01)?.name).toBe("Rain");
    expect(rollTrait("rain", () => rain.chance)).toBeNull();
  });

  it("a thunderstorm gives a little luck and the Rain mutation", () => {
    const t = WEATHER_BY_ID["thunderstorm"]!;
    expect(t.trait.id).toBe("rain");
    expect(weatherLuck("thunderstorm")).toBeGreaterThan(1);
    expect(weatherLuck("thunderstorm")).toBeLessThan(2);
    expect(weatherLuck("rain")).toBe(1);
    expect(liveServer({ ...base(), weather: "thunderstorm", weatherUntil: 2_000 }, 1_000).luck).toBe(t.luck);
    expect(liveServer({ ...base(), weather: "thunderstorm", weatherUntil: 2_000 }, 3_000).luck).toBe(1);
  });

  it("an admin luck boost stacks with weather luck", () => {
    const s = { ...base(), luckMult: 2, luckUntil: 2_000, weather: "heatwave", weatherUntil: 2_000 };
    expect(liveServer(s, 1_000).luck).toBeCloseTo(2 * weatherLuck("heatwave"));
  });

  it("calm weather adds no luck", () => {
    expect(weatherLuck(null)).toBe(1);
    expect(liveServer(base(), 1_000).luck).toBe(1);
  });

  it("starts a biome by itself when nothing is active", () => {
    const started = rotateWeather(base(), 1_000, () => 0.9);
    expect(started.weather).not.toBeNull();
    expect(started.weatherPinned).toBe(false);
    expect(started.weatherSeq).toBe(1);
    expect(started.weatherUntil).toBeGreaterThan(1_000);
  });

  it("sometimes leaves a calm gap between biomes", () => {
    const calm = rotateWeather(base(), 1_000, () => CALM_CHANCE - 0.01);
    expect(calm.weather).toBeNull();
    expect(calm.weatherUntil).toBeGreaterThan(1_000);
  });

  it("keeps an active biome and waits out a calm gap", () => {
    const active = { ...base(), weather: "rain", weatherUntil: 5_000 };
    expect(rotateWeather(active, 1_000, () => 0.9)).toBe(active);
    const gap = { ...base(), weatherUntil: 5_000 };
    expect(rotateWeather(gap, 1_000, () => 0.9)).toBe(gap);
  });

  it("replaces an expired biome, and stops rotating when auto is off", () => {
    const expired = { ...base(), weather: "rain", weatherUntil: 500 };
    const next = rotateWeather(expired, 1_000, () => 0.9);
    expect(next.weather).not.toBeNull();
    expect(next.weather).not.toBe("rain");
    expect(next.weatherSeq).toBe(1);
    const off = { ...base(), weatherAuto: false };
    const cleared = rotateWeather(off, 1_000, () => 0.9);
    expect(cleared.weather).toBeNull();
    expect(cleared.weatherUntil).toBeNull();
  });

  it("picks a weighted biome and a duration inside its range", () => {
    expect(pickNaturalWeather(() => 0).id).toBe(NATURAL_WEATHERS[0]!.id);
    expect(pickNaturalWeather(() => 0.999).id).toBe(NATURAL_WEATHERS[NATURAL_WEATHERS.length - 1]!.id);
    const w = NATURAL_WEATHERS[0]!;
    for (const r of [0, 0.5, 0.999]) {
      const ms = naturalDuration(w, () => r);
      expect(ms).toBeGreaterThanOrEqual(w.minMs!);
      expect(ms).toBeLessThanOrEqual(w.maxMs!);
    }
  });
});
