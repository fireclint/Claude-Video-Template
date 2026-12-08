import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, EXIT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { Kinetic } from "../../shared/Kinetic";
import { Layout, PanelSlide, SPLIT, SplitPanel, SplitShift } from "../../shared/layout";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import { CheckIcon } from "../../shared/ui";
import starterFootage from "../../starter/data/footage.json";
import { FaceVideo, Hook, captionWords, faceSchema, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// A quiz: each question and its options fill the panel above you, a ring counts down the thinking
// time, then the right answer lights up. Ends on a line that asks for comments. Check every answer.

export const quizSchema = z.object({
  sfx: z.boolean(),
  face: faceSchema,
  hook: hookSchema,
  // Each question from `at`: the options come in, `think` seconds tick down, then `answer` (counting from 0) lights up.
  questions: z.array(
    z.object({
      at: z.number().min(0),
      question: z.string(),
      options: z.array(z.string()).min(2).max(4),
      answer: z.number().int().min(0).max(3),
      think: z.number().min(0.5).max(15),
    }),
  ),
  // The closing line, from `at`: "How many did you get?". Empty = none.
  outro: z.object({ text: z.string(), at: z.number().min(0) }),
  // How far you slide down under the panel, in pixels.
  shift: z.number().min(0).max(1200),
  look: captionLookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in face.
  captions: z.string(),
  seconds: z.number().min(0),
  measured: z.object({ face: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type QuizProps = z.infer<typeof quizSchema>;

export const calcQuiz: CalculateMetadataFunction<QuizProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, captions] = await Promise.all([probe(props.face.src || starterFootage.src), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : face?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, captions } } };
};

const LETTERS = "ABCD";
const RING = 54;
// The options come in this long after the question.
const LEAD = 0.4;

const revealAt = (q: QuizProps["questions"][number]) => q.at + LEAD + q.think;

const Question: React.FC<{ q: QuizProps["questions"][number]; n: number; until: number }> = ({ q, n, until }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const from = Math.round(q.at * fps);
  const end = Math.round(until * fps);
  if (frame < from || frame >= end) return null;
  const a = ramp(frame, from, 9, EASE_OUT) * (1 - ramp(frame, end - EXIT, EXIT, EASE_IN));
  const optsAt = from + Math.round(LEAD * fps);
  const reveal = Math.round(revealAt(q) * fps);
  const shown = ramp(frame, reveal, 8, OVERSHOOT);
  const left = interpolate(frame, [optsAt, reveal], [1, 0], clamp);
  const secs = Math.ceil(left * q.think - 1e-6);
  const optTop = SPLIT.top + 170;
  const optH = Math.min(104, (SPLIT.bottom - optTop - (q.options.length - 1) * 16) / q.options.length);
  const circ = 2 * Math.PI * RING;
  return (
    <AbsoluteFill style={{ opacity: Math.min(1, a * 1.5), transform: `translateX(${(1 - a) * 80}px)` }}>
      <div style={{ position: "absolute", left: 60, top: SPLIT.top, width: 780, fontFamily: MONO, fontSize: 28, fontWeight: 700, letterSpacing: 3, color: C.accentLight }}>QUESTION {n}</div>
      <div style={{ position: "absolute", left: 60, top: SPLIT.top + 44, width: 800, fontSize: q.question.length > 40 ? 46 : 54, fontWeight: 800, letterSpacing: -0.8, lineHeight: 1.12 }}>{q.question}</div>
      {/* The thinking time */}
      <div style={{ position: "absolute", right: 50, top: SPLIT.top, width: RING * 2 + 20, height: RING * 2 + 20 }}>
        <svg width={RING * 2 + 20} height={RING * 2 + 20} style={{ position: "absolute", inset: 0 }}>
          <circle cx={RING + 10} cy={RING + 10} r={RING} fill="none" stroke={C.line} strokeWidth={12} />
          <circle cx={RING + 10} cy={RING + 10} r={RING} fill="none" stroke={frame >= reveal ? C.green : C.accent} strokeWidth={12} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - left)} transform={`rotate(-90 ${RING + 10} ${RING + 10})`} />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 50, fontWeight: 700 }}>
          {frame >= reveal ? <CheckIcon size={56} color={C.green} stroke={3.6} /> : secs}
        </div>
      </div>
      {q.options.map((o, i) => {
        const inn = ramp(frame, optsAt + i * 3, 8, EASE_OUT);
        const right = i === q.answer;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 60,
              right: 60,
              top: optTop + i * (optH + 16),
              height: optH,
              display: "flex",
              alignItems: "center",
              gap: 24,
              padding: "0 24px 0 16px",
              boxSizing: "border-box",
              borderRadius: 22,
              background: right && shown > 0 ? `color-mix(in srgb, ${C.green} ${Math.round(Math.min(1, shown) * 100)}%, ${C.card})` : C.card,
              border: `3px solid ${right && shown > 0.5 ? C.green : C.line}`,
              opacity: inn * (!right && shown > 0 ? 1 - 0.55 * shown : 1),
              transform: `translateY(${(1 - inn) * 24}px) scale(${right ? 1 + 0.03 * shown : 1})`,
            }}
          >
            <div style={{ width: optH - 28, height: optH - 28, borderRadius: 14, flexShrink: 0, background: right && shown > 0.5 ? C.bg : C.cardRaised, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 36, fontWeight: 700 }}>
              {LETTERS[i]}
            </div>
            <div style={{ flex: 1, fontSize: 44, fontWeight: 700, color: right && shown > 0.5 ? C.bg : C.text }}>{o}</div>
            {right && shown > 0.5 ? <CheckIcon size={52} color={C.bg} stroke={3.8} /> : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const Outro: React.FC<{ text: string; at: number }> = ({ text, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!text || frame < at * fps) return null;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: SPLIT.top, bottom: HEIGHT - SPLIT.bottom, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Kinetic text={text} fontSize={text.length > 24 ? 80 : 96} delay={at * fps} />
    </div>
  );
};

export const Quiz: React.FC<QuizProps> = (p) => {
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  const layout: Layout = [
    { at: 0, mode: "face" },
    { at: p.hook.text ? p.hook.seconds : 0, mode: "split", instant: !p.hook.text },
  ];
  const qs = p.questions;
  // Each question stays up until the next one (or the outro) starts.
  const until = (i: number) => qs[i + 1]?.at ?? (p.outro.text ? p.outro.at : Infinity);
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <SplitShift layout={layout} shift={p.shift}>
        <FaceVideo src={p.face.src || starterFootage.src} file={m?.face ?? fallback} w={WIDTH} h={HEIGHT} focusY={p.face.focusY} zoom={p.face.zoom} />
      </SplitShift>
      <SplitPanel layout={layout} />
      <PanelSlide layout={layout}>
        {qs.map((q, i) => (
          <Question key={i} q={q} n={i + 1} until={until(i)} />
        ))}
        <Outro text={p.outro.text} at={p.outro.at} />
      </PanelSlide>
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []} top={SPLIT.captionTop} /> : null}
      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={1250} scrim={HEIGHT} />
      {p.sfx ? (
        <>
          {qs.flatMap((q, i) => {
            const opts = Math.round((q.at + LEAD) * fps);
            const reveal = Math.round(revealAt(q) * fps);
            const ticks = [];
            for (let f = reveal - fps; f > opts; f -= fps) ticks.push(f);
            return [
              <Sequence key={`w${i}`} name="sfx whoosh" from={Math.max(0, Math.round(q.at * fps) - 2)} layout="none">
                <Audio src={staticFile("sfx/whoosh.wav")} volume={0.2} />
              </Sequence>,
              ...ticks.map((f) => (
                <Sequence key={`t${i}-${f}`} name="sfx tick" from={f} layout="none">
                  <Audio src={staticFile("sfx/tick.wav")} volume={0.3} />
                </Sequence>
              )),
              <Sequence key={`d${i}`} name="sfx ding" from={reveal} layout="none">
                <Audio src={staticFile("sfx/ding.wav")} volume={0.25} />
              </Sequence>,
            ];
          })}
        </>
      ) : null}
    </AbsoluteFill>
  );
};
