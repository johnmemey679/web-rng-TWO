import { afterEach, describe, expect, it, vi } from "vitest";
import { initialState, loadState, saveState, setSoundVolume } from "./engine";

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("cutscene sound settings", () => {
  it("keeps mute and volume after a reload", () => {
    saveState({ ...setSoundVolume(initialState(), 0.3), soundEnabled: false });
    expect(loadState().soundEnabled).toBe(false);
    expect(loadState().soundVolume).toBe(0.3);
  });

  it("loads old saves with safe sound defaults", () => {
    localStorage.setItem("aura-rng-save-v1", JSON.stringify({ coins: 123 }));
    expect(loadState().coins).toBe(123);
    expect(loadState().soundEnabled).toBe(true);
    expect(loadState().soundVolume).toBe(0.65);
  });

  it("allows silence and clamps volume to the slider range", () => {
    expect(setSoundVolume(initialState(), 0).soundVolume).toBe(0);
    expect(setSoundVolume(initialState(), -1).soundVolume).toBe(0);
    expect(setSoundVolume(initialState(), 3).soundVolume).toBe(1);
  });
});

describe("Infinity sound scheduling", () => {
  it("has a vacuum gap, one impact at the collision, and stops all sources on cleanup", async () => {
    const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
    const nodes: ReturnType<typeof node>[] = [];
    function node() {
      return { connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), frequency: param(), gain: param(), threshold: param(), ratio: param() };
    }
    const make = () => { const n = node(); nodes.push(n); return n; };
    const oscillators: ReturnType<typeof node>[] = [];
    const ctx = {
      state: "running", currentTime: 0, sampleRate: 100,
      destination: {}, createGain: make, createDynamicsCompressor: make,
      createOscillator: () => { const n = make(); oscillators.push(n); return n; },
      createBufferSource: make, createBiquadFilter: make,
      createBuffer: () => ({ getChannelData: () => new Float32Array(200) }),
    };
    vi.stubGlobal("window", { AudioContext: function () { return ctx; } });
    const audio = await import("./cutsceneAudio");
    audio.unlockCutsceneAudio();
    const stop = audio.playInfinityAudio(10_000, 0.65);
    expect(oscillators).toHaveLength(5);
    const red = oscillators[0];
    const bass = oscillators[2];
    if (!red || !bass) throw new Error("Missing charge or bass oscillator");
    expect(red.stop.mock.calls[0]?.[0]).toBeCloseTo(5.35);
    expect(bass.start.mock.calls[0]?.[0]).toBeCloseTo(5.53);
    expect(bass.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(38, 8.33);
    stop();
    expect(nodes.every((n) => n.disconnect.mock.calls.length === 1)).toBe(true);
    expect(oscillators.every((n) => n.stop.mock.calls.length === 2)).toBe(true);
    const before = nodes.length;
    audio.playInfinityAudio(10_000, 0);
    expect(nodes.length).toBe(before);
  });
});