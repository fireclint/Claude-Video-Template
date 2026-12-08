import React, { useId } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const spotlightSchema = z.object({
  bg: bgSchema,
  // Centre of the spot and its radius, in frame pixels.
  x: z.number(),
  y: z.number(),
  radius: z.number(),
  // A few words on what to look at.
  label: z.string(),
  // Where the label sits.
  labelSide: z.enum(["above", "below"]).optional(),
});

// Everything but one spot goes dark: the circle closes in on it and a ring draws round it. On green
// screen there's no dimming (it would key badly), only the ring and label: use the transparent .mov.
export const Spotlight: React.FC<z.infer<typeof spotlightSchema>> = ({ bg, x, y, radius, label, labelSide = "below" }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const id = `spot${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const close = ramp(frame, 0, 12, EASE_OUT);
  const r = interpolate(close, [0, 1], [radius * 3.4, radius]) * (1 + 0.6 * exit);
  const dim = (bg === "green" ? 0 : 0.76) * ramp(frame, 0, 8) * (1 - exit);
  const ring = ramp(frame, 6, 12, EASE_OUT);
  const circ = 2 * Math.PI * (r + 10);
  const pop = ramp(frame, 12, 9, OVERSHOOT);
  const labelTop = labelSide === "below" ? y + radius + 44 : y - radius - 44 - 92;

  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <mask id={id}>
              <rect width={1080} height={1920} fill="white" />
              <circle cx={x} cy={y} r={r} fill="black" />
            </mask>
          </defs>
          <rect width={1080} height={1920} fill={C.bg} opacity={dim} mask={`url(#${id})`} />
          <circle
            cx={x}
            cy={y}
            r={r + 10}
            fill="none"
            stroke={C.accent}
            strokeWidth={9}
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - ring)}
            strokeLinecap="round"
            transform={`rotate(-90 ${x} ${y})`}
            opacity={1 - exit}
          />
        </svg>
        <div style={{ position: "absolute", left: 0, right: 0, top: labelTop, display: "flex", justifyContent: "center" }}>
          <div
            style={{
              fontFamily,
              fontSize: 48,
              fontWeight: 800,
              letterSpacing: -0.5,
              color: C.text,
              background: C.accent,
              borderRadius: 20,
              padding: "16px 30px",
              whiteSpace: "nowrap",
              opacity: ramp(frame, 12, 3) * (1 - exit),
              transform: `translateX(${x - 540}px) scale(${pop})`,
            }}
          >
            {label}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
