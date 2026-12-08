import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { Star } from "../../shared/ui";
import { cardStyle, useExit } from "../kit";

export const ratingSchema = z.object({
  bg: bgSchema,
  // The real average, out of five. Only from a real rating, with where it's from.
  score: z.number().min(0).max(5),
  // Under the stars: "from 2,314 reviews".
  label: z.string(),
  // Where the rating is from. Empty = none.
  source: z.string(),
  top: z.number().optional(),
});

const STAR = 92;
const EMPTY = `color-mix(in srgb, ${C.text} 24%, ${C.bg})`;

// The score counts up while five stars fill in beside it, to the exact fraction.
export const Rating: React.FC<z.infer<typeof ratingSchema>> = ({ bg, score, label, source, top = 1000 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const cardIn = ramp(frame, 0, 9, EASE_OUT);
  const fill = ramp(frame, 6, 26, EASE_OUT);
  const value = score * fill;
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <div
          style={{
            ...cardStyle,
            position: "absolute",
            left: 70,
            width: 940,
            top,
            padding: "34px 40px 30px",
            display: "flex",
            alignItems: "center",
            gap: 36,
            fontFamily,
            color: C.text,
            opacity: cardIn * (1 - exit),
            transform: `translateY(${(1 - cardIn) * 40 + exit * 24}px)`,
            boxShadow: soft(`0 20px 50px color-mix(in srgb, #000 40%, transparent)`),
          }}
        >
          <div style={{ fontSize: 150, fontWeight: 900, lineHeight: 0.9, letterSpacing: -5, fontVariantNumeric: "tabular-nums" }}>{value.toFixed(1)}</div>
          <div>
            <div style={{ display: "flex", gap: 10 }}>
              {[0, 1, 2, 3, 4].map((i) => {
                const pop = ramp(frame, 6 + i * 4, 8, OVERSHOOT);
                return (
                  <div key={i} style={{ transform: `scale(${0.6 + 0.4 * pop})` }}>
                    <Star size={STAR} fill={Math.max(0, Math.min(1, value - i))} empty={EMPTY} />
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 40, fontWeight: 700, marginTop: 10, opacity: ramp(frame, 18, 8) }}>{label}</div>
            {source ? <div style={{ fontFamily: MONO, fontSize: 26, color: C.accentLight, marginTop: 6, opacity: ramp(frame, 24, 8) }}>{source}</div> : null}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
