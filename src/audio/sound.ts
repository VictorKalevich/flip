// Звуки синтезируются Web Audio — без файлов (research R4). Контекст создаётся при первом звуке, то есть
// внутри нажатия: iOS разрешает звук только после жеста пользователя. При выключенном «Звуке» функция
// не вызывается и контекст не создаётся.

export type SoundName = 'flip' | 'match' | 'miss' | 'win';

let ctx: AudioContext | null = null;

function context(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  ctx ??= new AudioContext();
  // iOS приостанавливает контекст при сворачивании («suspended»/«interrupted»).
  if (ctx.state !== 'running') void ctx.resume().catch(() => undefined);
  return ctx;
}

interface Tone {
  type: OscillatorType;
  from: number;
  to?: number;
  at: number;
  dur: number;
  gain: number;
}

function tone(c: AudioContext, { type, from, to, at, dur, gain }: Tone): void {
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const env = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const C6 = 1046.5;
const E6 = 1318.51;

export function playSound(name: SoundName): void {
  const c = context();
  if (!c) return;
  switch (name) {
    case 'flip':
      tone(c, { type: 'triangle', from: 760, to: 520, at: 0, dur: 0.07, gain: 0.12 });
      break;
    case 'match':
      tone(c, { type: 'sine', from: C6, at: 0, dur: 0.14, gain: 0.16 });
      tone(c, { type: 'sine', from: E6, at: 0.1, dur: 0.24, gain: 0.16 });
      break;
    case 'miss':
      tone(c, { type: 'sine', from: 240, to: 160, at: 0, dur: 0.18, gain: 0.16 });
      break;
    case 'win':
      [C5, E5, G5, C6].forEach((f, i) =>
        tone(c, { type: 'triangle', from: f, at: i * 0.11, dur: i === 3 ? 0.45 : 0.16, gain: 0.14 }),
      );
      break;
  }
}
