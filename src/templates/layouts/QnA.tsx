import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { emphasis } from "../kit";
import { FaceVideo, captionWords, faceSchema, loadCaptions, measuredFile, probe } from "./kit";

// A plain Q&A: you answering your followers' questions, with the question you're on written in a
// simple box at the top while you talk, and captions under your chin. No cards sliding around: each
// question just replaces the one before. Put the first question at 0 so it's on screen at frame 0.

export const qnaSchema = z.object({
  face: faceSchema,
  // Each question, word for word as it was asked (only real ones), from when you start on it (seconds),
  // and who asked ("from @name", only with their OK; empty = none).
  questions: z.array(z.object({ at: z.number().min(0), text: z.string(), from: z.string() })).min(1).max(20),
  // Where the box's top sits, in pixels down the frame.
  top: z.number().min(SAFE_TOP).max(1300),
  // A last line in the same box, from `at` to the end: "Ask yours in the *comments*". Empty text = none.
  ask: z.object({ text: z.string(), at: z.number().min(0) }),
  captions: z.string(),
  look: captionLookSchema,
  captionTop: z.number().min(SAFE_TOP).max(1500),
  seconds: z.number().min(0),
  measured: z.object({ face: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type QnAProps = z.infer<typeof qnaSchema>;

export const calcQnA: CalculateMetadataFunction<QnAProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, captions] = await Promise.all([probe(props.face.src || starterFootage.src), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : face?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, captions } } };
};

// Frames the words take to fade in when the question changes.
const FADE = 4;

const Box: React.FC<{ p: QnAProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const askFrom = Math.round(p.ask.at * fps);
  const asking = p.ask.text !== "" && frame >= askFrom;
  // The question you're on: the last one that has started.
  const i = p.questions.reduce((cur, q, k) => (frame >= Math.round(q.at * fps) ? k : cur), -1);
  if (i < 0 && !asking) return null;
  const from = asking ? askFrom : Math.round(p.questions[i].at * fps);
  const q = asking ? null : p.questions[i];
  const text = q ? q.text : p.ask.text;
  const first = Math.round(p.questions[0].at * fps);
  const words = from === 0 ? 1 : ramp(frame, from, FADE);
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: p.top,
        padding: "28px 40px 32px",
        borderRadius: 28,
        background: asking ? C.accent : C.text,
        opacity: first === 0 ? 1 : ramp(frame, first, FADE),
      }}
    >
      <div style={{ opacity: words }}>
        <div style={{ fontFamily, fontSize: text.length > 90 ? 44 : text.length > 50 ? 50 : 58, fontWeight: 800, lineHeight: 1.14, letterSpacing: -0.5, color: asking ? C.text : C.bg }}>
          {asking ? emphasis(text, C.bg) : text}
        </div>
        {q?.from ? <div style={{ fontFamily: MONO, fontSize: 24, marginTop: 14, color: `color-mix(in srgb, ${C.bg} 55%, ${C.text})` }}>{q.from}</div> : null}
      </div>
    </div>
  );
};

export const QnA: React.FC<QnAProps> = (p) => {
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <FaceVideo src={p.face.src || starterFootage.src} file={m?.face ?? fallback} w={WIDTH} h={HEIGHT} focusY={p.face.focusY} zoom={p.face.zoom} />
      <Box p={p} />
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={[]} top={p.captionTop} /> : null}
    </AbsoluteFill>
  );
};
