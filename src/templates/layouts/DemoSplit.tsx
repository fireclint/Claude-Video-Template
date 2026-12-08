import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { MarkerCaptions } from "../../shared/MarkerCaptions";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { DemoStandIn, STAND_IN } from "./DemoStandIn";
import {
  Box,
  HoldAtEnd,
  Hook,
  Media,
  Seam,
  StepLabel,
  ZoomSfx,
  Zoomed,
  captionWords,
  cover,
  faceSchema,
  hookSchema,
  loadCaptions,
  measuredFile,
  probe,
  stepsSchema,
  tapsSchema,
  zoomsSchema,
} from "./kit";

// A screen recording on top and you talking below it: the usual "let me show you" Short. Two
// templates use it: DemoSplit (a wide recording sits in a window) and DemoFull (the recording fills
// the top edge to edge). Point it at two files in public/ and it sizes itself to them.

export const demoSplitSchema = z.object({
  sfx: z.boolean(),
  face: faceSchema,
  // The screen recording: an .mp4 in public/, e.g. "my-video/screen.mp4". Empty = a stand-in app.
  demo: z.object({
    src: z.string(),
    // window: inside a browser-style frame, for wide (computer) recordings. fill: fills the top edge to
    // edge, cropping what doesn't fit. auto: window for wide recordings, fill for phone ones.
    fit: z.enum(["auto", "window", "fill"]),
    // The address-bar text in "window". Empty leaves the bar blank.
    title: z.string(),
    // Seconds to skip at the start of the recording, and how fast it plays (1.5 = 50% faster).
    start: z.number().min(0),
    speed: z.number().min(0.25).max(4),
    // In "fill", which part to keep when the recording is cropped: 0 = its left/top, 1 = its right/bottom.
    focusX: z.number().min(0).max(1),
    focusY: z.number().min(0).max(1),
    // Play the recording's own sound under yours.
    sound: z.boolean(),
  }),
  // Where the line between the two sits, in pixels down the 1920-tall frame.
  seam: z.number().min(760).max(1240),
  hook: hookSchema,
  // Numbered labels over the demo.
  steps: stepsSchema,
  // x and y run 0-1 across the recording, so they hold in either fit.
  zooms: zoomsSchema,
  taps: tapsSchema,
  // Captions: a word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in face.
  captions: z.string(),
  // Length in seconds. 0 = as long as the face video.
  seconds: z.number().min(0),
  // Filled in from the files when the video opens. Leave it.
  measured: z.object({ face: measuredFile.nullable(), demo: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type DemoSplitProps = z.infer<typeof demoSplitSchema>;

export const calcDemoSplit: CalculateMetadataFunction<DemoSplitProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, demo, captions] = await Promise.all([probe(standIn ? starterFootage.src : props.face.src), probe(props.demo.src), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : (face?.seconds ?? 10);
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, demo, captions } } };
};

const BAR = 46;

// The recording, or the stand-in, at w×h.
const Recording: React.FC<{ p: DemoSplitProps; w: number; h: number; seconds: number }> = ({ p, w, h, seconds }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return p.demo.src ? (
    <Media src={p.demo.src} w={w} h={h} seconds={seconds} start={p.demo.start} speed={p.demo.speed} muted={!p.demo.sound} />
  ) : (
    <DemoStandIn t={p.demo.start + (frame / fps) * p.demo.speed} width={w} height={h} />
  );
};

const Window: React.FC<{ p: DemoSplitProps; box: Box; seconds: number }> = ({ p, box, seconds }) => (
  <div
    style={{
      position: "absolute",
      ...box,
      height: box.height + BAR,
      borderRadius: 22,
      overflow: "hidden",
      background: C.card,
      border: `2px solid ${C.line}`,
      boxShadow: `0 28px 70px color-mix(in srgb, #000 45%, transparent)`,
    }}
  >
    <div style={{ height: BAR, background: C.cardRaised, display: "flex", alignItems: "center", padding: "0 18px", gap: 10 }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ width: 13, height: 13, borderRadius: 7, background: C.line }} />
      ))}
      {p.demo.title ? (
        <div style={{ flex: 1, display: "flex", justifyContent: "center", paddingRight: 70 }}>
          <div style={{ fontFamily: MONO, fontSize: 21, color: C.muted, background: C.card, borderRadius: 10, padding: "5px 18px" }}>{p.demo.title}</div>
        </div>
      ) : null}
    </div>
    <div style={{ position: "relative", width: box.width, height: box.height }}>
      <Zoomed content={{ left: 0, top: 0, width: box.width, height: box.height }} bw={box.width} bh={box.height} zooms={p.zooms} taps={p.taps}>
        <Recording p={p} w={box.width} h={box.height} seconds={seconds} />
      </Zoomed>
    </div>
  </div>
);

export const DemoSplit: React.FC<DemoSplitProps> = (p) => {
  const { fps } = useVideoConfig();
  const m = p.measured;
  const seam = p.seam;
  const captions = m?.captions ?? [];
  const faceSrc = p.face.src || starterFootage.src;
  const faceFile = m?.face ?? { seconds: Infinity, width: WIDTH, height: HEIGHT };
  const rec = p.demo.src ? (m?.demo ?? { seconds: Infinity, width: 1920, height: 1080 }) : { seconds: Infinity, ...STAND_IN };
  const aspect = rec.width / rec.height;
  const fit = p.demo.fit === "auto" ? (aspect >= 1.15 ? "window" : "fill") : p.demo.fit;

  // Window: the largest frame of the recording's shape that fits between the step label and the captions.
  const areaTop = SAFE_TOP + (p.steps.length ? 100 : 30);
  const areaBottom = seam - (captions.length ? 128 : 40);
  let w = 1000;
  let h = w / aspect;
  if (h > areaBottom - areaTop - BAR) {
    h = areaBottom - areaTop - BAR;
    w = h * aspect;
  }
  const windowBox = { left: (WIDTH - w) / 2, top: areaTop + (areaBottom - areaTop - h - BAR) / 2, width: w, height: h };
  const fillBox = cover(rec.width, rec.height, WIDTH, seam, p.demo.focusY, 0.5, 1, p.demo.focusX);

  const faceH = HEIGHT - seam;
  // The face sits a third of the way down its half, so the bottom (where the platforms' buttons are) is chest.
  const faceBox = cover(faceFile.width, faceFile.height, WIDTH, faceH, p.face.focusY, 0.36, p.face.zoom);

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      {/* You */}
      <div style={{ position: "absolute", left: 0, top: seam, width: WIDTH, height: faceH, overflow: "hidden" }}>
        <div style={{ position: "absolute", ...faceBox }}>
          <HoldAtEnd end={Math.floor(faceFile.seconds * fps)}>
            <OffthreadVideo src={staticFile(faceSrc)} style={{ width: "100%", height: "100%", display: "block" }} />
          </HoldAtEnd>
        </div>
      </div>

      {/* The demo */}
      <div style={{ position: "absolute", left: 0, top: 0, width: WIDTH, height: seam, overflow: "hidden" }}>
        {fit === "window" ? (
          <Window p={p} box={windowBox} seconds={rec.seconds} />
        ) : (
          <Zoomed content={fillBox} bw={WIDTH} bh={seam} zooms={p.zooms} taps={p.taps}>
            <Recording p={p} w={fillBox.width} h={fillBox.height} seconds={rec.seconds} />
          </Zoomed>
        )}
      </div>
      <Seam y={seam} />

      <StepLabel steps={p.steps} />
      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={areaBottom} />
      {captions.length ? <MarkerCaptions captions={captions} off={[]} top={seam - 112} /> : null}
      <ZoomSfx zooms={p.zooms} on={p.sfx} />
    </AbsoluteFill>
  );
};
