import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const stickerSchema = z.object({
  bg: bgSchema,
  // A word or two: "Part 2", "New", "Wait for it".
  text: z.string(),
  // accent: your accent color. highlight: the rare highlight color. light: white.
  tone: z.enum(["accent", "highlight", "light"]).optional(),
  // Centre of the sticker, in frame pixels.
  x: z.number().optional(),
  y: z.number().optional(),
  // Tilt in degrees.
  rotate: z.number().optional(),
  size: z.number().optional(),
});

const TONES = {
  accent: { bg: C.accent, fg: C.text },
  highlight: { bg: C.highlight, fg: C.bg },
  light: { bg: C.text, fg: C.bg },
};

// A tilted label that slaps on with a spin, holds still, and shrinks away at the end.
export const Sticker: React.FC<z.infer<typeof stickerSchema>> = ({ bg, text, tone = "highlight", x = 300, y = 360, rotate = -6, size = 88 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const pop = ramp(frame, 0, 9, OVERSHOOT);
  const spin = interpolate(pop, [0, 1], [rotate - 18, rotate]);
  const t = TONES[tone];
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <div
          style={{
            position: "absolute",
            left: x,
            top: y,
            opacity: ramp(frame, 0, 2) * (1 - exit),
            transform: `translate(-50%, -50%) rotate(${spin}deg) scale(${pop * (1 - 0.2 * exit)})`,
          }}
        >
          <div
            style={{
              background: t.bg,
              color: t.fg,
              fontFamily,
              fontWeight: 900,
              fontSize: size,
              lineHeight: 1,
              letterSpacing: -size * 0.02,
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              padding: `${size * 0.2}px ${size * 0.38}px ${size * 0.24}px`,
              borderRadius: size * 0.2,
              border: `${Math.round(size * 0.07)}px solid ${C.bg}`,
              boxShadow: `${size * 0.09}px ${size * 0.09}px 0 ${C.bg}`,
            }}
          >
            {text}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
