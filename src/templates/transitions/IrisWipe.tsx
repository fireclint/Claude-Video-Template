import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { clamp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, HEIGHT, WIDTH } from "../../shared/theme";

export const irisWipeSchema = z.object({
  bg: bgSchema,
  // Where the circle opens from and closes to, in frame pixels: on a face, a product, a button.
  x: z.number(),
  y: z.number(),
});

// 30 frames (1 second), fully covered from frame 13 to 16: put the cut at frame 15.
export const IRIS_WIPE = { frames: 30, coveredFrom: 13, coveredTo: 16, cut: 15 };

const EASE = Easing.inOut(Easing.cubic);

// A ring with a hole: the area between radius r and radius hole.
const ring = (x: number, y: number, r: number, hole: number) => {
  const circle = (rad: number) => `M ${x - rad} ${y} a ${rad} ${rad} 0 1 0 ${rad * 2} 0 a ${rad} ${rad} 0 1 0 ${-rad * 2} 0 Z`;
  return r <= 0 ? "" : `${circle(r)} ${hole > 0 ? circle(Math.min(hole, r)) : ""}`;
};

// An accent circle grows from a point and a dark one follows it to fill the frame; then a hole opens
// from the same point, trailing an accent ring, and shows the next clip.
export const IrisWipe: React.FC<z.infer<typeof irisWipeSchema>> = ({ bg, x, y }) => {
  const frame = useCurrentFrame();
  const far = Math.max(...[[0, 0], [WIDTH, 0], [0, HEIGHT], [WIDTH, HEIGHT]].map(([cx, cy]) => Math.hypot(cx - x, cy - y))) + 20;
  const grow = (from: number, to: number) => interpolate(frame, [from, to], [0, far], { ...clamp, easing: EASE });
  const accent = grow(0, 11);
  const dark = grow(2, 13);
  const darkHole = grow(16, 27);
  const accentHole = grow(18, 29);
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
          {/* The dark layer sits on top, so the accent shows only as a ring at its edge. */}
          <path d={ring(x, y, accent, accentHole)} fill={C.accent} fillRule="evenodd" />
          <path d={ring(x, y, dark, darkHole)} fill={C.bg} fillRule="evenodd" />
        </svg>
      </AbsoluteFill>
    </Stage>
  );
};
