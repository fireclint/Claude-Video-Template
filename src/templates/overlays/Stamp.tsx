import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_IN, clamp, shake } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const stampSchema = z.object({
  bg: bgSchema,
  // One or two words: "Tested", "Approved", "Myth".
  text: z.string(),
  // accent, red, green or highlight.
  tone: z.enum(["accent", "red", "green", "highlight"]).optional(),
  // Its middle, in frame pixels, and its tilt in degrees.
  x: z.number().optional(),
  y: z.number().optional(),
  rotate: z.number().optional(),
  size: z.number().optional(),
});

const TONES = { accent: C.accentLight, red: C.red, green: C.green, highlight: C.highlight };
const HIT = 7;

// A rubber stamp that comes down hard: it drops from above the frame, lands with a jolt, and stays.
export const Stamp: React.FC<z.infer<typeof stampSchema>> = ({ bg, text, tone = "accent", x = 540, y = 1040, rotate = -9, size = 110 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const color = TONES[tone];
  const fall = interpolate(frame, [0, HIT], [0, 1], { ...clamp, easing: EASE_IN });
  const squash = frame >= HIT ? 1 - 0.05 * Math.sin(Math.min(1, (frame - HIT) / 6) * Math.PI) : 1;
  const scale = (2.6 - 1.6 * fall) * squash;
  const jolt = shake(frame, HIT, 9, 10);
  const border = Math.round(size * 0.08);
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <div
          style={{
            position: "absolute",
            left: x,
            top: y,
            opacity: Math.min(1, fall * 1.6) * (1 - exit),
            transform: `translate(-50%, -50%) translate(${jolt}px, ${jolt * 0.4}px) rotate(${rotate}deg) scale(${scale})`,
          }}
        >
          <div style={{ border: `${border}px solid ${color}`, borderRadius: size * 0.16, padding: border * 0.9 }}>
            <div
              style={{
                border: `${Math.max(3, Math.round(border * 0.4))}px solid ${color}`,
                borderRadius: size * 0.1,
                padding: `${size * 0.1}px ${size * 0.34}px ${size * 0.12}px`,
                color,
                fontFamily,
                fontSize: size,
                fontWeight: 900,
                lineHeight: 1,
                letterSpacing: size * 0.04,
                textTransform: "uppercase",
                whiteSpace: "nowrap",
                textShadow: `0 0 1px ${color}`,
              }}
            >
              {text}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
