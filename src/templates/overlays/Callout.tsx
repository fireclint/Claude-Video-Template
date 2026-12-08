import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { widthEm } from "../../shared/HookText";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const calloutSchema = z.object({
  bg: bgSchema,
  // The point to call out, in frame pixels: a product in your hand, a button on screen.
  x: z.number(),
  y: z.number(),
  // A few words.
  label: z.string(),
  // Which way the line leaves the point.
  side: z.enum(["left", "right"]).optional(),
  // How far up the label sits above the point (negative puts it below).
  rise: z.number().optional(),
});

const SIZE = 50;

// A dot on the point, a line drawn out from it, and a label sitting on the line.
export const Callout: React.FC<z.infer<typeof calloutSchema>> = ({ bg, x, y, label, side = "right", rise = 150 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const dir = side === "right" ? 1 : -1;
  const shelf = widthEm(label) * SIZE * 0.84 + 56;
  const ex = x + dir * Math.abs(rise);
  const ey = y - rise;
  const px = ex + dir * shelf;
  const path = `M ${x} ${y} L ${ex} ${ey} L ${px} ${ey}`;
  const dot = ramp(frame, 0, 7, OVERSHOOT);
  const ring = interpolate(frame, [3, 20], [0, 1], { ...clamp, easing: EASE_OUT });
  const line = ramp(frame, 5, 10, EASE_OUT);
  const tag = ramp(frame, 12, 8, EASE_OUT);
  const left = Math.min(ex, px);
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit }}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
          <path d={path} pathLength={1} fill="none" stroke={C.bg} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${line} 2`} />
          <path d={path} pathLength={1} fill="none" stroke={C.text} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${line} 2`} />
          {ring > 0 && ring < 1 ? <circle cx={x} cy={y} r={18 + ring * 60} fill="none" stroke={C.text} strokeWidth={5} opacity={(1 - ring) * 0.9} /> : null}
          <circle cx={x} cy={y} r={20 * dot} fill={C.accent} stroke={C.text} strokeWidth={6 * dot} />
        </svg>
        <div
          style={{
            position: "absolute",
            left,
            width: shelf,
            top: ey - 14,
            display: "flex",
            justifyContent: "center",
            transform: `translateY(-100%) translateY(${(1 - tag) * 14}px)`,
            opacity: tag,
          }}
        >
          <div
            style={{
              padding: "12px 26px 14px",
              borderRadius: 14,
              background: C.bg,
              fontFamily,
              fontSize: SIZE,
              fontWeight: 800,
              letterSpacing: -0.6,
              color: C.text,
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
