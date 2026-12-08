import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, OVERSHOOT, ramp, shake } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const countdownSchema = z.object({
  bg: bgSchema,
  // Counts down from this to 1.
  from: z.number().int().min(1).max(10),
  // Seconds each number stays.
  step: z.number().min(0.3).max(2),
  // Slams in after 1: "Go!", "Now". Empty = none.
  go: z.string(),
  // A small line above it: "Wait for it". Empty = none.
  label: z.string(),
  // Its middle, in pixels down the frame.
  y: z.number().optional(),
});

const R = 150;
const STROKE = 18;

// 3, 2, 1, go: each number slams into a ring that runs down before the next.
export const Countdown: React.FC<z.infer<typeof countdownSchema>> = ({ bg, from, step, go, label, y = 1060 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const per = Math.round(step * fps);
  const k = Math.floor(frame / per);
  const done = k >= from;
  const local = done ? frame - from * per : frame - k * per;
  const slam = ramp(local, 0, 8, OVERSHOOT);
  const n = from - k;
  const circ = 2 * Math.PI * R;
  const left = done ? 0 : 1 - local / per;
  const text = done ? go : String(n);
  if (done && !go) return <Stage bg={bg}>{null}</Stage>;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit }}>
        {label ? (
          <div style={{ position: "absolute", left: 0, right: 0, top: y - R - 90, textAlign: "center", fontFamily: MONO, fontSize: 36, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase", color: C.text, opacity: ramp(frame, 0, 6) }}>
            <span style={{ background: C.bg, padding: "6px 18px", borderRadius: 12 }}>{label}</span>
          </div>
        ) : null}
        <div
          style={{
            position: "absolute",
            left: 540 - R - STROKE,
            top: y - R - STROKE,
            width: (R + STROKE) * 2,
            height: (R + STROKE) * 2,
            transform: `translateX(${shake(local, 2, 10, 8)}px) scale(${1 - 0.2 * exit})`,
          }}
        >
          <svg width={(R + STROKE) * 2} height={(R + STROKE) * 2} style={{ position: "absolute", inset: 0, filter: soft(`drop-shadow(0 16px 30px color-mix(in srgb, #000 45%, transparent))`) }}>
            <circle cx={R + STROKE} cy={R + STROKE} r={R} fill={C.bg} stroke={C.line} strokeWidth={STROKE} />
            <circle
              cx={R + STROKE}
              cy={R + STROKE}
              r={R}
              fill="none"
              stroke={done ? C.highlight : C.accent}
              strokeWidth={STROKE}
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - (done ? 1 : left))}
              strokeLinecap="round"
              transform={`rotate(-90 ${R + STROKE} ${R + STROKE})`}
            />
          </svg>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: done ? fontFamily : MONO,
              fontSize: done ? (text.length > 4 ? 64 : 96) : 190,
              fontWeight: 900,
              color: done ? C.highlight : C.text,
              letterSpacing: done ? -1 : -6,
              opacity: 1 - ramp(local, per - 3, 3, EASE_IN) * (done ? 0 : 1),
              transform: `scale(${1.7 - 0.7 * slam})`,
            }}
          >
            {text}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
