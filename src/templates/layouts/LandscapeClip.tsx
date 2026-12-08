import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { MarkerCaptions } from "../../shared/MarkerCaptions";
import { Kinetic, parseMarkup } from "../../shared/Kinetic";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { Media, Zoomed, captionWords, cover, loadCaptions, measuredFile, probe, zoomsSchema } from "./kit";

// A horizontal clip (a podcast, an interview, a YouTube video) made vertical: the clip runs full width
// in the middle over a blurred copy of itself, with a title above and captions below.

const SHAPES = { "16:9": 16 / 9, "4:3": 4 / 3, "1:1": 1 } as const;

export const landscapeClipSchema = z.object({
  clip: z.object({
    // The clip: a video in public/, e.g. "my-video/clip.mp4". Empty = the starter's stand-in, cropped wide.
    src: z.string(),
    // auto = the clip's own shape. The others crop it.
    shape: z.enum(["auto", "16:9", "4:3", "1:1"]),
    // Which part shows when it's cropped: 0 = its left/top, 1 = its right/bottom.
    focusX: z.number().min(0).max(1),
    focusY: z.number().min(0).max(1),
    // Seconds to skip at the start, and how fast it plays.
    start: z.number().min(0),
    speed: z.number().min(0.25).max(4),
  }),
  // What fills the rest of the frame: a blurred, darkened copy of the clip, or the plain background color.
  backdrop: z.enum(["blur", "solid"]),
  // Where the clip's middle sits, in pixels down the frame.
  y: z.number().min(700).max(1100),
  // Stays up the whole time, already on screen at frame 0. *word* = accent box.
  title: z.string(),
  // A small line under the title: who's talking, or where the clip is from.
  label: z.string(),
  // A thin bar along the clip's bottom edge that fills as it plays.
  progress: z.boolean(),
  // Punch-ins: x and y run 0-1 across the clip.
  zooms: zoomsSchema,
  // A word-timed transcript (.json) in public/, timed to the clip as it plays here (after start and speed).
  // Empty = none, or the stand-in's own with the stand-in.
  captions: z.string(),
  // Length in seconds. 0 = as long as the clip.
  seconds: z.number().min(0),
  measured: z.object({ clip: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type LandscapeClipProps = z.infer<typeof landscapeClipSchema>;

export const calcLandscapeClip: CalculateMetadataFunction<LandscapeClipProps> = async ({ props }) => {
  const standIn = props.clip.src === "";
  const [clip, captions] = await Promise.all([probe(standIn ? starterFootage.src : props.clip.src), loadCaptions(props.captions, standIn)]);
  const left = clip ? (clip.seconds - props.clip.start) / props.clip.speed : 10;
  const seconds = props.seconds > 0 ? props.seconds : left;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { clip, captions } } };
};

export const LandscapeClip: React.FC<LandscapeClipProps> = (p) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const src = p.clip.src || starterFootage.src;
  const file = m?.clip ?? { seconds: Infinity, width: 1920, height: 1080 };
  // The stand-in is filmed upright, so it's cropped wide; a real clip keeps its own shape unless told.
  const own = Math.min(2.4, Math.max(1, file.width / file.height));
  const aspect = p.clip.shape === "auto" ? (p.clip.src ? own : SHAPES["16:9"]) : SHAPES[p.clip.shape];
  const bw = WIDTH;
  const bh = Math.round(WIDTH / aspect);
  const top = Math.round(p.y - bh / 2);
  const inBox = cover(file.width, file.height, bw, bh, p.clip.focusY, 0.5, 1, p.clip.focusX);
  const back = cover(file.width, file.height, WIDTH, HEIGHT, 0.5, 0.5, 1.15);
  const play = { seconds: file.seconds, start: p.clip.start, speed: p.clip.speed };

  const tokens = parseMarkup(p.title);
  const chars = tokens.map((t) => t.text).join(" ").length;
  const titleSize = chars <= 20 ? 92 : chars <= 34 ? 80 : 68;

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      {p.backdrop === "blur" ? (
        <AbsoluteFill style={{ overflow: "hidden" }}>
          <div style={{ position: "absolute", ...back, filter: "blur(44px)" }}>
            <Media src={src} w={back.width} h={back.height} {...play} />
          </div>
          <AbsoluteFill style={{ background: C.bg, opacity: 0.7 }} />
        </AbsoluteFill>
      ) : null}

      {/* The clip */}
      <div style={{ position: "absolute", left: 0, top, width: bw, height: bh, background: C.card }}>
        <Zoomed content={inBox} bw={bw} bh={bh} zooms={p.zooms}>
          <Media src={src} w={inBox.width} h={inBox.height} muted={false} {...play} />
        </Zoomed>
        {p.progress ? (
          <div style={{ position: "absolute", left: 0, bottom: 0, height: 10, width: bw * (frame / Math.max(1, durationInFrames - 1)), background: C.accent }} />
        ) : null}
      </div>

      {/* Title and label, above the clip */}
      <div style={{ position: "absolute", left: 70, right: 70, top: SAFE_TOP + 10, height: top - SAFE_TOP - 50, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: 22 }}>
        {p.title ? <Kinetic text={p.title} fontSize={titleSize} delay={-(tokens.length * 3 + 8)} /> : null}
        {p.label ? <div style={{ fontFamily: MONO, fontSize: 30, fontWeight: 700, letterSpacing: 2, color: C.accentLight, textTransform: "uppercase", textAlign: "center" }}>{p.label}</div> : null}
      </div>

      {captions.length ? <MarkerCaptions captions={captions} off={[]} top={top + bh + 40} /> : null}
    </AbsoluteFill>
  );
};
