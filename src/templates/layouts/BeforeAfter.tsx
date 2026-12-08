import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Html5Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { MarkerCaptions } from "../../shared/MarkerCaptions";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { PhotoStandIn } from "./PhotoStandIn";
import { FileShape, Hook, Media, captionWords, cover, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// Two pictures or videos of the same thing, before and after, with a slider that wipes between them
// on cue while you talk. For edits, makeovers, redesigns and results. Ad platforms restrict
// before/after images for health, weight and beauty: check their rules before running one as an ad.

const side = z.object({
  // A picture or video in public/. Empty = a stand-in.
  src: z.string(),
  // Its corner label: "Before", "After", "Day 1"…
  label: z.string(),
  focusX: z.number().min(0).max(1),
  focusY: z.number().min(0).max(1),
});

export const beforeAfterSchema = z.object({
  sfx: z.boolean(),
  before: side,
  after: side,
  // Where the divider starts, 0-1 across: left of it shows "before", right of it "after".
  start: z.number().min(0).max(1),
  // At `at` seconds, slide the divider to `x` over `seconds`.
  slides: z.array(z.object({ at: z.number().min(0), x: z.number().min(0).max(1), seconds: z.number().min(0.1) })),
  // Your voice under it: a video or audio file in public/, which also sets the length. Empty = the starter's.
  voice: z.string(),
  hook: hookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in voice.
  captions: z.string(),
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = as long as the voice.
  seconds: z.number().min(0),
  measured: z.object({ voice: measuredFile.nullable(), before: measuredFile.nullable(), after: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type BeforeAfterProps = z.infer<typeof beforeAfterSchema>;

export const calcBeforeAfter: CalculateMetadataFunction<BeforeAfterProps> = async ({ props }) => {
  const standIn = props.voice === "";
  const [voice, before, after, captions] = await Promise.all([
    probe(props.voice || starterFootage.src),
    probe(props.before.src),
    probe(props.after.src),
    loadCaptions(props.captions, standIn),
  ]);
  const seconds = props.seconds > 0 ? props.seconds : voice?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { voice, before, after, captions } } };
};

const Side: React.FC<{ p: BeforeAfterProps["before"]; file: FileShape | null; variant: number; dull: boolean }> = ({ p, file, variant, dull }) => {
  if (!p.src) {
    return <PhotoStandIn width={WIDTH} height={HEIGHT} variant={variant} label={`Stand-in · your ${p.label.toLowerCase() || "picture"} goes here`} style={dull ? { filter: "grayscale(1) brightness(0.7)" } : undefined} />;
  }
  const shape = file ?? { seconds: 0, width: WIDTH, height: HEIGHT };
  const box = cover(shape.width, shape.height, WIDTH, HEIGHT, p.focusY, 0.5, 1, p.focusX);
  return (
    <div style={{ position: "absolute", ...box }}>
      <Media src={p.src} w={box.width} h={box.height} seconds={shape.seconds} />
    </div>
  );
};

const Label: React.FC<{ text: string; side: "left" | "right"; show: number }> = ({ text, side: at, show }) =>
  text ? (
    <div
      style={{
        position: "absolute",
        [at]: 40,
        top: SAFE_TOP + 20,
        padding: "10px 26px",
        borderRadius: 16,
        background: at === "left" ? C.bg : C.accent,
        border: `2px solid ${at === "left" ? C.line : C.accent}`,
        fontFamily: MONO,
        fontSize: 34,
        fontWeight: 800,
        letterSpacing: 3,
        textTransform: "uppercase",
        opacity: show,
        transform: `translateY(${(1 - show) * -12}px)`,
      }}
    >
      {text}
    </div>
  ) : null;

const KNOB = 96;

export const BeforeAfter: React.FC<BeforeAfterProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  let x = p.start;
  for (const s of p.slides) x = x + (s.x - x) * ramp(frame, s.at * fps, Math.max(1, s.seconds * fps), EASE_OUT);
  const lineX = x * WIDTH;
  // The divider fades out as it reaches either edge, so a side can fill the frame cleanly.
  const handle = Math.min(1, Math.min(x, 1 - x) * 25);
  const voice = p.voice || starterFootage.src;

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <Side p={p.before} file={m?.before ?? null} variant={0} dull />
      <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${lineX}px)` }}>
        <Side p={p.after} file={m?.after ?? null} variant={1} dull={false} />
      </AbsoluteFill>

      {/* The divider and its handle */}
      <div style={{ position: "absolute", left: lineX - 4, top: 0, width: 8, height: HEIGHT, background: C.text, opacity: handle }} />
      <div
        style={{
          position: "absolute",
          left: lineX - KNOB / 2,
          top: 960 - KNOB / 2,
          width: KNOB,
          height: KNOB,
          borderRadius: KNOB / 2,
          background: C.text,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: handle,
        }}
      >
        <svg width={60} height={36} viewBox="0 0 60 36">
          <path d="M20 6 L8 18 L20 30 M40 6 L52 18 L40 30" fill="none" stroke={C.bg} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <Label text={p.before.label} side="left" show={Math.min(1, x * 5)} />
      <Label text={p.after.label} side="right" show={Math.min(1, (1 - x) * 5)} />

      {/* Html5Audio mixes the voice like footage does (a mono voice -3 dB per side), so it matches the other layouts. */}
      <Html5Audio src={staticFile(voice)} />
      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 110} bottom={p.captionTop - 40} scrim={HEIGHT} />
      {captions.length ? <MarkerCaptions captions={captions} off={p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []} top={p.captionTop} /> : null}
      {p.sfx
        ? p.slides.map((s, i) => (
            <Sequence key={i} name="sfx whoosh" from={Math.max(0, Math.round(s.at * fps) - 2)} layout="none">
              <Audio src={staticFile("sfx/whoosh.wav")} volume={0.22} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};
