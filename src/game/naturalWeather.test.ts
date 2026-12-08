import { describe, expect, it } from "vitest";
import { EMPTY_SERVER, liveServer } from "./server";
import { FIRST_GAP_MAX_MS, FIRST_GAP_MIN_MS, GAP_MAX_MS, GAP_MIN_MS, rotateWeather } from "./store.server";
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

  it("waits a calm stretch before the first biome on a fresh server", () => {
    const waiting = rotateWeather(base(), 1_000, () => 0.5);
    expect(waiting.weather).toBeNull();
    expect(waiting.weatherUntil).toBeNull();
    expect(waiting.weatherNextAt).not.toBeNull();
    const wait = waiting.weatherNextAt! - 1_000;
    expect(wait).toBeGreaterThanOrEqual(FIRST_GAP_MIN_MS);
    expect(wait).toBeLessThanOrEqual(FIRST_GAP_MAX_MS);
  });

  it("goes calm for about ten minutes after a biome ends instead of chaining another", () => {
    const ended = { ...base(), weather: "rain", weatherUntil: 500, weatherSeq: 4 };
    const calm = rotateWeather(ended, 1_000, () => 0.5);
    expect(calm.weather).toBeNull();
    expect(calm.weatherUntil).toBeNull();
    const wait = calm.weatherNextAt! - 1_000;
    expect(wait).toBeGreaterThanOrEqual(GAP_MIN_MS);
    expect(wait).toBeLessThanOrEqual(GAP_MAX_MS);
    expect(wait).toBeGreaterThan(8 * 60_000);
  });

  it("stays calm until the scheduled time, then starts one biome", () => {
    const waiting = { ...base(), weatherNextAt: 5_000, weatherSeq: 2 };
    expect(rotateWeather(waiting, 1_000, () => 0.5)).toBe(waiting);
    const due = rotateWeather(waiting, 5_001, () => 0.5);
    expect(due.weather).not.toBeNull();
    expect(due.weatherNextAt).toBeNull();
    expect(due.weatherUntil!).toBeGreaterThan(5_001);
    expect(due.weatherSeq).toBe(3);
  });

  it("keeps an active biome", () => {
    const active = { ...base(), weather: "rain", weatherUntil: 5_000, weatherSeq: 1 };
    expect(rotateWeather(active, 1_000, () => 0.5)).toBe(active);
  });

  it("stops rotating when auto is off", () => {
    const off = { ...base(), weatherAuto: false, weather: "rain", weatherUntil: 500, weatherNextAt: 9_000 };
    const cleared = rotateWeather(off, 1_000, () => 0.5);
    expect(cleared.weather).toBeNull();
    expect(cleared.weatherUntil).toBeNull();
    expect(cleared.weatherNextAt).toBeNull();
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
