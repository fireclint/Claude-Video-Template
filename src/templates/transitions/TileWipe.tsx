import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { clamp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, HEIGHT, WIDTH } from "../../shared/theme";

export const tileWipeSchema = z.object({
  bg: bgSchema,
  // Where the tiles start popping from, in frame pixels: a face, a product, a corner (0, 0).
  x: z.number(),
  y: z.number(),
});

// 30 frames (1 second), fully covered from frame 13 to 16: put the cut at frame 15.
export const TILE_WIPE = { frames: 30, coveredFrom: 13, coveredTo: 16, cut: 15 };

const COLS = 6;
const TILE = WIDTH / COLS;
const ROWS = Math.ceil(HEIGHT / TILE);
// The farthest tile starts this many frames after the first.
const SPREAD = 6;
const POP = 5;
const POP_EASE = Easing.out(Easing.cubic);
const SHRINK_EASE = Easing.in(Easing.cubic);

// A grid of squares pops in, nearest first, from a point (an accent square leading each dark one) until
// the frame is solid; then they shrink away in the same order to show the next clip.
export const TileWipe: React.FC<z.infer<typeof tileWipeSchema>> = ({ bg, x, y }) => {
  const frame = useCurrentFrame();
  const far = Math.max(...[[0, 0], [WIDTH, 0], [0, HEIGHT], [WIDTH, HEIGHT]].map(([cx, cy]) => Math.hypot(cx - x, cy - y)));
  const tiles: React.ReactNode[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cx = (c + 0.5) * TILE;
      const cy = (r + 0.5) * TILE;
      const d = (Math.hypot(cx - x, cy - y) / far) * SPREAD;
      // Each layer grows in, holds, then shrinks: the accent one first in and last out, so it shows as an edge.
      const layer = (color: string, lead: number, key: string) => {
        const grow = interpolate(frame, [d + lead, d + lead + POP], [0, 1], { ...clamp, easing: POP_EASE });
        const shrink = interpolate(frame, [TILE_WIPE.coveredTo + d + (2 - lead), TILE_WIPE.coveredTo + d + (2 - lead) + POP], [1, 0], {
          ...clamp,
          easing: SHRINK_EASE,
        });
        const s = Math.min(grow, shrink);
        if (s <= 0) return null;
        return (
          <div
            key={key}
            style={{
              position: "absolute",
              left: c * TILE - 1,
              top: r * TILE - 1,
              width: TILE + 2,
              height: TILE + 2,
              background: color,
              borderRadius: (1 - s) * TILE * 0.5,
              transform: `scale(${s}) rotate(${(1 - s) * 45}deg)`,
            }}
          />
        );
      };
      tiles.push(layer(C.accent, 0, `a${r}-${c}`), layer(C.bg, 2, `b${r}-${c}`));
    }
  }
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ overflow: "hidden" }}>{tiles}</AbsoluteFill>
    </Stage>
  );
};
