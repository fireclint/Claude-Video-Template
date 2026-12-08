import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C } from "../../shared/theme";

export const iconBurstSchema = z.object({
  bg: bgSchema,
  icon: z.enum(["heart", "star", "fire", "sparkle"]),
  // red suits hearts. highlight, accent or white for the others.
  tone: z.enum(["red", "highlight", "accent", "light"]),
  // How many fly out.
  count: z.number().int().min(4).max(30),
  // Where it bursts from, in frame pixels.
  x: z.number().optional(),
  y: z.number().optional(),
});

const PATHS = {
  heart: "M12 21.2s-8.3-5-9.9-10.3C1 7.2 3.4 3.8 7 3.8c2.2 0 3.9 1.2 5 2.9 1.1-1.7 2.8-2.9 5-2.9 3.6 0 6 3.4 4.9 7.1-1.6 5.3-9.9 10.3-9.9 10.3z",
  star: "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z",
  fire: "M12 1.8c1.2 3.6-1.4 5.6-1.4 8.1 0 1.4.9 2.3 2.1 2.3 1.7 0 2.4-1.7 2-3.8 2.7 2 4.8 5.1 4.8 8.4 0 4-3.3 6-7.5 6s-7.5-2-7.5-6c0-4.4 3.6-6.9 5.2-9.9.9-1.7 1.8-3.4 2.3-5.1z",
  sparkle: "M12 1.5c.8 5.2 3.3 7.7 8.5 8.5-5.2.8-7.7 3.3-8.5 8.5-.8-5.2-3.3-7.7-8.5-8.5 5.2-.8 7.7-3.3 8.5-8.5z",
};
const TONES = { red: C.red, highlight: C.highlight, accent: C.accent, light: C.text };

const Icon: React.FC<{ d: string; size: number; color: string }> = ({ d, size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: "block", overflow: "visible" }}>
    <path d={d} fill={color} stroke={C.bg} strokeWidth={1.4} strokeLinejoin="round" />
  </svg>
);

// One big icon pops, and a burst of smaller ones flies out of it and falls away.
export const IconBurst: React.FC<z.infer<typeof iconBurstSchema>> = ({ bg, icon, tone, count, x = 540, y = 1000 }) => {
  const frame = useCurrentFrame();
  const d = PATHS[icon];
  const color = TONES[tone];
  const big = ramp(frame, 0, 8, OVERSHOOT);
  const bigOut = ramp(frame, 22, 8, EASE_IN);
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        {Array.from({ length: count }, (_, i) => {
          const delay = Math.floor(random(`d${i}`) * 5) + 3;
          const f = frame - delay;
          if (f < 0) return null;
          const ang = (i / count) * Math.PI * 2 + (random(`a${i}`) - 0.5) * 0.6;
          const dist = 220 + random(`r${i}`) * 260;
          const fly = interpolate(f, [0, 22], [0, 1], { ...clamp, easing: EASE_OUT });
          const fallY = Math.max(0, f - 10) ** 2 * 0.35;
          const size = 46 + random(`s${i}`) * 46;
          const spin = (random(`t${i}`) - 0.5) * 120 * fly;
          const fade = 1 - ramp(f, 22, 14, EASE_IN);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x + Math.cos(ang) * dist * fly - size / 2,
                top: y + Math.sin(ang) * dist * fly * 0.85 + fallY - size / 2,
                opacity: fade,
                transform: `rotate(${spin}deg) scale(${ramp(f, 0, 5, OVERSHOOT)})`,
              }}
            >
              <Icon d={d} size={size} color={color} />
            </div>
          );
        })}
        <div style={{ position: "absolute", left: x - 110, top: y - 110, opacity: 1 - bigOut, transform: `scale(${big * (1 - 0.4 * bigOut)})` }}>
          <Icon d={d} size={220} color={color} />
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
