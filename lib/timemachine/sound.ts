/**
 * 1998 레트로 사운드 (Web Audio API). 기본은 꺼짐이고 `[S]`로 켠다.
 *
 * 1998년 단말기·모뎀·도트 프린터를 흉내 낸 짧은 소리만 낸다. 모든 호출은 실패해도 조용히
 * 넘어간다(오디오 장치가 없는 환경, 사용자 제스처 전 호출 등). 소리는 화면 밖 효과가 아니므로
 * 어디에서 실패해도 화면은 그대로다.
 */
export type SoundCue = 'click' | 'beep' | 'modem' | 'water' | 'gap';

let audio: AudioContext | null = null;

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audio) audio = new Ctor();
  return audio;
}

interface ToneOptions {
  freq: number;
  at?: number;
  dur?: number;
  type?: OscillatorType;
  gain?: number;
  slideTo?: number;
}

function tone(ctx: AudioContext, o: ToneOptions): void {
  const t0 = ctx.currentTime + (o.at ?? 0);
  const dur = o.dur ?? 0.05;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = o.type ?? 'square';
  osc.frequency.setValueAtTime(o.freq, t0);
  if (o.slideTo) osc.frequency.linearRampToValueAtTime(o.slideTo, t0 + dur);
  // 1998 스피커를 흉내 내 딱 끊는 엔벨로프(클릭 노이즈를 남기지 않을 만큼만).
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(o.gain ?? 0.05, t0 + 0.004);
  amp.gain.setValueAtTime(o.gain ?? 0.05, t0 + dur * 0.6);
  amp.gain.linearRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** 소리 하나를 낸다. 실패하면 조용히 넘어간다. */
export async function playCue(cue: SoundCue): Promise<void> {
  try {
    const ctx = context();
    if (!ctx) return;
    if (ctx.state === 'suspended') await ctx.resume();
    switch (cue) {
      case 'click':
        tone(ctx, { freq: 1500, dur: 0.02, gain: 0.03 });
        break;
      case 'beep':
        tone(ctx, { freq: 880, dur: 0.05, gain: 0.045 });
        tone(ctx, { freq: 1320, at: 0.06, dur: 0.05, gain: 0.04 });
        break;
      case 'water':
        tone(ctx, { freq: 380, slideTo: 960, dur: 0.16, type: 'triangle', gain: 0.05 });
        break;
      case 'gap':
        tone(ctx, { freq: 220, dur: 0.08, gain: 0.05 });
        tone(ctx, { freq: 196, at: 0.1, dur: 0.09, gain: 0.05 });
        break;
      case 'modem':
        // ATDT · 핸드셰이크를 짧게 흉내 낸다(0.4초 안쪽).
        tone(ctx, { freq: 1070, dur: 0.12, gain: 0.035 });
        tone(ctx, { freq: 1270, at: 0.13, dur: 0.12, gain: 0.03 });
        tone(ctx, { freq: 2225, at: 0.27, dur: 0.07, gain: 0.02 });
        break;
    }
  } catch {
    /* 오디오가 없어도 화면은 그대로 둔다 */
  }
}
