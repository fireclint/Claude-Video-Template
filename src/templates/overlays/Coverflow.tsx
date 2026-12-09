import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, WIDTH, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";
import { Picture, SHAPES, shapeSchema } from "../picture";

export const coverflowSchema = z.object({
  bg: bgSchema,
  // The pictures or clips in order (empty src = stand-ins), each with a label and when it steps into the
  // middle (seconds into the clip). The first starts there.
  items: z.array(z.object({ src: z.string(), label: z.string(), at: z.number().min(0) })).min(2).max(12),
  shape: shapeSchema,
  // Centre of the row, in frame pixels down. The default sits in the SPLIT panel.
  y: z.number().optional(),
});

const HEIGHTS = { portrait: 470, square: 420, landscape: 360 } as const;
// Frames each step takes.
const STEP = 16;

// A sideways row of the user's pictures: the one in the middle faces the camera and the rest angle away
// either side. On each cue the row glides one along and the next picture turns to face you, with its
// label. For room tours, outfits, "my top picks".
export const Coverflow: React.FC<z.infer<typeof coverflowSchema>> = ({ bg, items, shape, y }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const H = HEIGHTS[shape];
  const W = Math.round(H * SHAPES[shape]);
  const cy = y ?? SPLIT.top + H / 2 + 12;
  // Which picture is in the middle, as a smooth number while the row glides.
  const current = items.slice(1).reduce((c, it) => c + ramp(frame, Math.round(it.at * fps), STEP, EASE_OUT), 0);
  const near = Math.min(items.length - 1, Math.max(0, Math.round(current)));
  const label = ramp(frame, near === 0 ? 6 : Math.round(items[near].at * fps) + 8, 10, OVERSHOOT);
  const enter = ramp(frame, 0, 16, EASE_OUT);
  const offset = W * 0.8;
  const pack = W * 0.3;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: Math.min(1, enter * 2) * (1 - exit) }}>
        <AbsoluteFill style={{ perspective: 1300, perspectiveOrigin: `${WIDTH / 2}px ${cy}px`, transform: `translateX(${(1 - enter) * 280}px)` }}>
          {items.map((it, i) => {
            const p = i - current;
            const a = Math.max(-1, Math.min(1, p));
            const x = Math.abs(p) <= 1 ? p * offset : Math.sign(p) * (offset + (Math.abs(p) - 1) * pack);
            if (Math.abs(x) > WIDTH / 2 + W) return null;
            const middle = i === near;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: WIDTH / 2 - W / 2,
                  top: cy - H / 2,
                  width: W,
                  height: H,
                  borderRadius: 26,
                  overflow: "hidden",
                  background: C.card,
                  zIndex: 100 - Math.round(Math.abs(p) * 10),
                  boxShadow: `0 0 0 ${middle ? 6 : 3}px ${middle ? C.text : C.line}`,
                  transform: `translateX(${x}px) translateZ(${-Math.abs(a) * 240}px) rotateY(${-a * 55}deg)`,
                }}
              >
                <Picture src={it.src} w={W} h={H} i={i} liveFrom={middle ? (i === 0 ? 0 : Math.round(it.at * fps)) : undefined} />
                <div style={{ position: "absolute", inset: 0, background: C.bg, opacity: Math.abs(a) * 0.5 }} />
              </div>
            );
          })}
        </AbsoluteFill>
        <div style={{ position: "absolute", left: 0, right: 0, top: cy + H / 2, display: "flex", justifyContent: "center", zIndex: 200, transform: `translateY(-50%) scale(${label})` }}>
          <div style={{ background: C.bg, border: `4px solid ${C.accent}`, borderRadius: 24, padding: "10px 34px", fontFamily, fontSize: 48, fontWeight: 800, color: C.text, whiteSpace: "nowrap" }}>{items[near].label}</div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
