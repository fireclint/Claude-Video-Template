import { useAudioData, visualizeAudio } from "@remotion/media-utils";
import React, { useMemo } from "react";
import { AbsoluteFill, CalculateMetadataFunction, Html5Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { C, FPS, MONO, SAFE_TOP, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { PhotoStandIn } from "./PhotoStandIn";
import { Media, captionWords, cover, loadCaptions, measuredFile, probe } from "./kit";

// For audio with no video (a podcast clip, a voice note, an interview): the cover art, the title, a
// waveform that moves with the sound, captions and a progress bar.

export const audiogramSchema = z.object({
  // An audio or video file in public/. Empty = the stand-in voice.
  audio: z.string(),
  // Where in the audio the clip starts, in seconds.
  start: z.number().min(0),
  // The cover art: a square picture in public/. Empty = a stand-in.
  cover: z.string(),
  title: z.string(),
  // Under the title: the show, the episode, who's talking.
  subtitle: z.string(),
  look: captionLookSchema,
  // A word-timed transcript of the whole audio (.json) in public/. Empty = the stand-in's own with the stand-in audio.
  captions: z.string(),
  // How many bars in the waveform.
  bars: z.number().int().min(8).max(64),
  // Length in seconds. 0 = to the end of the audio.
  seconds: z.number().min(0),
  measured: z.object({ audio: measuredFile.nullable(), cover: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type AudiogramProps = z.infer<typeof audiogramSchema>;

export const calcAudiogram: CalculateMetadataFunction<AudiogramProps> = async ({ props }) => {
  const standIn = props.audio === "";
  const [audio, coverArt, captions] = await Promise.all([probe(props.audio || starterFootage.src), probe(props.cover), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : Math.max(1, (audio?.seconds || 10) - props.start);
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { audio, cover: coverArt, captions } } };
};

const ART = { size: 500, top: SAFE_TOP + 30 };
const WAVE = { center: 1118, height: 120, left: 100, width: 880 };
const CAPTION_TOP = 960;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// Bars that move with the sound: the low, loud frequencies in the middle, mirrored out to both sides.
const Waveform: React.FC<{ src: string; start: number; bars: number }> = ({ src, start, bars }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const data = useAudioData(src);
  const half = Math.ceil(bars / 2);
  let levels = new Array(half).fill(0);
  if (data) {
    const bins = visualizeAudio({ fps, frame: frame + Math.round(start * fps), audioData: data, numberOfSamples: 128, smoothing: true });
    // Voices live in the lowest bins: spread the bars over them, more finely at the bottom.
    levels = levels.map((_, i) => {
      const a = Math.floor(((i / half) ** 1.6) * 48) + 1;
      const b = Math.max(a + 1, Math.floor((((i + 1) / half) ** 1.6) * 48) + 1);
      const v = bins.slice(a, b).reduce((x, y) => x + y, 0) / (b - a);
      return Math.min(1, Math.sqrt(v) * 2.2);
    });
  }
  const row = [...levels.slice().reverse(), ...levels].slice(bars % 2 ? 1 : 0);
  const gap = 8;
  const w = (WAVE.width - gap * (row.length - 1)) / row.length;
  return (
    <div style={{ position: "absolute", left: WAVE.left, width: WAVE.width, top: WAVE.center - WAVE.height / 2, height: WAVE.height, display: "flex", alignItems: "center", gap }}>
      {row.map((v, i) => (
        <div key={i} style={{ width: w, height: Math.max(w, 10 + v * (WAVE.height - 10)), borderRadius: w / 2, background: i % 2 ? C.accent : C.accentLight }} />
      ))}
    </div>
  );
};

export const Audiogram: React.FC<AudiogramProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const m = p.measured;
  const src = staticFile(p.audio || starterFootage.src);
  // The transcript runs from the start of the file: shift it to the clip.
  const captions = useMemo(
    () => (m?.captions ?? []).map((c) => ({ ...c, startMs: c.startMs - p.start * 1000, endMs: c.endMs - p.start * 1000 })).filter((c) => c.endMs > 0),
    [m?.captions, p.start],
  );
  const art = m?.cover;
  const box = art && p.cover ? cover(art.width, art.height, ART.size, ART.size, 0.5, 0.5) : null;
  const t = frame / fps;
  const total = durationInFrames / fps;
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <div style={{ position: "absolute", left: (1080 - ART.size) / 2, top: ART.top, width: ART.size, height: ART.size, borderRadius: 40, overflow: "hidden", border: `2px solid ${C.line}`, background: C.card }}>
        {box ? (
          <div style={{ position: "absolute", ...box }}>
            <Media src={p.cover} w={box.width} h={box.height} />
          </div>
        ) : (
          <PhotoStandIn width={ART.size} height={ART.size} variant={3} label="Stand-in · your cover art" />
        )}
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, top: ART.top + ART.size + 34, textAlign: "center" }}>
        <div style={{ fontSize: p.title.length > 28 ? 46 : 56, fontWeight: 800, letterSpacing: -0.8, lineHeight: 1.12 }}>{p.title}</div>
        {p.subtitle ? <div style={{ fontFamily: MONO, fontSize: 28, color: C.accentLight, marginTop: 12 }}>{p.subtitle}</div> : null}
      </div>

      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={[]} top={CAPTION_TOP} size={66} /> : null}
      <Waveform src={src} start={p.start} bars={p.bars} />

      {/* Progress */}
      <div style={{ position: "absolute", left: WAVE.left, width: WAVE.width, top: 1206, height: 8, borderRadius: 4, background: C.line }}>
        <div style={{ width: `${(t / total) * 100}%`, height: "100%", borderRadius: 4, background: C.text }} />
      </div>
      <div style={{ position: "absolute", left: WAVE.left, width: WAVE.width, top: 1224, display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 24, color: C.muted }}>
        <span>{clock(t)}</span>
        <span>-{clock(Math.max(0, total - t))}</span>
      </div>

      <Html5Audio src={src} trimBefore={Math.round(p.start * fps)} />
    </AbsoluteFill>
  );
};
