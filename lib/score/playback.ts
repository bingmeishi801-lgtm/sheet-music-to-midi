import { useEffect, useRef, useState } from 'react';
import type { Reading } from './browser';
import { bpm } from './midi.mjs';

type Hand = 'both' | 'left' | 'right';

export function useScorePlayback(reading: Reading, onMeasure: (n: number) => void) {
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [hand, setHand] = useState<Hand>('both');
  const [failed, setFailed] = useState(false);
  const clock = useRef({ beat: 0, audioTime: 0, rate: bpm / 60, frame: 0, token: 0 });
  const audio = useRef<AudioContext | null>(null);
  const mix = useRef<GainNode | null>(null);
  const voices = useRef<Set<OscillatorNode>>(new Set());

  function stop() {
    ++clock.current.token;
    cancelAnimationFrame(clock.current.frame);
    for (const voice of voices.current) { try { voice.stop(); } catch { /* ended */ } }
    voices.current.clear();
  }
  useEffect(() => () => { stop(); void audio.current?.close().catch(() => {}); }, []);

  function locate(next: number) {
    setBeat(next);
    const measure = [...reading.measures].reverse().find(m => m.start <= next);
    if (measure) onMeasure(measure.number);
  }
  function position() {
    const ctx = audio.current;
    return !playing || !ctx ? beat : Math.min(reading.duration, clock.current.beat + Math.max(0, ctx.currentTime - clock.current.audioTime) * clock.current.rate);
  }
  async function start(from: number, tempo: number, part: Hand) {
    stop();
    const token = clock.current.token;
    setFailed(false);
    try {
      const ctx = audio.current ?? (audio.current = new AudioContext());
      await ctx.resume();
      if (token !== clock.current.token) return;
      if (!mix.current) {
        mix.current = ctx.createGain(); mix.current.gain.value = 0.28;
        const limiter = ctx.createDynamicsCompressor(); mix.current.connect(limiter); limiter.connect(ctx.destination);
      }
      const zero = ctx.currentTime + 0.025;
      const rate = bpm / 60 * tempo;
      Object.assign(clock.current, { beat: from, audioTime: zero, rate });
      for (const note of reading.notes) {
        if (part !== 'both' && part !== note.hand || note.start + note.duration <= from) continue;
        const begin = zero + (Math.max(from, note.start) - from) / rate;
        const end = zero + (note.start + note.duration - from) / rate;
        const voice = ctx.createOscillator(); const envelope = ctx.createGain();
        voice.type = 'triangle'; voice.frequency.value = 440 * 2 ** ((note.pitch - 69) / 12);
        envelope.gain.setValueAtTime(0.001, begin);
        envelope.gain.exponentialRampToValueAtTime(0.14, Math.min(begin + 0.012, end));
        envelope.gain.exponentialRampToValueAtTime(0.001, end + 0.05);
        voice.connect(envelope); envelope.connect(mix.current); voices.current.add(voice);
        voice.onended = () => { voices.current.delete(voice); voice.disconnect(); envelope.disconnect(); };
        voice.start(begin); voice.stop(end + 0.05);
      }
      setPlaying(true);
      function tick() {
        if (token !== clock.current.token) return;
        const next = from + Math.max(0, ctx.currentTime - zero) * rate;
        locate(Math.min(reading.duration, next));
        if (next >= reading.duration) { stop(); setPlaying(false); return; }
        clock.current.frame = requestAnimationFrame(tick);
      }
      tick();
    } catch {
      if (token === clock.current.token) { stop(); setPlaying(false); setFailed(true); }
    }
  }
  return {
    playing, beat, speed, hand, failed,
    toggle() {
      if (playing) { const at = position(); stop(); locate(at); setPlaying(false); }
      else void start(beat >= reading.duration ? 0 : beat, speed, hand);
    },
    seek(next: number) { locate(next); if (playing) void start(next, speed, hand); },
    setSpeed(next: number) { const at = position(); setSpeed(next); if (playing) void start(at, next, hand); },
    setHand(next: Hand) { const at = position(); setHand(next); if (playing) void start(at, speed, next); },
  };
}
