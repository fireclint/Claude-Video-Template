import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { clamp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, HEIGHT, WIDTH, fontFamily } from "../../shared/theme";

export const textWallSchema = z.object({
  bg: bgSchema,
  // The word the wall is made of: your name, the brand, or the video's one big word. Short reads best.
  word: z.string(),
});

// 30 frames (1 second), fully covered from frame 13 to 17: put the cut at frame 15.
export const TEXT_WALL = { frames: 30, coveredFrom: 13, coveredTo: 17, cut: 15 };

const ROWS = 11;
const ROW_H = Math.ceil(HEIGHT / ROWS);
const SIZE = Math.round(ROW_H * 0.74);
const STAGGER = 0.4;
const MOVE = 9;
const SLIDE = Easing.inOut(Easing.cubic);
// The rows' colors, top to bottom, repeating: accent rows with light type, dark rows with accent type.
const TONES = [
  { band: C.accent, ink: C.text },
  { band: C.bg, ink: C.accentLight },
];

// Rows of one word slide in from alternate sides until they fill the frame, then carry on across and off.
// The type inside each row keeps drifting the way its row moves.
export const TextWall: React.FC<z.infer<typeof textWallSchema>> = ({ bg, word }) => {
  const frame = useCurrentFrame();
  const text = `${(word || " ").toUpperCase()} • `;
  // Enough copies to cover the row while it drifts, whatever the word's length.
  const copies = Math.max(4, Math.ceil((WIDTH * 2.2) / Math.max(1, text.length * SIZE * 0.62)));
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        {Array.from({ length: ROWS }, (_, i) => {
          const dir = i % 2 ? -1 : 1;
          const inFrom = i * STAGGER;
          const outFrom = TEXT_WALL.coveredTo + i * STAGGER;
          const x =
            frame < outFrom
              ? interpolate(frame, [inFrom, inFrom + MOVE], [-dir * (WIDTH + 40), 0], { ...clamp, easing: SLIDE })
              : interpolate(frame, [outFrom, outFrom + MOVE], [0, dir * (WIDTH + 40)], { ...clamp, easing: SLIDE });
          const tone = TONES[i % TONES.length];
          const drift = dir * frame * 9 - (dir > 0 ? WIDTH * 0.6 : WIDTH * 0.2);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 0,
                top: i * ROW_H - 1,
                width: WIDTH,
                height: ROW_H + 2,
                background: tone.band,
                overflow: "hidden",
                transform: `translateX(${x}px)`,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  height: ROW_H + 2,
                  left: 0,
                  display: "flex",
                  alignItems: "center",
                  whiteSpace: "nowrap",
                  fontFamily,
                  fontWeight: 900,
                  fontSize: SIZE,
                  letterSpacing: -SIZE * 0.02,
                  lineHeight: 1,
                  color: tone.ink,
                  transform: `translateX(${drift}px)`,
                }}
              >
                {text.repeat(copies)}
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </Stage>
  );
};
