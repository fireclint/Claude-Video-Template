import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, EXIT, ramp } from "../../shared/anim";
import { MarkerCaptions } from "../../shared/MarkerCaptions";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { PhotoStandIn } from "./PhotoStandIn";
import { FaceVideo, FileShape, Hook, Media, Seam, captionWords, cover, faceSchema, hookSchema, loadCaptions, measuredFile, probe, pushStyle } from "./kit";

// You talking, with your own pictures and clips cutting in on cue while your voice carries on: full
// screen, or in the top half while you slide down into the bottom half.

const cutaway = z.object({
  at: z.number().min(0),
  seconds: z.number().min(0.3),
  // A picture or video in public/. Empty = a stand-in.
  src: z.string(),
  // full: fills the frame. split: fills the top half while you slide into the bottom half.
  style: z.enum(["full", "split"]),
  // A slow push while it's up: in, out, left, right, or none.
  motion: z.enum(["in", "out", "left", "right", "none"]),
  // A small tag on it, e.g. "Our first office". Empty = none.
  label: z.string(),
});

export const bRollSchema = z.object({
  sfx: z.boolean(),
  face: faceSchema,
  cutaways: z.array(cutaway),
  hook: hookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in face.
  captions: z.string(),
  // How far down the frame the captions sit when you fill the frame.
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = as long as your face video.
  seconds: z.number().min(0),
  measured: z.object({ face: measuredFile.nullable(), cutaways: z.array(measuredFile.nullable()), captions: captionWords }).optional(),
});

export type BRollProps = z.infer<typeof bRollSchema>;

export const calcBRoll: CalculateMetadataFunction<BRollProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, captions, ...cutaways] = await Promise.all([
    probe(props.face.src || starterFootage.src),
    loadCaptions(props.captions, standIn),
    ...props.cutaways.map((c) => probe(c.src)),
  ]);
  const seconds = props.seconds > 0 ? props.seconds : face?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, cutaways, captions } } };
};

const HALF = 960;
// How far you slide down in a split: the top of your head lands just under the picture.
const SHIFT = 480;
const SLIDE = 10;

// How far into a split (0-1) the frame is: in over SLIDE frames, out over EXIT.
const splitAmount = (cutaways: BRollProps["cutaways"], frame: number, fps: number) => {
  let a = 0;
  for (const c of cutaways) {
    if (c.style !== "split") continue;
    const from = c.at * fps;
    const to = (c.at + c.seconds) * fps;
    a = Math.max(a, Math.min(ramp(frame, from, SLIDE, EASE_OUT), 1 - ramp(frame, to - EXIT, EXIT, EASE_IN)));
  }
  return a;
};

// One cutaway, inside its own Sequence: the frame counts from its start, and a clip plays from its beginning.
const Picture: React.FC<{ c: BRollProps["cutaways"][number]; file: FileShape | null; w: number; h: number; i: number }> = ({ c, file, w, h, i }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = Math.max(0, Math.min(1, frame / (c.seconds * fps)));
  const shape = file ?? { seconds: 0, width: WIDTH, height: HEIGHT };
  const box = c.src ? cover(shape.width, shape.height, w, h, 0.5, 0.5) : { left: 0, top: 0, width: w, height: h };
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, overflow: "hidden", background: C.card }}>
      <div style={{ position: "absolute", inset: 0, ...pushStyle(c.motion, p) }}>
        <div style={{ position: "absolute", ...box }}>
          {c.src ? <Media src={c.src} w={box.width} h={box.height} seconds={shape.seconds} /> : <PhotoStandIn width={w} height={h} variant={i} label="Stand-in · your B-roll goes here" />}
        </div>
      </div>
    </div>
  );
};

const Tag: React.FC<{ text: string; top: number }> = ({ text, top }) => (
  <div style={{ position: "absolute", left: 40, top, padding: "10px 24px", borderRadius: 16, background: C.bg, border: `2px solid ${C.line}`, fontFamily: MONO, fontSize: 30, fontWeight: 700, color: C.accentLight }}>
    {text}
  </div>
);

export const BRoll: React.FC<BRollProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  const split = splitAmount(p.cutaways, frame, fps);
  // Captions sit on your chest, and move up into the picture's bottom edge during a split.
  const captionTop = (t: number) => {
    const a = splitAmount(p.cutaways, t * fps, fps);
    return p.captionTop + (HALF - 190 - p.captionTop) * a;
  };

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <AbsoluteFill style={{ transform: `translateY(${SHIFT * split}px)` }}>
        <FaceVideo src={p.face.src || starterFootage.src} file={m?.face ?? fallback} w={WIDTH} h={HEIGHT} focusY={p.face.focusY} zoom={p.face.zoom} />
      </AbsoluteFill>

      {p.cutaways.map((c, i) => {
        const from = Math.round(c.at * fps);
        const dur = Math.max(1, Math.round(c.seconds * fps));
        const file = m?.cutaways[i] ?? null;
        if (c.style === "full") {
          return (
            <Sequence key={i} name={`cutaway ${i + 1}`} from={from} durationInFrames={dur} layout="none">
              <AbsoluteFill>
                <Picture c={c} file={file} w={WIDTH} h={HEIGHT} i={i} />
                {c.label ? <Tag text={c.label} top={1150} /> : null}
              </AbsoluteFill>
            </Sequence>
          );
        }
        const a = Math.min(ramp(frame, from, SLIDE, EASE_OUT), 1 - ramp(frame, from + dur - EXIT, EXIT, EASE_IN));
        if (frame < from || frame >= from + dur) return null;
        return (
          <div key={i} style={{ position: "absolute", left: 0, top: 0, width: WIDTH, height: HALF, transform: `translateY(${-HALF * (1 - a)}px)` }}>
            <Sequence name={`cutaway ${i + 1}`} from={from} durationInFrames={dur} layout="none">
              <Picture c={c} file={file} w={WIDTH} h={HALF} i={i} />
            </Sequence>
            {c.label ? <Tag text={c.label} top={SAFE_TOP + 20} /> : null}
            <Seam y={HALF} />
          </div>
        );
      })}

      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={p.captionTop - 30} scrim={HEIGHT} />
      {captions.length ? <MarkerCaptions captions={captions} off={p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []} top={captionTop} /> : null}
      {p.sfx
        ? p.cutaways.map((c, i) => (
            <Sequence key={i} name="sfx whoosh" from={Math.max(0, Math.round(c.at * fps) - 2)} layout="none">
              <Audio src={staticFile("sfx/whoosh.wav")} volume={0.2} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};
