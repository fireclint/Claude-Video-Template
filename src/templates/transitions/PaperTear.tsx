import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { z } from "zod";
import { clamp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, HEIGHT, WIDTH } from "../../shared/theme";

export const paperTearSchema = z.object({
  bg: bgSchema,
  // Which way the sheet travels.
  direction: z.enum(["right", "left", "up", "down"]),
});

// 30 frames (1 second), fully covered from frame 13 to 16: put the cut at frame 15.
export const PAPER_TEAR = { frames: 30, coveredFrom: 13, coveredTo: 16, cut: 15 };

const EASE = Easing.inOut(Easing.cubic);
// The sheet is drawn in a square big enough to cover the frame at any angle, then turned to travel.
const SIDE = Math.ceil(Math.hypot(WIDTH, HEIGHT)) + 40;
const HALF = SIDE / 2;
// How ragged the torn edges are, and the white paper fibres showing along them.
// JAG is the furthest the edge wanders either way.
const JAG = 110;
const STEP = 22;
const FIBRE = 34;
const TILT = 5;

// A ragged edge down the square: a slow wander, a quicker one and a little grit, the same on every frame.
const edge = (seed: string) => {
  const p1 = random(`${seed}p1`) * 6;
  const p2 = random(`${seed}p2`) * 6;
  return Array.from({ length: Math.ceil(SIDE / STEP) + 1 }, (_, i) => {
    const y = -HALF + i * STEP;
    return { y, x: 55 * Math.sin(y / 190 + p1) + 30 * Math.sin(y / 70 + p2) + (random(`${seed}${i}`) - 0.5) * 44 };
  });
};

const LEAD = edge("lead");
const TRAIL = edge("trail");

// The area from far behind up to a torn edge at `right` (local x), or between two torn edges. `fibres`
// pushes each point out a little further, unevenly, for the white paper showing at a tear.
const sheet = (left: number | null, right: number, fibres = 0) => {
  const pad = (seed: string, i: number) => fibres * (0.2 + 0.8 * random(`${seed}${i}`));
  const r = LEAD.map((p, i) => `${right + p.x + pad("fl", i)},${p.y}`);
  const l = left === null ? [`${-SIDE},${HALF}`, `${-SIDE},${-HALF}`] : TRAIL.map((p, i) => `${left + p.x - pad("ft", i)},${p.y}`).reverse();
  return [...r, ...l].join(" ");
};

const ANGLE = { right: 0, left: 180, down: 90, up: -90 } as const;

// A sheet of paper with a torn leading edge sweeps across and covers the frame, then its torn trailing
// edge sweeps on across and off, showing the next clip. White fibres line both tears.
export const PaperTear: React.FC<z.infer<typeof paperTearSchema>> = ({ bg, direction }) => {
  const frame = useCurrentFrame();
  // How far the frame reaches along the direction of travel, so the tear crosses it over the whole move.
  const t = ((ANGLE[direction] + TILT) * Math.PI) / 180;
  const reach = (WIDTH / 2) * Math.abs(Math.cos(t)) + (HEIGHT / 2) * Math.abs(Math.sin(t)) + JAG + FIBRE + 20;
  const lead = interpolate(frame, [0, 13], [-reach, reach], { ...clamp, easing: EASE });
  const trail = interpolate(frame, [16, 29], [-reach, reach], { ...clamp, easing: EASE });
  const left = frame < 16 ? null : trail;
  const right = frame < 16 ? lead : reach + JAG * 2;
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
          <g transform={`translate(${WIDTH / 2} ${HEIGHT / 2}) rotate(${ANGLE[direction] + TILT})`}>
            <polygon points={sheet(left, right, FIBRE)} fill={C.text} />
            <polygon points={sheet(left, right)} fill={C.accent} />
          </g>
        </svg>
      </AbsoluteFill>
    </Stage>
  );
};
