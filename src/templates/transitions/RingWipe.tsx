import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { clamp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, HEIGHT, WIDTH } from "../../shared/theme";

export const ringWipeSchema = z.object({
  bg: bgSchema,
  // Where the rings burst from and open back out of, in frame pixels: a face, a product, a button.
  x: z.number(),
  y: z.number(),
});

// 30 frames (1 second), fully covered from frame 13 to 16: put the cut at frame 15.
export const RING_WIPE = { frames: 30, coveredFrom: 13, coveredTo: 16, cut: 15 };

const EASE = Easing.inOut(Easing.quad);
// Each disc takes this many frames to reach the corners, starting this many after the one under it.
const GROW = 7;
const STAGGER = 1.5;

const circle = (x: number, y: number, r: number) => `M ${x - r} ${y} a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 ${-r * 2} 0 Z`;
const ring = (x: number, y: number, r: number, hole: number) => (r <= 0 ? "" : `${circle(x, y, r)} ${hole > 0 ? circle(x, y, Math.min(hole, r)) : ""}`);

// Discs in your colors burst out of a point one after another, so their edges stack up as rings, until
// the last (dark) one covers the frame. Then holes open from the same point, top disc first, and the
// rings race back out to show the next clip.
export const RingWipe: React.FC<z.infer<typeof ringWipeSchema>> = ({ bg, x, y }) => {
  const frame = useCurrentFrame();
  const far = Math.max(...[[0, 0], [WIDTH, 0], [0, HEIGHT], [WIDTH, HEIGHT]].map(([cx, cy]) => Math.hypot(cx - x, cy - y))) + 20;
  // Bottom to top; the dark one on top covers everything.
  const colors = [C.accent, C.text, C.accentLight, C.accent, C.bg];
  const n = colors.length;
  const grow = (from: number) => interpolate(frame, [from, from + GROW], [0, far], { ...clamp, easing: EASE });
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
          {colors.map((color, k) => {
            const r = grow(k * STAGGER);
            // The top disc opens first, at frame 16, and the rest follow it out.
            const hole = grow(16 + (n - 1 - k) * STAGGER);
            return <path key={k} d={ring(x, y, r, hole)} fill={color} fillRule="evenodd" />;
          })}
        </svg>
      </AbsoluteFill>
    </Stage>
  );
};
