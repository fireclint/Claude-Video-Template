import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, ramp, shake } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { outline } from "../../shared/ui";
import { useExit } from "../kit";

export const echoWordSchema = z.object({
  bg: bgSchema,
  // One short word, or two: "BOLD.", "Again.", "Louder".
  text: z.string(),
  // light: white. accent: your accent color. highlight: the rare highlight color.
  tone: z.enum(["light", "accent", "highlight"]),
  // How many outline copies sit above it, and the same below.
  copies: z.number().int().min(1).max(3),
  // Centre of the word, in frame pixels down. The default sits on the chest, under the face.
  y: z.number().optional(),
});

const COLORS = { light: C.text, accent: C.accent, highlight: C.highlight };
// The frame the solid word lands.
const LAND = 8;
const FADE = [1, 0.6, 0.32];

// Outlined copies of a word rush in from above and below and stack up around it as the solid word slams
// down in the middle; on the way out they fold back into it.
export const EchoWord: React.FC<z.infer<typeof echoWordSchema>> = ({ bg, text, tone, copies, y = 1000 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const chars = Math.max(1, [...text].length);
  const size = Math.min(210, 940 / (chars * 0.66));
  const step = size * 0.9;
  const color = COLORS[tone];
  const gather = ramp(frame, 0, LAND + 3, EASE_OUT);
  const fold = ramp(frame, 0, 1) * exit;
  const land = ramp(frame, LAND - 3, 6, EASE_IN);
  const settle = 1 - ramp(frame, LAND + 2, 7, EASE_OUT);
  const solidScale = interpolate(land, [0, 1], [1.7, 1]) * (1 + 0.05 * settle * (frame >= LAND + 2 ? 1 : 0));
  const dx = shake(frame, LAND + 2, 12, 10);
  const word: React.CSSProperties = {
    position: "absolute",
    left: 0,
    right: 0,
    textAlign: "center",
    fontFamily,
    fontWeight: 900,
    fontSize: size,
    lineHeight: 1,
    letterSpacing: -size * 0.03,
    textTransform: "uppercase",
    whiteSpace: "nowrap",
  };
  const echoes: React.ReactNode[] = [];
  for (let k = 1; k <= copies; k++) {
    for (const side of [-1, 1]) {
      const spread = interpolate(gather, [0, 1], [3.4, 1]) * (1 - fold);
      echoes.push(
        <div
          key={`${k}${side}`}
          style={{
            ...word,
            top: y + side * k * step * spread,
            // Dark letters ringed in the word's color. (A text stroke would trace the font's overlapping
            // contours inside the letters.)
            color: C.bg,
            textShadow: outline(Math.max(4, size * 0.028), color),
            // See-through copies smear a chroma key, so on green they're all solid.
            opacity: ramp(frame, 0, 3) * (bg === "green" ? 1 : FADE[k - 1]) * (1 - exit),
            transform: `translate(${dx * (1 - k * 0.25)}px, -50%)`,
          }}
        >
          {text}
        </div>,
      );
    }
  }
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ transform: `scale(${1 - 0.15 * exit})`, transformOrigin: `50% ${y}px` }}>
        {echoes}
        {frame >= LAND - 3 ? (
          <div
            style={{
              ...word,
              top: y,
              color,
              textShadow: outline(Math.max(6, size * 0.05)),
              opacity: Math.min(1, land * 2) * (1 - exit),
              transform: `translate(${dx}px, -50%) scale(${solidScale})`,
            }}
          >
            {text}
          </div>
        ) : null}
      </AbsoluteFill>
    </Stage>
  );
};
