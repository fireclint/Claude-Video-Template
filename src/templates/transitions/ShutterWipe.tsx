import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { clamp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, HEIGHT, WIDTH } from "../../shared/theme";

export const shutterWipeSchema = z.object({
  bg: bgSchema,
  // Where the aperture closes to and opens from, in frame pixels: a face, a product.
  x: z.number(),
  y: z.number(),
});

// 30 frames (1 second), fully covered from frame 13 to 16: put the cut at frame 15. Add the shutter
// sound effect (sfx/shutter.wav) on frame 13 in the plan for the click.
export const SHUTTER_WIPE = { frames: 30, coveredFrom: 13, coveredTo: 16, cut: 15 };

const BLADES = 6;
const EASE = Easing.inOut(Easing.cubic);
const FAR = 5000;

// A camera aperture: six blades swing in and close to a solid frame, turning as they go, then open
// again onto the next clip. Each blade is everything beyond one side of the hexagonal opening, so the
// blades always meet and the opening is all that shows through.
export const ShutterWipe: React.FC<z.infer<typeof shutterWipeSchema>> = ({ bg, x, y }) => {
  const frame = useCurrentFrame();
  const far = Math.max(...[[0, 0], [WIDTH, 0], [0, HEIGHT], [WIDTH, HEIGHT]].map(([cx, cy]) => Math.hypot(cx - x, cy - y))) + 40;
  // The opening's half-width (distance from the centre to each side); a little below 0 is shut tight.
  const close = interpolate(frame, [0, 13], [far, -2], { ...clamp, easing: EASE });
  const open = interpolate(frame, [16, 29], [-2, far], { ...clamp, easing: EASE });
  const a = frame < 16 ? close : open;
  // The blades turn a sixth of a circle as they close, and back as they open.
  const shut = 1 - Math.min(1, Math.max(0, a / far));
  const spin = (1 - shut) * 60 * (frame < 16 ? -1 : 1);
  // Where each blade starts along its edge: at the opening's corner, so the seams run out from the corners.
  const start = -Math.max(0, a) * Math.tan(Math.PI / 6);
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: BLADES }, (_, k) => (
            <polygon
              key={k}
              points={`${a},${start} ${FAR},${start} ${FAR},${FAR} ${a},${FAR}`}
              transform={`translate(${x} ${y}) rotate(${(k * 360) / BLADES + spin})`}
              fill={k % 2 ? C.bg : C.card}
              stroke={C.accent}
              strokeWidth={6}
              strokeLinejoin="round"
            />
          ))}
        </svg>
      </AbsoluteFill>
    </Stage>
  );
};
