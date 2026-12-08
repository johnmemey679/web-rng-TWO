/** Browser-only synthesis; the context is unlocked by a real roll gesture. */
let context: AudioContext | null = null;

export function unlockCutsceneAudio(): void {
  if (typeof window === "undefined" || !window.AudioContext) return;
  try {
    context ??= new window.AudioContext();
    if (context.state === "suspended") void context.resume().catch(() => {});
  } catch { /* Audio is optional on unsupported devices. */ }
}

export function playInfinityAudio(durationMs: number, volume: number): () => void {
  const ctx = context;
  if (!ctx || ctx.state !== "running" || volume <= 0) return () => {};
  const start = ctx.currentTime + 0.03;
  const duration = durationMs / 1000;
  const impact = start + duration * 0.55;
  const silence = impact - 0.18;
  const master = ctx.createGain();
  master.gain.value = Math.min(1, volume) * 0.55;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.ratio.value = 8;
  master.connect(compressor);
  compressor.connect(ctx.destination);
  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [master, compressor];

  function tone(from: number, to: number, at: number, length: number, gain: number, type: OscillatorType = "sine") {
    const osc = ctx?.createOscillator();
    const envelope = ctx?.createGain();
    if (!osc || !envelope) return;
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    envelope.gain.setValueAtTime(0.001, at);
    envelope.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.08, length * 0.15));
    envelope.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(envelope); envelope.connect(master);
    osc.start(at); osc.stop(at + length);
    sources.push(osc); nodes.push(osc, envelope);
  }

  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function noise(at: number, length: number, gain: number, cutoff: number) {
    const source = ctx?.createBufferSource();
    const filter = ctx?.createBiquadFilter();
    const envelope = ctx?.createGain();
    if (!source || !filter || !envelope) return;
    source.buffer = buffer; source.loop = true;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, at);
    filter.frequency.exponentialRampToValueAtTime(65, at + length);
    envelope.gain.setValueAtTime(gain, at);
    envelope.gain.exponentialRampToValueAtTime(0.001, at + length);
    source.connect(filter); filter.connect(envelope); envelope.connect(master);
    source.start(at); source.stop(at + length);
    sources.push(source); nodes.push(source, filter, envelope);
  }

  // Two rising resonances, accelerating electric snaps, then a vacuum gap.
  tone(65, 185, start, silence - start, 0.22, "triangle");
  tone(190, 850, start + 0.2, silence - start - 0.2, 0.12, "sine");
  for (let t = 0.45; start + t < silence - 0.07; t += Math.max(0.09, 0.38 - t * 0.05)) {
    noise(start + t, 0.045, 0.07, 6500);
  }
  // A single layered impact, rather than repeated booms.
  tone(115, 38, impact, 2.8, 0.85);
  tone(520, 55, impact, 1.4, 0.22, "triangle");
  noise(impact, 1.8, 0.6, 9500);
  noise(impact + 0.12, Math.min(3.8, duration * 0.4), 0.24, 550);
  tone(240, 85, impact + 0.1, 3.5, 0.08);

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    for (const source of sources) { try { source.stop(); } catch { /* Already ended. */ } }
    for (const node of nodes) node.disconnect();
  };
}

/** A low domain drone, the shrine's impact, then accelerating metallic slashes. */
export function playCurseAudio(durationMs: number, volume: number): () => void {
  const ctx = context;
  if (!ctx || ctx.state !== "running" || volume <= 0) return () => {};
  const start = ctx.currentTime + 0.03;
  const duration = durationMs / 1000;
  const shrineHit = start + duration * 0.25;
  const slashStart = start + duration * 0.34;
  const finalHit = start + duration * 0.95;
  const master = ctx.createGain();
  master.gain.value = Math.min(1, volume) * 0.5;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -20;
  compressor.ratio.value = 10;
  master.connect(compressor);
  compressor.connect(ctx.destination);
  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [master, compressor];

  function tone(from: number, to: number, at: number, length: number, gain: number, type: OscillatorType = "sine") {
    const osc = ctx?.createOscillator();
    const envelope = ctx?.createGain();
    if (!osc || !envelope) return;
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    envelope.gain.setValueAtTime(0.001, at);
    envelope.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.04, length * 0.15));
    envelope.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(envelope); envelope.connect(master);
    osc.start(at); osc.stop(at + length);
    sources.push(osc); nodes.push(osc, envelope);
  }

  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function noise(at: number, length: number, gain: number, frequency: number, type: BiquadFilterType = "bandpass") {
    const source = ctx?.createBufferSource();
    const filter = ctx?.createBiquadFilter();
    const envelope = ctx?.createGain();
    if (!source || !filter || !envelope) return;
    source.buffer = buffer; source.loop = true;
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, frequency * 0.25), at + length);
    envelope.gain.setValueAtTime(gain, at);
    envelope.gain.exponentialRampToValueAtTime(0.001, at + length);
    source.connect(filter); filter.connect(envelope); envelope.connect(master);
    source.start(at); source.stop(at + length);
    sources.push(source); nodes.push(source, filter, envelope);
  }

  tone(52, 31, start, finalHit - start, 0.22, "sawtooth");
  tone(104, 62, start, finalHit - start, 0.08, "triangle");
  tone(170, 42, shrineHit, 1.8, 0.4);
  noise(shrineHit, 1.3, 0.38, 800, "lowpass");
  let index = 0;
  for (let at = slashStart; at < finalHit - 0.08; index++) {
    noise(at, 0.055, 0.13, 6800 + (index % 4) * 700);
    if (index % 4 === 0) tone(1500, 160, at, 0.09, 0.055, "sawtooth");
    at += Math.max(0.075, 0.25 - index * 0.004);
  }
  tone(105, 30, finalHit, 1.1, 0.6);
  noise(finalHit, 0.5, 0.5, 9000);

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    for (const source of sources) { try { source.stop(); } catch { /* Already ended. */ } }
    for (const node of nodes) node.disconnect();
  };
}