import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EXIT } from "../../shared/anim";
import { INK, Pt, Scrawl, Sheet, Stroke, barbs, curve, drawn, sketchArc, useErase, written } from "../../shared/ink";
import { Stage, bgSchema } from "../../shared/Stage";
import { C } from "../../shared/theme";

export const arrowPointSchema = z.object({
  bg: bgSchema,
  // A word or two in marker, where the arrow starts.
  label: z.string(),
  // The label's middle, and the point the arrow lands on, in frame pixels.
  from: z.object({ x: z.number(), y: z.number() }),
  to: z.object({ x: z.number(), y: z.number() }),
  // How far the arrow bows sideways, in pixels; negative bows the other way.
  bow: z.number().optional(),
  // accent, highlight or white.
  tone: z.enum(["accent", "highlight", "light"]).optional(),
  size: z.number().optional(),
});

const TONES = { accent: INK.accentLight, highlight: INK.highlight, light: INK.text };

// A hand-drawn arrow: the label writes itself on, then the arrow draws from it to the point. Wiped
// off at the end.
export const ArrowPoint: React.FC<z.infer<typeof arrowPointSchema>> = ({ bg, label, from, to, bow = 70, tone = "highlight", size = 76 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const erase = useErase(EXIT);
  const color = TONES[tone];

  // The arrow leaves from the edge of the label, toward the point.
  const mid: Pt = [from.x, from.y - size * 0.32];
  const dx = to.x - mid[0];
  const dy = to.y - mid[1];
  const len = Math.hypot(dx, dy) || 1;
  const hw = label.length * size * 0.27 + 26;
  const hh = size * 0.55 + 20;
  const out = Math.min(hw / Math.max(0.001, Math.abs(dx / len)), hh / Math.max(0.001, Math.abs(dy / len)));
  const start: Pt = [mid[0] + (dx / len) * out, mid[1] + (dy / len) * out];
  const end: Pt = [to.x, to.y];
  const pts = sketchArc(start, end, bow);
  const tail = pts[pts.length - 2];

  const writeEnd = 0.1 + label.length * 0.03;
  const line = drawn(t, writeEnd, 0.3);
  const head = drawn(t, writeEnd + 0.28, 0.12);
  const ys = [from.y - size, from.y + size * 0.4, to.y - 60, to.y + 60, start[1], ...pts.map((p) => p[1])];
  const band: [number, number] = [Math.min(...ys) - 60, Math.max(...ys) + 60];
  const width = Math.max(9, size * 0.13);

  return (
    <Stage bg={bg}>
      <Sheet erase={erase} band={band} wobble={5} rough={2.5}>
        {/* A dark edge under every stroke, so it reads over anything. */}
        <Stroke d={curve(pts)} p={line} color={C.bg} width={width + 10} />
        <Stroke d={barbs(end, tail, size * 0.5, 32)} p={head} color={C.bg} width={width + 10} />
        <Stroke d={curve(pts)} p={line} color={color} width={width} />
        <Stroke d={barbs(end, tail, size * 0.5, 32)} p={head} color={color} width={width} />
        <Scrawl x={from.x} y={from.y} size={size} text={label} p={written(t, 0.1, label, 0.03)} color={color} anchor="middle" rotate={-4} edge={C.bg} />
      </Sheet>
    </Stage>
  );
};
