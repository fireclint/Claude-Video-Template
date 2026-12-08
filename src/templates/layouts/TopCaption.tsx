import React from "react";
import { AbsoluteFill, CalculateMetadataFunction } from "remotion";
import { z } from "zod";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { C, FPS, HEIGHT, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { emphasis } from "../kit";
import { Media, captionWords, cover, loadCaptions, measuredFile, probe } from "./kit";

// The caption-on-top format: a solid band across the top with your line in it, and the clip below.
// For reactions, relatable moments and reposts of your own clips. The line is there from frame 0.

export const topCaptionSchema = z.object({
  clip: z.object({
    // A video or picture in public/. Empty = the stand-in.
    src: z.string(),
    focusX: z.number().min(0).max(1),
    focusY: z.number().min(0).max(1),
    zoom: z.number().min(1).max(3),
    // Seconds into the clip to start from, and its speed.
    start: z.number().min(0),
    speed: z.number().min(0.25).max(4),
    // Play the clip's own sound.
    sound: z.boolean(),
  }),
  // The line in the band. *word* = accent.
  caption: z.string(),
  // light: a light band with dark words. dark: the other way round.
  band: z.enum(["light", "dark"]),
  // Where the band ends and the clip begins, in pixels down the frame.
  bandBottom: z.number().min(SAFE_TOP + 200).max(1100),
  look: captionLookSchema,
  // A word-timed transcript (.json) in public/ for captions over the clip. Empty = none, or the stand-in's own.
  captions: z.string(),
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = as long as the clip.
  seconds: z.number().min(0),
  measured: z.object({ clip: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type TopCaptionProps = z.infer<typeof topCaptionSchema>;

export const calcTopCaption: CalculateMetadataFunction<TopCaptionProps> = async ({ props }) => {
  const standIn = props.clip.src === "";
  const [clip, captions] = await Promise.all([probe(props.clip.src || starterFootage.src), loadCaptions(props.captions, standIn)]);
  const playable = clip && clip.seconds > 0 ? (clip.seconds - props.clip.start) / props.clip.speed : 10;
  const seconds = props.seconds > 0 ? props.seconds : playable;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { clip, captions } } };
};

export const TopCaption: React.FC<TopCaptionProps> = (p) => {
  const m = p.measured;
  const captions = m?.captions ?? [];
  const src = p.clip.src || starterFootage.src;
  const file = m?.clip ?? { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  const h = HEIGHT - p.bandBottom;
  const box = cover(file.width, file.height, WIDTH, h, p.clip.focusY, 0.22, p.clip.zoom, p.clip.focusX);
  const light = p.band === "light";
  const chars = p.caption.replace(/\*/g, "").length;
  const size = chars <= 40 ? 64 : chars <= 80 ? 54 : 46;
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <div style={{ position: "absolute", left: 0, top: p.bandBottom, width: WIDTH, height: h, overflow: "hidden" }}>
        <div style={{ position: "absolute", ...box }}>
          <Media src={src} w={box.width} h={box.height} seconds={file.seconds} start={p.clip.start} speed={p.clip.speed} muted={!p.clip.sound} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, width: WIDTH, height: p.bandBottom, background: light ? C.text : C.bg }}>
        <div
          style={{
            position: "absolute",
            left: 70,
            right: 70,
            top: SAFE_TOP + 10,
            bottom: 30,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            fontSize: size,
            fontWeight: 800,
            letterSpacing: -size * 0.015,
            lineHeight: 1.18,
            color: light ? C.bg : C.text,
          }}
        >
          <div>{emphasis(p.caption, light ? C.accent : C.accentLight)}</div>
        </div>
      </div>
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={[]} top={p.captionTop} /> : null}
    </AbsoluteFill>
  );
};
