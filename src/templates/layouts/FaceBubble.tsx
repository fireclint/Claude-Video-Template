import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { MarkerCaptions } from "../../shared/MarkerCaptions";
import { C, FPS, HEIGHT, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { Backdrop } from "./GreenScreen";
import {
  HoldAtEnd,
  Hook,
  HookScrim,
  StepLabel,
  ZoomSfx,
  captionWords,
  cover,
  faceSchema,
  hookSchema,
  loadCaptions,
  measuredFile,
  probe,
  scrollSchema,
  stepsSchema,
  tapsSchema,
  zoomsSchema,
} from "./kit";

// What you're showing fills the frame, and you talk over it from a round bubble in a corner, which
// can move out of the way. For phone screen recordings, walkthroughs and reaction videos.

const corner = z.enum(["top-left", "top-right", "bottom-left", "bottom-right"]);
type Corner = z.infer<typeof corner>;

export const faceBubbleSchema = z.object({
  sfx: z.boolean(),
  face: faceSchema,
  // What fills the frame: a screen recording (.mp4) or a picture in public/. Empty = a stand-in page.
  content: z.object({
    src: z.string(),
    // Which part shows when it's cropped: 0 = its left/top, 1 = its right/bottom.
    focusX: z.number().min(0).max(1),
    focusY: z.number().min(0).max(1),
    // Seconds to skip at the start of a recording, how fast it plays, and whether its own sound plays.
    start: z.number().min(0),
    speed: z.number().min(0.25).max(4),
    sound: z.boolean(),
  }),
  bubble: z.object({
    // Across, in pixels.
    size: z.number().min(220).max(640),
    shape: z.enum(["circle", "rounded"]),
    corner,
  }),
  // Move the bubble to another corner at `at` seconds, so it doesn't cover what you're showing.
  moves: z.array(z.object({ at: z.number().min(0), corner })),
  // Scroll a tall screenshot: at `at` seconds, move to `y` (0 = its top, 1 = its bottom).
  scroll: scrollSchema,
  // x and y run 0-1 across what's showing.
  zooms: zoomsSchema,
  taps: tapsSchema,
  steps: stepsSchema,
  hook: hookSchema,
  captions: z.string(),
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = as long as your face video.
  seconds: z.number().min(0),
  measured: z.object({ face: measuredFile.nullable(), content: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type FaceBubbleProps = z.infer<typeof faceBubbleSchema>;

export const calcFaceBubble: CalculateMetadataFunction<FaceBubbleProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, content, captions] = await Promise.all([probe(standIn ? starterFootage.src : props.face.src), probe(props.content.src), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : face?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, content, captions } } };
};

// Each corner's top-left. The bottom ones stay above the platforms' caption text and, on the right,
// clear of their buttons.
const place = (c: Corner, size: number): [number, number] => {
  const left = 56;
  const right = c.startsWith("bottom") ? 930 - size : WIDTH - 56 - size;
  const top = SAFE_TOP + 24;
  const bottom = 1560 - size;
  return [c.endsWith("left") ? left : right, c.startsWith("top") ? top : bottom];
};

const GLIDE = 14;

export const FaceBubble: React.FC<FaceBubbleProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const faceSrc = p.face.src || starterFootage.src;
  const faceFile = m?.face ?? { seconds: Infinity, width: WIDTH, height: HEIGHT };
  const size = p.bubble.size;

  // Glide from corner to corner; the bubble dips a little mid-move.
  let [x, y] = place(p.bubble.corner, size);
  let dip = 0;
  for (const mv of p.moves) {
    const a = ramp(frame, mv.at * fps, GLIDE, EASE_OUT);
    const [tx, ty] = place(mv.corner, size);
    x += (tx - x) * a;
    y += (ty - y) * a;
    dip = Math.max(dip, Math.sin(a * Math.PI));
  }
  const scale = 1 - 0.08 * dip;
  const faceBox = cover(faceFile.width, faceFile.height, size, size, p.face.focusY, 0.42, p.face.zoom);
  const radius = p.bubble.shape === "circle" ? size / 2 : size * 0.18;
  const ring = Math.round(size * 0.022);

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <Backdrop
        src={p.content.src}
        file={m?.content ?? null}
        focusX={p.content.focusX}
        focusY={p.content.focusY}
        start={p.content.start}
        speed={p.content.speed}
        muted={!p.content.sound}
        scroll={p.scroll}
        zooms={p.zooms}
        taps={p.taps}
      />
      <StepLabel steps={p.steps} />
      {p.hook.text ? <HookScrim seconds={p.hook.seconds} bottom={HEIGHT} /> : null}

      {/* You */}
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: size,
          height: size,
          borderRadius: radius,
          overflow: "hidden",
          background: C.card,
          boxShadow: `0 0 0 ${ring}px ${C.accent}, 0 24px 60px color-mix(in srgb, #000 50%, transparent)`,
          transform: `scale(${scale})`,
        }}
      >
        <div style={{ position: "absolute", ...faceBox }}>
          <HoldAtEnd end={Math.floor(faceFile.seconds * fps)}>
            <OffthreadVideo src={staticFile(faceSrc)} style={{ width: "100%", height: "100%", display: "block" }} />
          </HoldAtEnd>
        </div>
      </div>

      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={place("bottom-left", size)[1] - 20} scrim={false} />
      {captions.length ? <MarkerCaptions captions={captions} off={p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []} top={p.captionTop} /> : null}
      <ZoomSfx zooms={p.zooms} on={p.sfx} />
    </AbsoluteFill>
  );
};
