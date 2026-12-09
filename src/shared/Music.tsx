import React, { useMemo } from "react";
import { Html5Audio, staticFile, useVideoConfig } from "remotion";
import { z } from "zod";

// Light background music under a whole video: quiet under the voice, a little louder in the pauses,
// fading in at the start and out at the end, and looping if the track is shorter than the video.
//
// The tracks: `npm run starter` makes three with no license to worry about (music/calm.wav,
// music/lofi.wav, music/bright.wav), and `node scripts/prep-music.mjs <file>` brings in your own.
// Both even every track out to the same loudness (-20 LUFS), so `volume` means the same on all of them.

export const MUSIC_TRACKS = ["music/calm.wav", "music/lofi.wav", "music/bright.wav"] as const;

export const musicSchema = z.object({
  // A track in public/: music/calm.wav, music/lofi.wav, music/bright.wav, or your own. Empty = no music.
  src: z.string(),
  // How loud under your voice. 0.2 = light, 0.1 = barely there, 0.35 = clearly there.
  volume: z.number().min(0).max(1),
});
export type Music = z.infer<typeof musicSchema>;

export const LIGHT_MUSIC: Music = { src: "music/calm.wav", volume: 0.2 };
export const NO_MUSIC: Music = { src: "", volume: 0.2 };

type Spoken = { startMs: number; endMs: number };

// In a pause the music comes up about 4 dB; with no voice at all it plays about 10 dB louder than
// under one. At 0.2, that puts it about 20 dB under a -14 LUFS voice, and near -24 LUFS on its own.
const PAUSE_LIFT = 1.6;
const ALONE_LIFT = 3;
// Gaps shorter than this still count as talking, so the music doesn't bob between sentences.
const MIN_GAP = 1;
// It dips a moment before the first word and comes back a moment after the last.
const LEAD = 0.15;
const TAIL = 0.3;
// How long a dip or a lift takes, and the fades at the very start and end, in seconds.
const RAMP = 0.4;
const FADE_IN = 0.4;
const FADE_OUT = 1.5;

// The music's gain on every frame. `speech` is the transcript's words; without one the music stays
// at its under-the-voice level throughout. `alone` is for videos with no voice (the ad, a photo dump).
export const musicCurve = (volume: number, frames: number, fps: number, speech?: Spoken[] | null, alone?: boolean) => {
  const target = new Float32Array(frames);
  const words = (speech ?? []).filter((w) => w.endMs > w.startMs).sort((a, b) => a.startMs - b.startMs);
  if (alone) target.fill(ALONE_LIFT);
  else if (!words.length) target.fill(1);
  else {
    target.fill(PAUSE_LIFT);
    // The stretches of talking, with short gaps closed up.
    const runs: { from: number; to: number }[] = [];
    for (const w of words) {
      const from = w.startMs / 1000 - LEAD;
      const to = w.endMs / 1000 + TAIL;
      const last = runs[runs.length - 1];
      if (last && from - last.to < MIN_GAP) last.to = Math.max(last.to, to);
      else runs.push({ from, to });
    }
    for (const r of runs) for (let f = Math.max(0, Math.floor(r.from * fps)); f < Math.min(frames, Math.ceil(r.to * fps)); f++) target[f] = 1;
  }
  // Smooth the steps into ramps.
  const half = Math.max(1, Math.round((RAMP * fps) / 2));
  const out = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let sum = 0;
    let n = 0;
    for (let k = f - half; k <= f + half; k++) {
      sum += target[Math.min(frames - 1, Math.max(0, k))];
      n++;
    }
    const fadeIn = Math.min(1, (f + 1) / (FADE_IN * fps));
    const fadeOut = Math.min(1, (frames - 1 - f) / (FADE_OUT * fps));
    out[f] = volume * (sum / n) * fadeIn * Math.max(0, fadeOut);
  }
  return out;
};

// The music for a whole composition. Put it anywhere in the tree, at the top level.
export const MusicBed: React.FC<{ music: Music; speech?: Spoken[] | null; alone?: boolean }> = ({ music, speech, alone }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const curve = useMemo(() => musicCurve(music.volume, durationInFrames, fps, speech, alone), [music.volume, durationInFrames, fps, speech, alone]);
  if (!music.src || music.volume <= 0) return null;
  return (
    <Html5Audio
      name="music"
      src={staticFile(music.src)}
      loop
      loopVolumeCurveBehavior="extend"
      volume={(f) => curve[Math.min(curve.length - 1, Math.max(0, f))]}
    />
  );
};
