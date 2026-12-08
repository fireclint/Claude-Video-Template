import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, ramp, shake } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { outline } from "../../shared/ui";
import { useExit } from "../kit";

export const wordSlamSchema = z.object({
  bg: bgSchema,
  // One to three words, short and loud: "WAIT.", "Stop.", "100%".
  text: z.string(),
  // light: white. accent: your accent color. highlight: the rare highlight color.
  tone: z.enum(["light", "accent", "highlight"]).optional(),
  // Centre of the word, in frame pixels down. The default sits on the chest, under the face.
  y: z.number().optional(),
});

const COLORS = { light: C.text, accent: C.accent, highlight: C.highlight };
// The frame the word hits.
const IMPACT = 5;

// A word that drops onto the screen from close up, hits with a shake and a burst of lines, and holds.
export const WordSlam: React.FC<z.infer<typeof wordSlamSchema>> = ({ bg, text, tone = "light", y = 960 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const size = Math.min(240, 960 / Math.max(1, [...text].length * 0.64));
  const fall = ramp(frame, 0, IMPACT, EASE_IN);
  const settle = 1 - ramp(frame, IMPACT, 7, EASE_OUT);
  const scale = interpolate(fall, [0, 1], [2.9, 1]) * (1 + 0.07 * settle * (frame >= IMPACT ? 1 : 0)) * (1 - 0.25 * exit);
  const dx = shake(frame, IMPACT, 18, 12);
  const dy = shake(frame + 3, IMPACT, 10, 12);
  // Burst: short strokes flung out from around the word at impact.
  const burst = ramp(frame, IMPACT, 11, EASE_OUT);
  const rx = ([...text].length * size * 0.33) + 70;
  const ry = size * 0.62 + 40;
  const lineColor = tone === "light" ? C.accent : C.text;

  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit }}>
        {frame >= IMPACT && burst < 1
          ? Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2 + 0.2;
              const d = 1 + 0.35 * burst;
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: 540 + Math.cos(a) * rx * d,
                    top: y + Math.sin(a) * ry * d,
                    width: 64 * (1 - burst * 0.6),
                    height: 12,
                    borderRadius: 6,
                    background: lineColor,
                    opacity: 1 - burst,
                    transform: `translate(-50%, -50%) rotate(${a}rad)`,
                  }}
                />
              );
            })
          : null}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: y,
            display: "flex",
            justifyContent: "center",
            opacity: ramp(frame, 0, 2),
            transform: `translate(${dx}px, calc(-50% + ${dy}px)) scale(${scale})`,
          }}
        >
          <div
            style={{
              fontFamily,
              fontWeight: 900,
              fontSize: size,
              lineHeight: 1,
              letterSpacing: -size * 0.03,
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              color: COLORS[tone],
              textShadow: outline(Math.max(6, size * 0.055)),
            }}
          >
            {text}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
