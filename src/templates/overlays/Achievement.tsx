import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, SAFE_TOP, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const achievementSchema = z.object({
  bg: bgSchema,
  // The small line: "Achievement unlocked", "New record".
  label: z.string(),
  // What was done: "First 1,000 followers". Only something that really happened.
  title: z.string(),
  top: z.number().optional(),
});

const TROPHY = "M7 2.5h10v2h3.5V8a4.5 4.5 0 0 1-4.6 4.5A5.5 5.5 0 0 1 13 15.3V18h3.5v3.5h-9V18H11v-2.7a5.5 5.5 0 0 1-2.9-2.8A4.5 4.5 0 0 1 3.5 8V4.5H7v-2zm-1.5 4V8A2.5 2.5 0 0 0 7.2 10.4 6 6 0 0 1 7 9V6.5H5.5zm13 0H17V9a6 6 0 0 1-.2 1.4A2.5 2.5 0 0 0 18.5 8V6.5z";

// A game-style toast drops in from the top: a trophy with a ring bursting off it, and what was unlocked.
export const Achievement: React.FC<z.infer<typeof achievementSchema>> = ({ bg, label, title, top = SAFE_TOP }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const drop = ramp(frame, 0, 11, OVERSHOOT);
  const icon = ramp(frame, 6, 9, OVERSHOOT);
  const ring = ramp(frame, 8, 16, EASE_OUT);
  const text = ramp(frame, 9, 9, EASE_OUT);
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ alignItems: "center" }}>
        <div
          style={{
            position: "absolute",
            top,
            display: "flex",
            alignItems: "center",
            gap: 26,
            padding: "16px 40px 16px 16px",
            borderRadius: 999,
            background: C.bg,
            border: `3px solid ${C.highlight}`,
            boxShadow: soft(`0 20px 50px color-mix(in srgb, #000 45%, transparent)`),
            fontFamily,
            color: C.text,
            opacity: ramp(frame, 0, 3) * (1 - exit),
            transform: `translateY(${(1 - drop) * -200 - exit * 60}px)`,
          }}
        >
          <div style={{ position: "relative", width: 96, height: 96, flexShrink: 0 }}>
            {ring > 0 && ring < 1 ? (
              <div style={{ position: "absolute", inset: -40 * ring, borderRadius: "50%", border: `6px solid ${C.highlight}`, opacity: 1 - ring }} />
            ) : null}
            <div style={{ width: 96, height: 96, borderRadius: 48, background: C.highlight, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${icon}) rotate(${(1 - icon) * -40}deg)` }}>
              <svg width={56} height={56} viewBox="0 0 24 24">
                <path d={TROPHY} fill={C.bg} fillRule="evenodd" />
              </svg>
            </div>
          </div>
          <div style={{ opacity: text, transform: `translateX(${(1 - text) * 20}px)`, maxWidth: 680 }}>
            <div style={{ fontFamily: MONO, fontSize: 26, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase", color: C.highlight }}>{label}</div>
            <div style={{ fontSize: title.length > 26 ? 40 : 48, fontWeight: 800, letterSpacing: -0.6, lineHeight: 1.1, marginTop: 6 }}>{title}</div>
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
