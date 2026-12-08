import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Html5Audio, Loop, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EXIT, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { emphasis } from "../kit";
import { PhotoStandIn } from "./PhotoStandIn";
import { Media, captionWords, cover, isVideo, loadCaptions, measuredFile, probe, pushStyle } from "./kit";

// A story told without showing your face: a post-style card with the story's title on screen from the
// first frame, then big word-by-word captions over a background clip while your voiceover reads it.
// Use a background clip you filmed or have the rights to.

export const facelessStorySchema = z.object({
  // Your voiceover: an audio or video file in public/. It sets the length. Empty = the stand-in voice.
  voice: z.string(),
  background: z.object({
    // A video (it loops if it's shorter than the voice) or a picture in public/. Empty = a stand-in.
    src: z.string(),
    focusX: z.number().min(0).max(1),
    focusY: z.number().min(0).max(1),
    // How much the background is darkened, so the captions stand out. 0-0.8.
    dim: z.number().min(0).max(0.8),
  }),
  // The card at the start: who's telling it and the story's title. Empty title = no card.
  post: z.object({ name: z.string(), handle: z.string(), title: z.string(), seconds: z.number().min(0.5) }),
  look: captionLookSchema,
  // A word-timed transcript of the voiceover (.json) in public/. Empty = the stand-in's own with the stand-in voice.
  captions: z.string(),
  // How far down the frame the captions sit.
  captionTop: z.number().min(SAFE_TOP).max(1400),
  // Length in seconds. 0 = as long as the voiceover.
  seconds: z.number().min(0),
  measured: z.object({ voice: measuredFile.nullable(), background: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type FacelessStoryProps = z.infer<typeof facelessStorySchema>;

export const calcFacelessStory: CalculateMetadataFunction<FacelessStoryProps> = async ({ props }) => {
  const standIn = props.voice === "";
  const [voice, background, captions] = await Promise.all([probe(props.voice || starterFootage.src), probe(props.background.src), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : voice?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { voice, background, captions } } };
};

const Background: React.FC<{ p: FacelessStoryProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const file = p.measured?.background;
  const { src, focusX, focusY } = p.background;
  if (!src || !file) {
    // The stand-in drifts slowly, the way a background clip keeps moving.
    return (
      <AbsoluteFill style={{ ...pushStyle("right", frame / durationInFrames) }}>
        <PhotoStandIn width={WIDTH} height={HEIGHT} variant={2} label="Stand-in · your background clip goes here" />
      </AbsoluteFill>
    );
  }
  const box = cover(file.width, file.height, WIDTH, HEIGHT, focusY, 0.5, 1, focusX);
  const loop = isVideo(src) && file.seconds > 0 ? Math.max(1, Math.floor(file.seconds * fps)) : 0;
  const media = <Media src={src} w={box.width} h={box.height} />;
  return <div style={{ position: "absolute", ...box }}>{loop ? <Loop durationInFrames={loop}>{media}</Loop> : media}</div>;
};

// The title card, landed on frame 0 and gone at `seconds`.
const PostCard: React.FC<{ post: FacelessStoryProps["post"] }> = ({ post }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const end = Math.round(post.seconds * fps);
  if (!post.title || frame >= end) return null;
  const out = ramp(frame, end - EXIT, EXIT, EASE_IN);
  const size = post.title.length <= 60 ? 58 : post.title.length <= 100 ? 50 : 44;
  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        width: 940,
        top: SAFE_TOP + 180,
        boxSizing: "border-box",
        padding: "36px 44px 44px",
        borderRadius: 34,
        background: C.bg,
        border: `2px solid ${C.line}`,
        boxShadow: `0 24px 60px color-mix(in srgb, #000 45%, transparent)`,
        opacity: 1 - out,
        transform: `translateY(${-60 * out}px) scale(${1 - 0.04 * out})`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 26 }}>
        <div style={{ width: 76, height: 76, borderRadius: 38, background: C.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 38, fontWeight: 800 }}>
          {(post.name.trim()[0] ?? "?").toUpperCase()}
        </div>
        <div>
          <div style={{ fontSize: 38, fontWeight: 800, letterSpacing: -0.4 }}>{post.name}</div>
          {post.handle ? <div style={{ fontFamily: MONO, fontSize: 26, color: C.muted, marginTop: 2 }}>{post.handle}</div> : null}
        </div>
      </div>
      <div style={{ fontSize: size, fontWeight: 800, letterSpacing: -size * 0.015, lineHeight: 1.16 }}>{emphasis(post.title)}</div>
    </div>
  );
};

export const FacelessStory: React.FC<FacelessStoryProps> = (p) => {
  const m = p.measured;
  const captions = m?.captions ?? [];
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text, overflow: "hidden" }}>
      <Background p={p} />
      <AbsoluteFill style={{ background: C.bg, opacity: p.background.dim }} />
      <PostCard post={p.post} />
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={p.post.title ? [{ from: 0, to: p.post.seconds }] : []} top={p.captionTop} /> : null}
      <Html5Audio src={staticFile(p.voice || starterFootage.src)} />
    </AbsoluteFill>
  );
};
