import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { useExit, wrapText } from "../kit";

export const questionJarSchema = z.object({
  bg: bgSchema,
  // The word on the jar's label.
  label: z.string(),
  // Each question, word for word as it was asked (only real ones), and when its slip comes out of the
  // jar (seconds into the clip).
  questions: z.array(z.object({ at: z.number().min(0), text: z.string() })).min(1).max(10),
  // Where the jar stands: the middle of its base, in frame pixels.
  jar: z.object({ x: z.number(), y: z.number() }),
  // Where the unfolded note lands: its centre, in frame pixels.
  note: z.object({ x: z.number(), y: z.number() }),
});

// The jar, drawn in a 300×380 box whose bottom middle is its base.
const JW = 300;
const JH = 380;
const NOTE_W = 640;
const SIZE = 52;
const PAD = 44;
// Frames a slip takes to fly out, to unfold each way, and to be crumpled away.
const FLY = 16;
const UNFOLD = 7;
const CRUMPLE = 12;
const SLIPS = 18;
const FLIGHT = Easing.inOut(Easing.cubic);

// A jar of folded paper slips. On each cue the lid pops, a slip flies out and unfolds into a note with
// a question on it; on the next, that note is crumpled away as the next slip comes out. For answering
// followers' questions, "pick a question" games and AMAs.
export const QuestionJar: React.FC<z.infer<typeof questionJarSchema>> = ({ bg, label, questions, jar, note }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const rise = ramp(frame, 0, 12, OVERSHOOT);
  const starts = questions.map((q) => Math.round(q.at * fps));
  const out = starts.filter((s) => frame >= s).length;
  // The lid pops up as each slip comes out.
  const lid = Math.max(0, ...starts.map((s) => ramp(frame, s - 3, 5, EASE_OUT) * (1 - ramp(frame, s + 8, 8, EASE_IN))));
  const colors = [C.text, C.accentLight, C.highlight];
  const slips = Array.from({ length: SLIPS }, (_, k) => {
    const r = (s: string) => random(`slip${k}${s}`);
    // A pile from the bottom up; the top slips go first, one per question.
    return { x: 70 + r("x") * 160, y: 352 - (k / SLIPS) * 170 - r("y") * 14, rot: (r("r") - 0.5) * 80, color: colors[k % 3], gone: k >= SLIPS - out };
  });
  const mouth = { x: jar.x, y: jar.y - JH + 40 };
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit }}>
        {/* The jar */}
        <svg width={JW} height={JH} viewBox={`0 0 ${JW} ${JH}`} style={{ position: "absolute", left: jar.x - JW / 2, top: jar.y - JH, overflow: "visible", transform: `translateY(${(1 - rise) * 260}px)` }}>
          <defs>
            <clipPath id="question-jar-body">
              <rect x={20} y={70} width={260} height={306} rx={58} />
            </clipPath>
          </defs>
          <rect x={20} y={70} width={260} height={306} rx={58} fill={C.bg} />
          <g clipPath="url(#question-jar-body)">
            {slips.map((s, k) =>
              s.gone ? null : (
                <g key={k} transform={`translate(${s.x} ${s.y}) rotate(${s.rot})`}>
                  <rect x={-28} y={-14} width={56} height={28} rx={4} fill={s.color} stroke={C.bg} strokeWidth={3} />
                </g>
              ),
            )}
          </g>
          <rect x={20} y={70} width={260} height={306} rx={58} fill="none" stroke={C.text} strokeWidth={9} />
          {/* A shine down the glass. */}
          <rect x={42} y={200} width={14} height={110} rx={7} fill={C.text} />
          <rect x={50} y={118} width={200} height={62} rx={12} fill={C.text} />
          <text x={150} y={160} textAnchor="middle" fontFamily={MONO} fontSize={Math.min(32, 300 / Math.max(1, label.length))} fontWeight={800} letterSpacing={1} fill={C.bg}>
            {label.toUpperCase()}
          </text>
          <g transform={`translate(${150 + lid * 30} ${46 - lid * 46}) rotate(${lid * 18})`}>
            <rect x={-96} y={-24} width={192} height={48} rx={14} fill={C.accent} stroke={C.text} strokeWidth={6} />
          </g>
        </svg>
        {/* The slips: flying out, unfolding, then crumpled away */}
        {questions.map((q, i) => {
          const start = starts[i];
          const next = i + 1 < questions.length ? starts[i + 1] : Infinity;
          if (frame < start) return null;
          const crumple = Number.isFinite(next) ? ramp(frame, next, CRUMPLE, EASE_IN) : 0;
          if (crumple >= 1) return null;
          const t = ramp(frame, start, FLY, FLIGHT);
          const lines = wrapText(q.text, 800, SIZE, fontFamily, NOTE_W - PAD * 2);
          const noteH = lines.length * SIZE * 1.15 + PAD * 2;
          const wide = ramp(frame, start + FLY, UNFOLD, EASE_OUT);
          const tall = ramp(frame, start + FLY + UNFOLD - 2, UNFOLD, EASE_OUT);
          const w = interpolate(wide, [0, 1], [150, NOTE_W], clamp);
          const h = interpolate(tall, [0, 1], [70, noteH], clamp);
          const x = mouth.x + (note.x - mouth.x) * t;
          const y = mouth.y + (note.y - mouth.y) * t - Math.sin(Math.PI * t) * 260;
          const spin = (1 - t) * -320 - 3 * t;
          const words = ramp(frame, start + FLY + UNFOLD * 2 - 2, 8, EASE_OUT);
          const crease = `color-mix(in srgb, ${C.bg} 14%, ${C.text})`;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x - w / 2,
                top: y - h / 2,
                width: w,
                height: h,
                borderRadius: 10,
                background: C.text,
                boxShadow: `0 0 0 3px ${C.bg}`,
                overflow: "hidden",
                opacity: 1 - crumple * crumple,
                transform: `translateY(${crumple * 320}px) rotate(${spin + crumple * 220}deg) scale(${(0.6 + 0.4 * Math.min(1, t * 1.5)) * (1 - 0.85 * crumple)})`,
              }}
            >
              {/* The creases left by the folds. */}
              <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 3, marginLeft: -1.5, background: crease }} />
              <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 3, marginTop: -1.5, background: crease, opacity: tall }} />
              <div style={{ position: "absolute", left: PAD, right: PAD, top: PAD, fontFamily, fontSize: SIZE, fontWeight: 800, lineHeight: 1.15, letterSpacing: -0.5, color: C.bg, textAlign: "center", opacity: words, whiteSpace: "nowrap" }}>
                {lines.map((l, k) => (
                  <div key={k}>{l}</div>
                ))}
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </Stage>
  );
};
