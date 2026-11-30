import { MODEM_SEGMENTS, type ModemSegment } from '@/lib/terminal/modem';

/** 대역 통과 필터를 거친 잡음은 같은 gain에서 사인파보다 훨씬 작게 들려서 올려 준다. */
const NOISE_BOOST = 4;

function noiseBuffer(ctx: AudioContext): AudioBuffer {
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

/**
 * 모뎀 접속음 재생(lib/terminal/modem.ts의 악보). 전화 회선처럼 300~3400 Hz 밖은 잘라서 낸다.
 * 돌려준 함수를 부르면 바로 멈춘다. 실패하면 조용히 넘어가므로 화면 쪽은 소리가 나는지 몰라도 된다.
 */
export function playModem(ctx: AudioContext, segments: readonly ModemSegment[] = MODEM_SEGMENTS): () => void {
  const t0 = ctx.currentTime + 0.05;
  const nodes: AudioScheduledSourceNode[] = [];

  // 전화 회선의 대역: 높은 쪽과 낮은 쪽을 잘라 작은 스피커 소리로 만든다.
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 300;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 3400;
  const master = ctx.createGain();
  master.gain.value = 1;
  master.connect(hp).connect(lp).connect(ctx.destination);

  const noise = noiseBuffer(ctx);

  const envelope = (at: number, dur: number, gain: number): GainNode => {
    const g = ctx.createGain();
    const start = t0 + at / 1000;
    const end = start + dur / 1000;
    const ramp = Math.min(0.012, (end - start) / 3);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gain, start + ramp);
    g.gain.setValueAtTime(gain, end - ramp);
    g.gain.linearRampToValueAtTime(0.0001, end);
    g.connect(master);
    return g;
  };

  const schedule = (seg: ModemSegment) => {
    if (seg.kind === 'tone') {
      const env = envelope(seg.at, seg.dur, seg.gain / Math.sqrt(seg.freqs.length));
      const flip = ctx.createGain();
      flip.gain.value = 1;
      flip.connect(env);
      if (seg.flipEvery) {
        let sign = 1;
        for (let ms = seg.flipEvery; ms < seg.dur; ms += seg.flipEvery) {
          sign = -sign;
          flip.gain.setValueAtTime(sign, t0 + (seg.at + ms) / 1000);
        }
      }
      for (const f of seg.freqs) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        osc.connect(flip);
        osc.start(t0 + seg.at / 1000);
        osc.stop(t0 + (seg.at + seg.dur) / 1000 + 0.02);
        nodes.push(osc);
      }
    } else if (seg.kind === 'noise') {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = seg.center;
      bp.Q.value = seg.q;
      const env = envelope(seg.at, seg.dur, seg.gain * NOISE_BOOST);
      src.connect(bp).connect(env);
      src.start(t0 + seg.at / 1000);
      src.stop(t0 + (seg.at + seg.dur) / 1000 + 0.02);
      nodes.push(src);
    } else {
      // 릴레이 딸깍: 아주 짧은 넓은 대역 잡음
      const src = ctx.createBufferSource();
      src.buffer = noise;
      const env = envelope(seg.at, 12, seg.gain * NOISE_BOOST);
      src.connect(env);
      src.start(t0 + seg.at / 1000);
      src.stop(t0 + seg.at / 1000 + 0.02);
      nodes.push(src);
    }
  };

  for (const seg of segments) schedule(seg);

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    for (const n of nodes) {
      try {
        n.stop();
      } catch {
        /* 이미 끝난 소리 */
      }
    }
    master.disconnect();
  };
}
