import React from "react";
import { AbsoluteFill, CalculateMetadataFunction } from "remotion";
import { z } from "zod";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { C, FPS, HEIGHT, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { FaceVideo, Hook, captionWords, faceSchema, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// You talking, captioned in one of the caption looks (see src/shared/CaptionStyles.tsx). The same looks
// work in any video: put <StyledCaptions look="pop" …/> where a plan has <MarkerCaptions …/>.

export const captionsSchema = z.object({
  face: faceSchema,
  look: captionLookSchema,
  hook: hookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in face.
  captions: z.string(),
  // How far down the frame the captions sit: just under your chin.
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = as long as your face video.
  seconds: z.number().min(0),
  measured: z.object({ face: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type CaptionsProps = z.infer<typeof captionsSchema>;

export const calcCaptions: CalculateMetadataFunction<CaptionsProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, captions] = await Promise.all([probe(props.face.src || starterFootage.src), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : face?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, captions } } };
};

export const Captions: React.FC<CaptionsProps> = (p) => {
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <FaceVideo src={p.face.src || starterFootage.src} file={m?.face ?? fallback} w={WIDTH} h={HEIGHT} focusY={p.face.focusY} zoom={p.face.zoom} />
      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={p.captionTop - 30} scrim={HEIGHT} />
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []} top={p.captionTop} /> : null}
    </AbsoluteFill>
  );
};
