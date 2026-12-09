// Makes three light background tracks, synthesized here from nothing, so they carry no license:
//   public/music/calm.wav    slow, soft chords and the odd bell note. No drums.
//   public/music/lofi.wav    warm keys over a quiet, lazy beat.
//   public/music/bright.wav  a light, plucky pattern over soft chords and a gentle beat.
// Each one loops seamlessly and is evened out to the same loudness (-20 LUFS), like the tracks
// scripts/prep-music.mjs makes from your own songs, so a video's music volume means the same on all.
//   node scripts/make-music.mjs        (npm run starter runs it too)
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const SR = 48000;
const TARGET_LUFS = -20;
const out = path.join(process.cwd(), "public", "music");
const work = path.join(process.cwd(), ".cache", "make-music");
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(work, { recursive: true });

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const TAU = 2 * Math.PI;

// The same "random" every run, so the tracks come out identical each time.
const rng = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---- A small mixer: named buses (stereo), each with its own volume, filter and reverb send.

const makeBus = (n) => ({ L: new Float32Array(n), R: new Float32Array(n) });

// Adds a sound to a bus. `fn(t)` returns [left, right] for t seconds after `start`.
const add = (bus, start, seconds, fn) => {
  const a = Math.max(0, Math.round(start * SR));
  const b = Math.min(bus.L.length, Math.round((start + seconds) * SR));
  for (let i = a; i < b; i++) {
    const [l, r] = fn((i - a) / SR);
    bus.L[i] += l;
    bus.R[i] += r;
  }
};

const smooth = (x) => x * x * (3 - 2 * x);

// A soft pad note: a few gentle harmonics, a slightly different tuning left and right for width,
// a slow swell in and a long fade out.
const pad = (bus, m, start, hold, amp, attack = 1.2, release = 2.2) => {
  const fl = mtof(m - 0.06);
  const fr = mtof(m + 0.06);
  add(bus, start, hold + release, (t) => {
    const env = (t < attack ? smooth(t / attack) : 1) * (t > hold ? Math.exp(-(t - hold) * (4 / release)) : 1);
    let l = 0;
    let r = 0;
    for (let k = 1; k <= 5; k++) {
      const h = 1 / (k * k);
      l += h * Math.sin(TAU * fl * k * t);
      r += h * Math.sin(TAU * fr * k * t + k);
    }
    return [l * env * amp, r * env * amp];
  });
};

// An electric-piano-ish note: a sine with a soft bell on top, dying away.
const keys = (bus, m, start, amp, decay = 1.5, pan = 0) => {
  const f = mtof(m);
  add(bus, start, 3.2, (t) => {
    const env = Math.min(1, t / 0.004) * Math.exp(-t * decay);
    const v = Math.sin(TAU * f * t) + 0.22 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 3) + 0.05 * Math.sin(TAU * 7 * f * t) * Math.exp(-t * 14);
    const trem = 1 + 0.12 * Math.sin(TAU * 4.2 * t);
    return [v * env * amp * (1 - pan) * trem, v * env * amp * (1 + pan) * (2 - trem)];
  });
};

// A plucked note: bright at first, quickly softening.
const pluck = (bus, m, start, amp, pan = 0, decay = 5) => {
  const f = mtof(m);
  add(bus, start, 1.4, (t) => {
    const env = Math.min(1, t / 0.002) * Math.exp(-t * decay);
    let v = 0;
    for (let k = 1; k <= 6; k++) v += Math.sin(TAU * f * k * t) * Math.exp(-t * k * 2.2) / (k * k);
    return [v * env * amp * (1 - pan), v * env * amp * (1 + pan)];
  });
};

// A round bass note, with a touch of its octave so phone speakers can hear it.
const bass = (bus, m, start, hold, amp) => {
  const f = mtof(m);
  add(bus, start, hold + 0.25, (t) => {
    const env = Math.min(1, t / 0.02) * (t > hold ? Math.exp(-(t - hold) * 18) : 1);
    const v = Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * 2 * f * t);
    return [v * env * amp, v * env * amp];
  });
};

// Soft drums.
const kick = (bus, start, amp) => {
  let phase = 0;
  let last = 0;
  add(bus, start, 0.45, (t) => {
    const f = 46 + 80 * Math.exp(-t * 32);
    phase += TAU * f * (t - last);
    last = t;
    const v = Math.sin(phase) * Math.exp(-t * 9) * Math.min(1, t / 0.003);
    return [v * amp, v * amp];
  });
};
const noiseHit = (bus, start, amp, decay, seconds, seed, tone = 0, toneDecay = 30, pan = 0) => {
  const rand = rng(seed);
  let prev = 0;
  add(bus, start, seconds, (t) => {
    const n = rand() * 2 - 1;
    const hp = n - prev;
    prev = n;
    const v = (hp * 0.6 + n * 0.4) * Math.exp(-t * decay) + (tone ? Math.sin(TAU * tone * t) * Math.exp(-t * toneDecay) * 0.6 : 0);
    return [v * amp * (1 - pan), v * amp * (1 + pan)];
  });
};
const snare = (bus, start, amp, seed) => noiseHit(bus, start, amp, 16, 0.4, seed, 185, 28);
const hat = (bus, start, amp, seed, pan = 0.2) => noiseHit(bus, start, amp, 70, 0.08, seed, 0, 0, pan);

// One-pole low-pass, in place: rounds off the top so nothing is harsh.
const lowpass = (x, hz) => {
  const a = 1 - Math.exp((-TAU * hz) / SR);
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    y += a * (x[i] - y);
    x[i] = y;
  }
};

// A plain room reverb (four combs and two all-passes per side), returned as a new stereo bus.
const reverb = (bus, feedback = 0.84, damp = 0.35) => {
  const n = bus.L.length;
  const out = makeBus(n);
  const side = (x, y, spread) => {
    const combs = [1557, 1617, 1491, 1422].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * (SR / 44100))), i: 0, store: 0 }));
    const aps = [556, 441].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * (SR / 44100))), i: 0 }));
    for (let s = 0; s < n; s++) {
      const input = x[s] * 0.015;
      let acc = 0;
      for (const c of combs) {
        const o = c.buf[c.i];
        c.store = o * (1 - damp) + c.store * damp;
        c.buf[c.i] = input + c.store * feedback;
        c.i = (c.i + 1) % c.buf.length;
        acc += o;
      }
      for (const a of aps) {
        const o = a.buf[a.i];
        a.buf[a.i] = acc + o * 0.5;
        a.i = (a.i + 1) % a.buf.length;
        acc = o - acc;
      }
      y[s] = acc;
    }
  };
  side(bus.L, out.L, 0);
  side(bus.R, out.R, 23);
  return out;
};

// A dotted-eighth echo that bounces left and right.
const echo = (bus, seconds, feedback = 0.35, mix = 0.3) => {
  const d = Math.round(seconds * SR);
  const n = bus.L.length;
  const out = makeBus(n);
  for (let i = 0; i < n; i++) {
    const l = i >= d ? out.R[i - d] * feedback + bus.L[i - d] : 0;
    const r = i >= d ? out.L[i - d] * feedback + bus.R[i - d] * 0.5 : 0;
    out.L[i] = l;
    out.R[i] = r;
  }
  for (let i = 0; i < n; i++) {
    bus.L[i] += out.L[i] * mix;
    bus.R[i] += out.R[i] * mix;
  }
};

// ---- The tracks. Each is written three loops long and the middle loop kept, so the reverb and the
// notes ringing over the end carry into the start: it repeats without a seam.

const TRACKS = {
  calm: () => {
    const beat = 60 / 64;
    const chordLen = 8 * beat;
    const chords = [
      { bass: 36, notes: [52, 55, 59, 62] }, // Cmaj9
      { bass: 33, notes: [52, 55, 59, 60] }, // Am9
      { bass: 41, notes: [52, 55, 57, 60] }, // Fmaj9
      { bass: 43, notes: [50, 55, 57, 62] }, // G6/9
    ];
    const loop = chords.length * chordLen;
    return {
      loop,
      play: (b, at) => {
        const rand = rng(7);
        chords.forEach((c, i) => {
          const t = at + i * chordLen;
          c.notes.forEach((m, k) => pad(b.pad, m, t + k * 0.05, chordLen - 0.4, 0.05, 1.6, 2.6));
          bass(b.bass, c.bass, t, chordLen - 0.6, 0.09);
          // A few soft bell notes from the chord, an octave up.
          [2, 5, 6.5].forEach((beatAt, j) => {
            const m = c.notes[Math.floor(rand() * c.notes.length)] + 12 + (j === 2 ? 12 : 0);
            keys(b.bell, m, t + beatAt * beat, 0.05, 1.1, j % 2 ? 0.3 : -0.3);
          });
        });
      },
      mix: (b) => {
        lowpass(b.pad.L, 2600);
        lowpass(b.pad.R, 2600);
        return [
          [b.pad, 1, 1.4],
          [b.bass, 1, 0],
          [b.bell, 1, 2],
        ];
      },
    };
  },

  lofi: () => {
    const beat = 60 / 78;
    const bar = 4 * beat;
    const swing = 0.07 * beat;
    const chords = [
      { bass: 38, notes: [53, 57, 60, 64] }, // Dm9
      { bass: 43, notes: [53, 57, 59, 64] }, // G13
      { bass: 36, notes: [52, 55, 59, 62] }, // Cmaj9
      { bass: 45, notes: [55, 59, 60, 64] }, // Am9
    ];
    const bars = 8;
    return {
      loop: bars * bar,
      play: (b, at) => {
        for (let i = 0; i < bars; i++) {
          const c = chords[i % chords.length];
          const t = at + i * bar;
          // The chord rolled a little, then a softer echo of it on the "and" of two.
          c.notes.forEach((m, k) => keys(b.keys, m, t + k * 0.014, 0.075, 1.2, (k - 1.5) * 0.15));
          c.notes.slice(1).forEach((m, k) => keys(b.keys, m, t + 1.5 * beat + swing + k * 0.012, 0.04, 1.8, (k - 1) * 0.15));
          bass(b.bass, c.bass, t, 1.6 * beat, 0.11);
          bass(b.bass, c.bass, t + 2.5 * beat + swing, 0.9 * beat, 0.08);
          kick(b.drums, t, 0.32);
          kick(b.drums, t + 2.5 * beat + swing, 0.22);
          snare(b.drums, t + beat, 0.07, 100 + i);
          snare(b.drums, t + 3 * beat, 0.07, 200 + i);
          for (let h = 0; h < 8; h++) hat(b.drums, t + h * 0.5 * beat + (h % 2 ? swing : 0), h % 2 ? 0.018 : 0.03, 300 + i * 8 + h);
        }
      },
      mix: (b) => {
        lowpass(b.keys.L, 3000);
        lowpass(b.keys.R, 3000);
        lowpass(b.drums.L, 5000);
        lowpass(b.drums.R, 5000);
        return [
          [b.keys, 1, 1],
          [b.bass, 1, 0],
          [b.drums, 0.9, 0.3],
        ];
      },
    };
  },

  bright: () => {
    const beat = 60 / 104;
    const bar = 4 * beat;
    const chords = [
      { bass: 43, notes: [55, 57, 59, 62] }, // G(add9)
      { bass: 38, notes: [54, 57, 62, 64] }, // D(add9)
      { bass: 40, notes: [55, 59, 62, 64] }, // Em7
      { bass: 36, notes: [55, 60, 62, 64] }, // C(add9)
    ];
    const bars = 8;
    const pattern = [0, 2, 1, 3, 2, 1, 3, 2];
    return {
      loop: bars * bar,
      play: (b, at) => {
        for (let i = 0; i < bars; i++) {
          const c = chords[i % chords.length];
          const t = at + i * bar;
          c.notes.forEach((m, k) => pad(b.pad, m, t + k * 0.02, bar - 0.3, 0.03, 0.3, 1.2));
          pattern.forEach((p, k) => pluck(b.pluck, c.notes[p] + 12, t + k * 0.5 * beat, k % 2 ? 0.05 : 0.07, k % 2 ? 0.35 : -0.35));
          bass(b.bass, c.bass, t, 1.4 * beat, 0.1);
          bass(b.bass, c.bass, t + 2 * beat, 0.6 * beat, 0.07);
          bass(b.bass, c.bass + 12, t + 3 * beat, 0.6 * beat, 0.05);
          kick(b.drums, t, 0.28);
          kick(b.drums, t + 2 * beat, 0.24);
          snare(b.drums, t + beat, 0.06, 500 + i);
          snare(b.drums, t + 3 * beat, 0.06, 600 + i);
          for (let h = 0; h < 8; h++) hat(b.drums, t + h * 0.5 * beat, h % 2 ? 0.02 : 0.012, 700 + i * 8 + h);
        }
      },
      mix: (b) => {
        echo(b.pluck, 0.75 * beat, 0.3, 0.35);
        lowpass(b.pluck.L, 4500);
        lowpass(b.pluck.R, 4500);
        lowpass(b.pad.L, 2400);
        lowpass(b.pad.R, 2400);
        return [
          [b.pluck, 1, 0.9],
          [b.pad, 1, 1],
          [b.bass, 1, 0],
          [b.drums, 0.9, 0.2],
        ];
      },
    };
  },
};

const writeWav = (file, L, R) => {
  const n = L.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 4, 40);
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const scale = peak > 0.98 ? 0.98 / peak : 1;
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * scale)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * scale)) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(file, buf);
};

// Integrated loudness in LUFS (ffmpeg prints it on stderr).
const loudness = (file) => {
  const { stderr } = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" });
  const m = stderr.match(/Summary:[\s\S]*?I:\s*(-?[\d.]+) LUFS/);
  return m ? Number(m[1]) : null;
};

for (const [name, make] of Object.entries(TRACKS)) {
  const track = make();
  const n = Math.round(track.loop * SR);
  const buses = new Proxy({}, { get: (o, k) => (o[k] ??= makeBus(3 * n)) });
  for (let k = 0; k < 3; k++) track.play(buses, k * track.loop);
  const mixL = new Float32Array(3 * n);
  const mixR = new Float32Array(3 * n);
  const send = makeBus(3 * n);
  for (const [bus, gain, wet] of track.mix(buses)) {
    for (let i = 0; i < 3 * n; i++) {
      mixL[i] += bus.L[i] * gain;
      mixR[i] += bus.R[i] * gain;
      send.L[i] += bus.L[i] * wet;
      send.R[i] += bus.R[i] * wet;
    }
  }
  const room = reverb(send);
  for (let i = 0; i < 3 * n; i++) {
    mixL[i] += room.L[i];
    mixR[i] += room.R[i];
  }
  const raw = path.join(work, `${name}.wav`);
  writeWav(raw, mixL.subarray(n, 2 * n), mixR.subarray(n, 2 * n));
  const lufs = loudness(raw);
  const gain = lufs === null ? 0 : TARGET_LUFS - lufs;
  execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-i", raw, "-af", `volume=${gain.toFixed(2)}dB`, "-c:a", "pcm_s16le", path.join(out, `${name}.wav`)]);
  console.log(`public/music/${name}.wav  ${track.loop.toFixed(1)} s loop`);
}
