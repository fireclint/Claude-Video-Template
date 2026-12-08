import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { clamp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C } from "../../shared/theme";

export const blockWipeSchema = z.object({
  bg: bgSchema,
  // Which way the bands sweep.
  direction: z.enum(["right", "left"]),
});

// 30 frames (1 second). The frame is fully covered from BLOCK_WIPE.coveredFrom to BLOCK_WIPE.coveredTo:
// put the cut between two clips at the middle, frame 15.
export const BLOCK_WIPE = { frames: 30, coveredFrom: 8, coveredTo: 21, cut: 15 };

// Bottom to top. The top band is what shows at the cut, the rest flash past either side of it.
const BANDS = [C.accent, C.accentLight, C.cardRaised, C.bg];
const STAGGER = 2;
const MOVE = 8;
const SWEEP = Easing.inOut(Easing.cubic);
// Each band is a slanted block wide enough to cover the frame at rest (x = REST).
const W = 2000;
const REST = -460;
const SLANT = -12;

// Slanted color bands sweep across the frame and off the other side, revealing the next clip.
export const BlockWipe: React.FC<z.infer<typeof blockWipeSchema>> = ({ bg, direction }) => {
  const frame = useCurrentFrame();
  const n = BANDS.length;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ overflow: "hidden", transform: direction === "left" ? "scaleX(-1)" : undefined }}>
        {BANDS.map((color, i) => {
          const inFrom = i * STAGGER;
          // The top band leaves first, so the colors cascade back down to the next clip.
          const outFrom = n * STAGGER + 7 + (n - 1 - i) * STAGGER;
          const x =
            frame < outFrom
              ? interpolate(frame, [inFrom, inFrom + MOVE], [-2400, REST], { ...clamp, easing: SWEEP })
              : interpolate(frame, [outFrom, outFrom + MOVE], [REST, 1500], { ...clamp, easing: SWEEP });
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                top: -40,
                bottom: -40,
                left: 0,
                width: W,
                background: color,
                transform: `translateX(${x}px) skewX(${SLANT}deg)`,
              }}
            />
          );
        })}
      </AbsoluteFill>
    </Stage>
  );
};
