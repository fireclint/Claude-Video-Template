import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Html5Audio, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { MarkerCaptions } from "../../shared/MarkerCaptions";
import { C, FPS, HEIGHT, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { PAGE, PageStandIn } from "./PageStandIn";
import {
  HoldAtEnd,
  Hook,
  HookScrim,
  Media,
  ZoomSfx,
  Zoomed,
  captionWords,
  cover,
  hookSchema,
  loadCaptions,
  measuredFile,
  probe,
  scrollSchema,
  scrollTop,
  tapsSchema,
  zoomsSchema,
} from "./kit";

// You, cut out of your own background, talking in front of what you're talking about: an article, a
// tweet, a chart, a web page or a video. The classic green-screen Short, without a green screen.

const STARTER_CUTOUT = "starter/cutout.webm";

export const greenScreenSchema = z.object({
  sfx: z.boolean(),
  person: z.object({
    // You, cut out: the see-through .webm that `node scripts/cutout.mjs <video>` makes (macOS), e.g.
    // "my-video/cutout.webm". Empty = the starter's stand-in.
    cutout: z.string(),
    // The video it was cut from, for your voice and the length, e.g. "my-video/aroll.mp4".
    footage: z.string(),
    // 1 = as filmed, filling the frame. Smaller stands you lower and leaves more of the background.
    scale: z.number().min(0.3).max(1.2),
    // Moves you left (-) or right (+), in pixels.
    x: z.number().min(-540).max(540),
    // Moves you up (-) or down (+) from standing on the bottom edge, in pixels.
    y: z.number().min(-600).max(600),
  }),
  // What's behind you: a picture (.png, .jpg) or a video in public/. Empty = a stand-in page.
  background: z.object({
    src: z.string(),
    // Which part shows when it's cropped: 0 = its left/top, 1 = its right/bottom.
    focusX: z.number().min(0).max(1),
    focusY: z.number().min(0).max(1),
    // For a video background: seconds to skip, and how fast it plays.
    start: z.number().min(0),
    speed: z.number().min(0.25).max(4),
    // Darkens it so you and the captions stand out. 0 = not at all.
    dim: z.number().min(0).max(0.8),
  }),
  // Scroll a tall screenshot as you talk: at `at` seconds, move to `y` (0 = its top, 1 = its bottom).
  scroll: scrollSchema,
  // x and y run 0-1 across the background.
  zooms: zoomsSchema,
  taps: tapsSchema,
  hook: hookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in.
  captions: z.string(),
  // How far down the frame the captions sit.
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = as long as your footage.
  seconds: z.number().min(0),
  measured: z.object({ person: measuredFile.nullable(), background: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type GreenScreenProps = z.infer<typeof greenScreenSchema>;

export const calcGreenScreen: CalculateMetadataFunction<GreenScreenProps> = async ({ props }) => {
  const standIn = props.person.cutout === "";
  const [person, background, captions] = await Promise.all([
    probe(standIn ? starterFootage.src : props.person.footage || props.person.cutout),
    probe(props.background.src),
    loadCaptions(props.captions, standIn),
  ]);
  const seconds = props.seconds > 0 ? props.seconds : person?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { person, background, captions } } };
};

// A picture or video filling the frame, scrolled, zoomed and tapped. Shared with FaceBubble.
export const Backdrop: React.FC<{
  src: string;
  file: { seconds: number; width: number; height: number } | null;
  focusX: number;
  focusY: number;
  start: number;
  speed: number;
  muted: boolean;
  scroll: GreenScreenProps["scroll"];
  zooms: GreenScreenProps["zooms"];
  taps: GreenScreenProps["taps"];
}> = ({ src, file, focusX, focusY, start, speed, muted, scroll, zooms, taps }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const shape = src ? (file ?? { seconds: 0, width: WIDTH, height: HEIGHT }) : { seconds: 0, ...PAGE };
  const box = cover(shape.width, shape.height, WIDTH, HEIGHT, focusY, 0.5, 1, focusX);
  const content = { ...box, top: scrollTop(scroll, frame, fps, box.height, HEIGHT, focusY) };
  return (
    <Zoomed content={content} bw={WIDTH} bh={HEIGHT} zooms={zooms} taps={taps}>
      {src ? (
        <Media src={src} w={content.width} h={content.height} seconds={shape.seconds} start={start} speed={speed} muted={muted} />
      ) : (
        <PageStandIn width={content.width} height={content.height} />
      )}
    </Zoomed>
  );
};

export const GreenScreen: React.FC<GreenScreenProps> = (p) => {
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const standIn = p.person.cutout === "";
  const cutout = standIn ? STARTER_CUTOUT : p.person.cutout;
  const voice = standIn ? starterFootage.src : p.person.footage;
  const length = m?.person?.seconds ?? Infinity;
  const s = p.person.scale;
  const personBox = { left: (WIDTH - WIDTH * s) / 2 + p.person.x, top: HEIGHT - HEIGHT * s + p.person.y, width: WIDTH * s, height: HEIGHT * s };
  // The hook sits above your head: footage usually has a little headroom above it.
  const hookBottom = Math.min(1250, Math.max(SAFE_TOP + 320, personBox.top + 0.1 * personBox.height));

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <Backdrop
        src={p.background.src}
        file={m?.background ?? null}
        focusX={p.background.focusX}
        focusY={p.background.focusY}
        start={p.background.start}
        speed={p.background.speed}
        muted
        scroll={p.scroll}
        zooms={p.zooms}
        taps={p.taps}
      />
      {p.background.dim > 0 ? <AbsoluteFill style={{ background: C.bg, opacity: p.background.dim }} /> : null}
      {p.hook.text ? <HookScrim seconds={p.hook.seconds} bottom={HEIGHT} /> : null}

      {/* You */}
      <div style={{ position: "absolute", ...personBox }}>
        <HoldAtEnd end={Math.floor(length * fps)}>
          <OffthreadVideo src={staticFile(cutout)} transparent muted style={{ width: "100%", height: "100%", display: "block" }} />
        </HoldAtEnd>
      </div>
      {/* Html5Audio mixes the voice like footage does (a mono voice -3 dB per side), so it matches the other layouts. */}
      {voice ? <Html5Audio src={staticFile(voice)} /> : null}

      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={hookBottom} scrim={false} />
      {captions.length ? <MarkerCaptions captions={captions} off={[]} top={p.captionTop} /> : null}
      <ZoomSfx zooms={p.zooms} on={p.sfx} />
    </AbsoluteFill>
  );
};
