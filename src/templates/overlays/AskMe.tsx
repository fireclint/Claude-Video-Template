import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const askMeSchema = z.object({
  bg: bgSchema,
  // The sticker's heading: "Ask me anything", "Your questions".
  label: z.string(),
  // The question you're answering, word for word. Only a real one.
  question: z.string(),
  // Under it: "from @username". Empty = none.
  from: z.string(),
  top: z.number().optional(),
  rotate: z.number().optional(),
});

// A question sticker, for answering what followers asked: an accent heading on a card with the question.
export const AskMe: React.FC<z.infer<typeof askMeSchema>> = ({ bg, label, question, from, top = 900, rotate = -2 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const pop = ramp(frame, 0, 10, OVERSHOOT);
  const words = ramp(frame, 6, 8, EASE_OUT);
  const size = question.length > 70 ? 44 : question.length > 36 ? 50 : 58;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ alignItems: "center", fontFamily }}>
        <div
          style={{
            position: "absolute",
            top,
            width: 800,
            borderRadius: 36,
            overflow: "hidden",
            background: C.text,
            boxShadow: soft(`0 20px 46px color-mix(in srgb, #000 42%, transparent)`),
            opacity: ramp(frame, 0, 3) * (1 - exit),
            transform: `rotate(${rotate * (2 - pop)}deg) scale(${(0.6 + 0.4 * pop) * (1 - 0.12 * exit)})`,
          }}
        >
          <div style={{ background: C.accent, color: C.text, padding: "22px 30px", textAlign: "center", fontSize: 40, fontWeight: 800, letterSpacing: -0.4 }}>{label}</div>
          <div style={{ padding: "30px 40px 34px", textAlign: "center", color: C.bg }}>
            <div style={{ fontSize: size, fontWeight: 800, lineHeight: 1.15, letterSpacing: -0.6, opacity: words, transform: `translateY(${(1 - words) * 10}px)` }}>{question}</div>
            {from ? <div style={{ fontFamily: MONO, fontSize: 26, marginTop: 16, color: `color-mix(in srgb, ${C.bg} 55%, ${C.text})`, opacity: words }}>{from}</div> : null}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
