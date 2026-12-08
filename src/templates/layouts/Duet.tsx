import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Loop, OffthreadVideo, staticFile, useVideoConfig } from "remotion";
import { z } from "zod";
import { Kinetic, parseMarkup } from "../../shared/Kinetic";
import { MarkerCaptions } from "../../shared/MarkerCaptions";
import { C, FPS, HEIGHT, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { FaceVideo, FileShape, Media, captionWords, cover, faceSchema, loadCaptions, measuredFile, probe } from "./kit";

// You and another video side by side, for duets, reactions and "watch this with me": a title above,
// the two videos in the middle, captions across them.

export const duetSchema = z.object({
  face: faceSchema,
  // Which side you're on.
  side: z.enum(["left", "right"]),
  // The tag on your side, e.g. "Me". Empty = none.
  you: z.string(),
  // The other video: an .mp4 in public/. Empty = a stand-in. Use one you have the rights to.
  clip: z.object({
    src: z.string(),
    // Its tag: who or what it is. Empty = none.
    label: z.string(),
    focusX: z.number().min(0).max(1),
    focusY: z.number().min(0).max(1),
    zoom: z.number().min(1).max(3),
    // Seconds to skip at its start, how fast it plays, and whether its own sound plays under yours.
    start: z.number().min(0),
    speed: z.number().min(0.25).max(4),
    sound: z.boolean(),
  }),
  // Above the two, on screen from frame 0. *word* = accent box.
  title: z.string(),
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in.
  captions: z.string(),
  // Length in seconds. 0 = as long as your face video.
  seconds: z.number().min(0),
  measured: z.object({ face: measuredFile.nullable(), clip: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type DuetProps = z.infer<typeof duetSchema>;

export const calcDuet: CalculateMetadataFunction<DuetProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, clip, captions] = await Promise.all([probe(props.face.src || starterFootage.src), probe(props.clip.src || starterFootage.src), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : face?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, clip, captions } } };
};

const PANEL = { w: WIDTH / 2, h: 960, top: 470 };

const Tag: React.FC<{ text: string; left: number }> = ({ text, left }) => (
  <div
    style={{
      position: "absolute",
      left,
      top: PANEL.top + 18,
      padding: "8px 20px",
      borderRadius: 14,
      background: C.bg,
      border: `2px solid ${C.line}`,
      fontSize: 32,
      fontWeight: 800,
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

// The other video. With no file, the starter's stand-in mirrored and a few seconds on, so it differs from you.
const Clip: React.FC<{ p: DuetProps["clip"]; file: FileShape }> = ({ p, file }) => {
  const { fps } = useVideoConfig();
  const box = cover(file.width, file.height, PANEL.w, PANEL.h, p.focusY, 0.42, p.zoom, p.focusX);
  if (p.src) {
    return (
      <div style={{ position: "absolute", ...box }}>
        <Media src={p.src} w={box.width} h={box.height} seconds={file.seconds} start={p.start} speed={p.speed} muted={!p.sound} />
      </div>
    );
  }
  const skip = Math.round(3 * fps);
  return (
    <div style={{ position: "absolute", ...box, transform: "scaleX(-1)" }}>
      <Loop durationInFrames={Math.max(1, Math.floor(file.seconds * fps) - skip)}>
        <OffthreadVideo src={staticFile(starterFootage.src)} trimBefore={skip} muted style={{ width: "100%", height: "100%", display: "block" }} />
      </Loop>
    </div>
  );
};

export const Duet: React.FC<DuetProps> = (p) => {
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  const youLeft = p.side === "left" ? 0 : PANEL.w;
  const clipLeft = PANEL.w - youLeft;
  const tokens = parseMarkup(p.title);
  const chars = tokens.map((t) => t.text).join(" ").length;
  const titleSize = chars <= 22 ? 84 : chars <= 36 ? 70 : 60;

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <div style={{ position: "absolute", left: youLeft, top: PANEL.top, width: PANEL.w, height: PANEL.h, overflow: "hidden", background: C.card }}>
        <FaceVideo src={p.face.src || starterFootage.src} file={m?.face ?? fallback} w={PANEL.w} h={PANEL.h} focusY={p.face.focusY} zoom={p.face.zoom} anchor={0.42} />
      </div>
      <div style={{ position: "absolute", left: clipLeft, top: PANEL.top, width: PANEL.w, height: PANEL.h, overflow: "hidden", background: C.card }}>
        <Clip p={p.clip} file={m?.clip ?? fallback} />
      </div>
      <div style={{ position: "absolute", left: PANEL.w - 3, top: PANEL.top, width: 6, height: PANEL.h, background: C.accent }} />
      {p.you ? <Tag text={p.you} left={youLeft + 18} /> : null}
      {p.clip.label ? <Tag text={p.clip.label} left={clipLeft + 18} /> : null}

      {p.title ? (
        <div style={{ position: "absolute", left: 50, right: 50, top: SAFE_TOP + 4, height: PANEL.top - SAFE_TOP - 22, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Kinetic text={p.title} fontSize={titleSize} delay={-(tokens.length * 3 + 8)} />
        </div>
      ) : null}
      {captions.length ? <MarkerCaptions captions={captions} off={[]} top={PANEL.top + PANEL.h - 230} /> : null}
    </AbsoluteFill>
  );
};
