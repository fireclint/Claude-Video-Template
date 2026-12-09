import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { clamp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, HEIGHT, WIDTH } from "../../shared/theme";

export const blindsSchema = z.object({
  bg: bgSchema,
  // horizontal: slats across the frame, closing downwards. vertical: slats down the frame, closing left to right.
  direction: z.enum(["horizontal", "vertical"]),
});

// 30 frames (1 second), fully covered from frame 13 to 16: put the cut at frame 15.
export const BLINDS = { frames: 30, coveredFrom: 13, coveredTo: 16, cut: 15 };

const STAGGER = 0.6;
const MOVE = 6;
const CLOSE = Easing.out(Easing.cubic);
const OPEN = Easing.in(Easing.cubic);
// The accent edge on each slat while it moves.
const EDGE = 16;

// Slats close one after another like window blinds, each with an accent edge as it moves, then open
// the same way onto the next clip.
export const Blinds: React.FC<z.infer<typeof blindsSchema>> = ({ bg, direction }) => {
  const frame = useCurrentFrame();
  const across = direction === "vertical";
  const count = across ? 8 : 12;
  const length = (across ? WIDTH : HEIGHT) / count;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        {Array.from({ length: count }, (_, i) => {
          const from = i * STAGGER;
          const closed = interpolate(frame, [from, from + MOVE], [0, 1], { ...clamp, easing: CLOSE });
          const openFrom = BLINDS.coveredTo + i * STAGGER;
          const opened = interpolate(frame, [openFrom, openFrom + MOVE], [0, 1], { ...clamp, easing: OPEN });
          // Closing grows the slat from its leading edge; opening shrinks it toward its far edge.
          const start = opened * length;
          const size = closed * length - start;
          if (size <= 0) return null;
          const moving = closed < 1 || opened > 0;
          const edge = moving ? Math.min(EDGE, size) : 0;
          const pos = i * length + start;
          const box: React.CSSProperties = across
            ? { left: pos - 1, top: 0, width: size + 2, height: HEIGHT }
            : { left: 0, top: pos - 1, width: WIDTH, height: size + 2 };
          // The edge sits on the side that's moving: the far side while closing, the near side while opening.
          const edgeBox: React.CSSProperties =
            opened > 0
              ? across
                ? { left: 0, top: 0, width: edge, height: "100%" }
                : { left: 0, top: 0, width: "100%", height: edge }
              : across
                ? { right: 0, top: 0, width: edge, height: "100%" }
                : { left: 0, bottom: 0, width: "100%", height: edge };
          return (
            <div key={i} style={{ position: "absolute", ...box, background: C.bg }}>
              {edge > 0 ? <div style={{ position: "absolute", ...edgeBox, background: C.accent }} /> : null}
            </div>
          );
        })}
      </AbsoluteFill>
    </Stage>
  );
};
