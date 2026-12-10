import React from "react";
import { AbsoluteFill, Easing, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, WIDTH, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const questionDeckSchema = z.object({
  bg: bgSchema,
  // Printed on the backs of the cards: "Your questions", "Q&A".
  label: z.string(),
  // Each question, word for word as it was asked (only real ones), when its card flips over (seconds into
  // the clip), and who asked ("from @name", only with their OK; empty = none).
  questions: z.array(z.object({ at: z.number().min(0), text: z.string(), from: z.string() })).min(1).max(10),
  // Centre of the deck, in frame pixels down. The default sits in the SPLIT panel.
  y: z.number().optional(),
});

const W = 800;
const H = 440;
// Frames to flip a card over, and to toss the last one away.
const FLIP = 14;
const TOSS = 14;
const FLIP_EASE = Easing.inOut(Easing.cubic);

const Back: React.FC<{ label: string }> = ({ label }) => (
  <div style={{ position: "absolute", inset: 0, borderRadius: 30, background: C.accent, backfaceVisibility: "hidden", overflow: "hidden" }}>
    <div style={{ position: "absolute", inset: 22, borderRadius: 20, border: `4px dashed ${C.text}` }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 18, textAlign: "center", fontFamily, fontSize: 290, fontWeight: 900, lineHeight: 1, color: C.text }}>?</div>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 52, textAlign: "center", fontFamily: MONO, fontSize: 32, fontWeight: 700, letterSpacing: 6, textTransform: "uppercase", color: C.text }}>{label}</div>
  </div>
);

const Face: React.FC<{ n: number; text: string; from: string }> = ({ n, text, from }) => {
  const size = text.length > 90 ? 44 : text.length > 50 ? 52 : 62;
  return (
    <div style={{ position: "absolute", inset: 0, borderRadius: 30, background: C.text, backfaceVisibility: "hidden", transform: "rotateY(180deg)", overflow: "hidden", padding: "30px 44px", boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ background: C.accent, color: C.text, borderRadius: 16, padding: "4px 16px", fontFamily: MONO, fontSize: 32, fontWeight: 800 }}>Q{n}</div>
        {from ? <div style={{ fontFamily: MONO, fontSize: 26, color: `color-mix(in srgb, ${C.bg} 55%, ${C.text})` }}>{from}</div> : null}
      </div>
      {/* An index card's rule under the heading. */}
      <div style={{ height: 4, borderRadius: 2, background: C.accentLight, margin: "20px 0 0" }} />
      <div style={{ flex: 1, display: "flex", alignItems: "center", fontFamily, fontSize: size, fontWeight: 800, lineHeight: 1.14, letterSpacing: -0.6, color: C.bg }}>{text}</div>
    </div>
  );
};

// A deck of question cards, face down. On each cue the top card flips over to show a question, and on
// the next the answered card is tossed aside as the next one flips. For answering followers' questions.
export const QuestionDeck: React.FC<z.infer<typeof questionDeckSchema>> = ({ bg, label, questions, y = SPLIT.top + H / 2 + 24 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const enter = ramp(frame, 0, 12, OVERSHOOT);
  const starts = questions.map((q) => Math.round(q.at * fps));
  // Cards tossed so far (counting one mid-toss), so the rest of the deck steps up behind.
  const tossed = starts.slice(1).reduce((n, s) => n + ramp(frame, s, TOSS * 0.6, EASE_OUT), 0);
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: Math.min(1, enter * 3) * (1 - exit), perspective: 1800, perspectiveOrigin: `${WIDTH / 2}px ${y}px` }}>
        {questions.map((q, i) => {
          const depth = i - tossed;
          if (depth > 3) return null;
          // Each card flips on its cue, a moment after the one before is tossed.
          const flipAt = starts[i] + (i > 0 ? 4 : 0);
          const flip = ramp(frame, flipAt, FLIP, FLIP_EASE);
          const tossAt = i + 1 < questions.length ? starts[i + 1] : Infinity;
          const toss = Number.isFinite(tossAt) ? ramp(frame, tossAt, TOSS, EASE_IN) : 0;
          if (toss >= 1) return null;
          const stack = Math.max(0, depth);
          const lift = Math.sin(Math.PI * flip) * 0.06;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: (WIDTH - W) / 2,
                top: y - H / 2,
                width: W,
                height: H,
                zIndex: 100 - i,
                transformStyle: "preserve-3d",
                transform: `translate(${-toss * 1100}px, ${stack * 16 + (1 - enter) * 120 - toss * 180}px) rotate(${-toss * 26 + (i % 2 ? 1.2 : -1.2) * Math.min(1, stack)}deg) scale(${(1 - stack * 0.035) * (1 + lift)}) rotateY(${flip * 180}deg)`,
              }}
            >
              <Back label={label} />
              <Face n={i + 1} text={q.text} from={q.from} />
            </div>
          );
        })}
      </AbsoluteFill>
    </Stage>
  );
};
