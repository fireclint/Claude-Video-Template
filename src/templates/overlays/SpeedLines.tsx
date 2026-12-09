import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { clamp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, HEIGHT, WIDTH } from "../../shared/theme";

export const speedLinesSchema = z.object({
  bg: bgSchema,
  // The point the lines rush toward (a face), in frame pixels, and the clear area left around it.
  x: z.number(),
  y: z.number(),
  radius: z.number().min(120).max(700),
  // When they rush in and how long they stay (seconds into the clip).
  at: z.number().min(0),
  seconds: z.number().min(0.3),
  // dark lines (comic ink) or light ones (for dark footage).
  tone: z.enum(["dark", "light"]),
});

const LINES = 110;
// Frames to rush in and to rush back out.
const IN = 5;
const OUT = 6;
// A fresh set of lines every this many frames, as hand-drawn focus lines flicker.
const BOIL = 2;

// Anime focus lines: thin wedges rush in from the edges toward a point on a cue and flicker there,
// leaving the middle clear, then rush back out. For a dramatic beat or a realisation.
export const SpeedLines: React.FC<z.infer<typeof speedLinesSchema>> = ({ bg, x, y, radius, at, seconds, tone }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = Math.round(at * fps);
  const end = start + Math.round(seconds * fps);
  const far = Math.max(...[[0, 0], [WIDTH, 0], [0, HEIGHT], [WIDTH, HEIGHT]].map(([cx, cy]) => Math.hypot(cx - x, cy - y))) + 40;
  // 0 = the lines are off the edges, 1 = they reach in to the clear area.
  const reach = interpolate(frame, [start, start + IN], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) * interpolate(frame, [end, end + OUT], [1, 0], { ...clamp, easing: Easing.in(Easing.cubic) });
  if (reach <= 0) return <Stage bg={bg}>{null}</Stage>;
  const set = Math.floor(frame / BOIL);
  const color = tone === "dark" ? C.bg : C.text;
  const wedges = Array.from({ length: LINES }, (_, i) => {
    const r = (name: string) => random(`speed${set}-${i}-${name}`);
    const a = (i / LINES) * Math.PI * 2 + (r("a") - 0.5) * ((Math.PI * 2) / LINES) * 1.6;
    // Each line stops somewhere between the clear edge and well out from it.
    const inner = radius * (1 + r("in") * 0.9);
    const tip = far - (far - inner) * reach;
    const width = 6 + r("w") * 38;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // A thin wedge: wide at the frame edge, a point at the tip.
    const bx = x + ca * (far + 20);
    const by = y + sa * (far + 20);
    return `M ${bx - sa * width} ${by + ca * width} L ${x + ca * tip} ${y + sa * tip} L ${bx + sa * width} ${by - ca * width} Z`;
  });
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
          <path d={wedges.join(" ")} fill={color} />
        </svg>
      </AbsoluteFill>
    </Stage>
  );
};
