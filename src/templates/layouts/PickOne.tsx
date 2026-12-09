import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { Kinetic } from "../../shared/Kinetic";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { FaceVideo, Hook, Shot, captionWords, faceSchema, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// "Which one?": you talk full frame, then shrink into a bubble at the top while your options land in a
// numbered grid below, one by one as you name them. You can spotlight each in turn, and it ends asking
// viewers to comment a number. For outfits, thumbnails, designs, names, anything people love to vote on.

export const pickOneSchema = z.object({
  sfx: z.boolean(),
  face: faceSchema,
  // Two to six pictures or clips in public/, each landing in the grid `at` seconds in, with an optional
  // label under it. Empty src = a stand-in.
  options: z.array(z.object({ src: z.string(), label: z.string(), at: z.number().min(0) })).min(2).max(6),
  // When you shrink into the bubble and the grid starts, in seconds.
  gridAt: z.number().min(0),
  // Light up one option while you talk about it (0 = the first); the rest dim.
  spotlights: z.array(z.object({ at: z.number().min(0), option: z.number().int().min(0), seconds: z.number().min(0.3) })),
  // The question at the end, under your bubble: "Which one? *Comment a number*". *word* = accent box.
  ask: z.object({ text: z.string(), at: z.number().min(0) }),
  // On screen from frame 0. *word* = accent box. Empty = none.
  hook: hookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in.
  captions: z.string(),
  look: captionLookSchema,
  // Where the captions sit while you're full frame. Under the bubble afterwards.
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = as long as your footage.
  seconds: z.number().min(0),
  measured: z.object({ face: measuredFile.nullable(), options: z.array(measuredFile.nullable()), captions: captionWords }).optional(),
});

export type PickOneProps = z.infer<typeof pickOneSchema>;

export const calcPickOne: CalculateMetadataFunction<PickOneProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, captions, ...options] = await Promise.all([
    probe(props.face.src || starterFootage.src),
    loadCaptions(props.captions, standIn),
    ...props.options.map((o) => probe(o.src)),
  ]);
  const seconds = props.seconds > 0 ? props.seconds : face?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, options, captions } } };
};

const BUBBLE = { size: 250, top: SAFE_TOP + 6, zoom: 2.2 };
const SHRINK = 12;
const UNDER_BUBBLE = BUBBLE.top + BUBBLE.size + 26;
const GRID = { top: 690, left: 70, width: 940, maxHeight: 880, gap: 20 };

// Where each option sits: two across for up to four (or two), three across for three, five or six.
const gridOf = (n: number) => {
  const cols = n === 2 || n === 4 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const w = (GRID.width - GRID.gap * (cols - 1)) / cols;
  const h = Math.min(w * 1.25, (GRID.maxHeight - GRID.gap * (rows - 1)) / rows);
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols);
    // A short last row is centred.
    const inRow = Math.min(cols, n - row * cols);
    const offset = ((cols - inRow) * (w + GRID.gap)) / 2;
    return { left: GRID.left + offset + (i % cols) * (w + GRID.gap), top: GRID.top + row * (h + GRID.gap), w, h };
  });
};

const Option: React.FC<{ p: PickOneProps; i: number; box: { left: number; top: number; w: number; h: number }; lit: number; dim: number }> = ({ p, i, box, lit, dim }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const o = p.options[i];
  const f = Math.round(Math.max(o.at, p.gridAt) * fps);
  if (frame < f) return null;
  const pop = ramp(frame, f, 10, OVERSHOOT);
  const badge = ramp(frame, f + 4, 8, OVERSHOOT);
  return (
    <div
      style={{
        position: "absolute",
        left: box.left,
        top: box.top,
        width: box.w,
        height: box.h,
        opacity: Math.min(1, pop * 2) * (1 - 0.6 * dim),
        transform: `translateY(${(1 - pop) * 40}px) scale(${(0.85 + 0.15 * pop) * (1 + 0.05 * lit)})`,
        zIndex: lit > 0 ? 2 : 1,
      }}
    >
      <div style={{ position: "absolute", inset: 0, borderRadius: 24, overflow: "hidden", background: C.card }}>
        <Shot src={o.src} file={p.measured?.options[i] ?? null} w={box.w} h={box.h} i={i} kind="option" />
      </div>
      <div style={{ position: "absolute", inset: -6, borderRadius: 30, border: `6px solid ${C.accent}`, opacity: lit }} />
      <div
        style={{
          position: "absolute",
          left: 14,
          top: 14,
          width: 76,
          height: 76,
          borderRadius: 20,
          background: lit > 0.5 ? C.accent : C.bg,
          border: `3px solid ${C.accent}`,
          boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: MONO,
          fontSize: 46,
          fontWeight: 700,
          transform: `scale(${badge})`,
        }}
      >
        {i + 1}
      </div>
      {o.label ? (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 16, display: "flex", justifyContent: "center", opacity: badge }}>
          <div style={{ padding: "8px 20px", borderRadius: 14, background: C.bg, fontSize: 32, fontWeight: 800, whiteSpace: "nowrap" }}>{o.label}</div>
        </div>
      ) : null}
    </div>
  );
};

export const PickOne: React.FC<PickOneProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  const gridF = Math.round(p.gridAt * fps);
  // You, shrinking from full frame into the bubble.
  const k = ramp(frame, gridF, SHRINK, EASE_OUT);
  const size = interpolate(k, [0, 1], [0, BUBBLE.size]);
  const rect = {
    left: interpolate(k, [0, 1], [0, (WIDTH - BUBBLE.size) / 2]),
    top: interpolate(k, [0, 1], [0, BUBBLE.top]),
    width: interpolate(k, [0, 1], [WIDTH, size]),
    height: interpolate(k, [0, 1], [HEIGHT, size]),
  };
  const boxes = gridOf(p.options.length);
  // The spotlight now on (0-1), and which option.
  let lit = 0;
  let litOption = -1;
  for (const s of p.spotlights) {
    const f = frame - Math.round(s.at * fps);
    const len = Math.round(s.seconds * fps);
    const a = ramp(f, 0, 6, EASE_OUT) * (1 - ramp(f, len - 6, 6, EASE_IN));
    if (a > lit) {
      lit = a;
      litOption = s.option % p.options.length;
    }
  }
  const askF = Math.round(p.ask.at * fps);
  const captionsTop = (t: number) => (t < p.gridAt ? p.captionTop : UNDER_BUBBLE);
  // Captions step aside while the face shrinks into the bubble, then come back under it.
  const off = [
    ...(p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []),
    { from: p.gridAt, to: p.gridAt + (SHRINK + 4) / fps },
    ...(p.ask.text ? [{ from: p.ask.at, to: Infinity }] : []),
  ];
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          ...rect,
          overflow: "hidden",
          borderRadius: (rect.width / 2) * k,
          boxShadow: k > 0 ? `0 0 0 ${6 * k}px ${C.accent}` : undefined,
        }}
      >
        <FaceVideo
          src={p.face.src || starterFootage.src}
          file={m?.face ?? fallback}
          w={rect.width}
          h={rect.height}
          focusY={p.face.focusY}
          zoom={p.face.zoom * interpolate(k, [0, 1], [1, BUBBLE.zoom])}
          anchor={interpolate(k, [0, 1], [0.36, 0.5])}
        />
      </div>

      {p.options.map((_, i) => (
        <Option key={i} p={p} i={i} box={boxes[i]} lit={i === litOption ? lit : 0} dim={litOption >= 0 && i !== litOption ? lit : 0} />
      ))}

      {p.ask.text && frame >= askF ? (
        <Sequence from={askF} layout="none">
          <div style={{ position: "absolute", left: 50, right: 50, top: UNDER_BUBBLE - 10, height: GRID.top - UNDER_BUBBLE - 6, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Kinetic text={p.ask.text} fontSize={62} />
          </div>
        </Sequence>
      ) : null}

      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={1250} scrim={HEIGHT} />
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={off} top={captionsTop} /> : null}
      {p.sfx ? (
        <>
          {p.options.map((o, i) => (
            <Sequence key={i} name="sfx pop" from={Math.round(Math.max(o.at, p.gridAt) * fps)} layout="none">
              <Audio src={staticFile("sfx/pop.wav")} volume={0.3} />
            </Sequence>
          ))}
          {p.ask.text ? (
            <Sequence name="sfx ding" from={askF} layout="none">
              <Audio src={staticFile("sfx/ding.wav")} volume={0.25} />
            </Sequence>
          ) : null}
          <Sequence name="sfx whoosh" from={Math.max(0, gridF - 2)} layout="none">
            <Audio src={staticFile("sfx/whoosh.wav")} volume={0.22} />
          </Sequence>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
