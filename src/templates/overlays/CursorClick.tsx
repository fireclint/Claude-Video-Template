import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C } from "../../shared/theme";
import { useExit } from "../kit";

export const cursorClickSchema = z.object({
  bg: bgSchema,
  // Where the cursor goes, in frame pixels, arriving `at` seconds into the clip. `click` taps when it gets
  // there. Take the times from the recording it sits over.
  points: z.array(z.object({ at: z.number().min(0), x: z.number(), y: z.number(), click: z.boolean() })).min(1),
  // arrow: a mouse pointer, for a computer screen. touch: a fingertip dot, for a phone screen.
  pointer: z.enum(["arrow", "touch"]),
  // 1 = normal. Bigger reads better on a phone.
  size: z.number().min(0.5).max(2.5),
});

const GLIDE = Easing.inOut(Easing.cubic);
// The longest a move between two points takes, in seconds. It always arrives on time.
const MAX_TRAVEL = 0.7;

// A cursor that glides from point to point and clicks, with a press and a ring going out from the tip.
export const CursorClick: React.FC<z.infer<typeof cursorClickSchema>> = ({ bg, points, pointer, size }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const t = frame / fps;
  // Where it is: on the first point, then gliding to arrive at each next one on time.
  let x = points[0].x;
  let y = points[0].y;
  for (let i = 1; i < points.length; i++) {
    const travel = Math.min(MAX_TRAVEL, (points[i].at - points[i - 1].at) * 0.8);
    const p = interpolate(t, [points[i].at - travel, points[i].at], [0, 1], { ...clamp, easing: GLIDE });
    x += (points[i].x - x) * p;
    y += (points[i].y - y) * p;
  }
  // The latest click, and how far into it we are.
  const clicks = points.filter((pt) => pt.click && t >= pt.at);
  const last = clicks[clicks.length - 1];
  const since = last ? frame - Math.round(last.at * fps) : Infinity;
  const press = since >= 0 && since <= 7 ? Math.sin((since / 7) * Math.PI) : 0;
  const ring = since >= 1 && since <= 17 ? ramp(since, 1, 16, EASE_OUT) : 0;
  const enter = ramp(frame, 0, 8, EASE_OUT);
  const s = size * (0.7 + 0.3 * enter) * (1 - 0.18 * press);
  const ringR = (28 + 70 * ring) * size;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: enter * (1 - exit) }}>
        {ring > 0 && ring < 1 && last ? (
          <div
            style={{
              position: "absolute",
              left: last.x - ringR,
              top: last.y - ringR,
              width: ringR * 2,
              height: ringR * 2,
              borderRadius: ringR,
              border: `${6 * size}px solid ${C.accent}`,
              boxSizing: "border-box",
              opacity: 1 - ring,
            }}
          />
        ) : null}
        {pointer === "arrow" ? (
          <svg
            width={64}
            height={80}
            viewBox="0 0 32 40"
            style={{ position: "absolute", left: x - 6, top: y - 3, transform: `translate(${(1 - enter) * 40}px, ${(1 - enter) * 40}px) scale(${s})`, transformOrigin: "6px 3px", overflow: "visible" }}
          >
            <path d="M4 2 L4 31 L11.5 24 L16.5 36 L21.5 33.8 L16.6 22.3 L27 22.3 Z" fill={C.text} stroke={C.bg} strokeWidth={2.6} strokeLinejoin="round" />
          </svg>
        ) : (
          <div
            style={{
              position: "absolute",
              left: x - 34,
              top: y - 34,
              width: 68,
              height: 68,
              borderRadius: 34,
              // See-through so what's tapped stays readable; solid on green, where see-through smears the key.
              background: bg === "green" ? C.text : `color-mix(in srgb, ${C.text} 45%, transparent)`,
              border: `5px solid ${C.text}`,
              boxShadow: `0 0 0 3px ${C.bg}`,
              boxSizing: "border-box",
              transform: `scale(${s})`,
            }}
          />
        )}
      </AbsoluteFill>
    </Stage>
  );
};
