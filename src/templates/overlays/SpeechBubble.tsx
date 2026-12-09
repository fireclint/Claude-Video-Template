import React from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const speechBubbleSchema = z.object({
  bg: bgSchema,
  // say: a rounded bubble with a pointed tail. think: a cloud with little puffs trailing to the head.
  // shout: a jagged burst.
  kind: z.enum(["say", "think", "shout"]),
  // The words, typed in. Short reads best: one or two lines.
  text: z.string(),
  // Centre of the bubble, and the point its tail reaches for (a mouth or the side of a head), in frame pixels.
  x: z.number(),
  y: z.number(),
  tail: z.object({ x: z.number(), y: z.number() }),
  // How wide the words may run before wrapping, in pixels.
  width: z.number().min(240).max(860),
  // When it pops up (seconds into the clip) and how long the words take to type in.
  at: z.number().min(0),
  typing: z.number().min(0).max(5),
});

const SIZE = 50;
const LINE = 1.15;
const STROKE = 8;

let ctx: CanvasRenderingContext2D | null = null;
const measure = (text: string, weight: number) => {
  if (!ctx) ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return text.length * SIZE * 0.55;
  ctx.font = `${weight} ${SIZE}px "${fontFamily}"`;
  return ctx.measureText(text).width;
};

// The words broken into lines that fit `width`, and the widest line.
const wrap = (text: string, width: number, weight: number) => {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && measure(`${last} ${word}`, weight) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return { lines: lines.length ? lines : [""], widest: Math.max(1, ...lines.map((l) => measure(l, weight))) };
};

// A comic bubble pops out beside the speaker, its tail reaching for them, and the words type in.
// For inner thoughts in skits, a reply, or shouting the point.
export const SpeechBubble: React.FC<z.infer<typeof speechBubbleSchema>> = ({ bg, kind, text, x, y, tail, width, at, typing }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const start = Math.round(at * fps);
  const weight = kind === "shout" ? 900 : 800;
  const shown = kind === "shout" ? text.toUpperCase() : text;
  const { lines, widest } = wrap(shown, width, weight);
  const w = widest + 90;
  const h = lines.length * SIZE * LINE + 70;
  const pop = ramp(frame, start, 10, OVERSHOOT);
  if (frame < start) return <Stage bg={bg}>{null}</Stage>;
  // How many letters have typed in.
  const typed = typing > 0 ? Math.floor((Math.max(0, frame - start - 4) / (typing * fps)) * shown.length) : shown.length;
  let left = typed;
  const tx = tail.x - x;
  const ty = tail.y - y;
  const dist = Math.max(1, Math.hypot(tx, ty));
  const ux = tx / dist;
  const uy = ty / dist;
  // The bubble's outline, around (0,0), in each style.
  let body: React.ReactNode;
  let fill: React.ReactNode;
  if (kind === "say") {
    const tip = `${tx - ux * 14},${ty - uy * 14}`;
    const base = (s: number) => `${-uy * 46 * s},${ux * 46 * s}`;
    const tailPts = `${base(1)} ${tip} ${base(-1)}`;
    body = (
      <>
        <polygon points={tailPts} fill={C.text} stroke={C.bg} strokeWidth={STROKE} strokeLinejoin="round" />
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(56, h / 2)} fill={C.text} stroke={C.bg} strokeWidth={STROKE} />
      </>
    );
    // The tail again, without its outline, so it joins the bubble with no line across.
    fill = <polygon points={`${base(0.82)} ${tx - ux * 30},${ty - uy * 30} ${base(-0.82)}`} fill={C.text} />;
  } else if (kind === "think") {
    const rx = w / 2 + 14;
    const ry = h / 2 + 12;
    const puffs = Math.max(9, Math.round((Math.PI * (rx + ry)) / 70));
    const circles = Array.from({ length: puffs }, (_, i) => {
      const a = (i / puffs) * Math.PI * 2;
      return { cx: Math.cos(a) * rx * 0.9, cy: Math.sin(a) * ry * 0.86, r: 38 + random(`puff${i}`) * 12 };
    });
    // Three little puffs trailing toward the head.
    const trail = [0.66, 0.8, 0.92].map((f, i) => ({ cx: tx * f, cy: ty * f, r: 22 - i * 6 }));
    body = (
      <>
        {[...circles, ...trail].map((c, i) => (
          <circle key={i} cx={c.cx} cy={c.cy} r={c.r} fill={C.text} stroke={C.bg} strokeWidth={STROKE} />
        ))}
      </>
    );
    fill = (
      <>
        {circles.map((c, i) => (
          <circle key={i} cx={c.cx} cy={c.cy} r={c.r - STROKE / 2} fill={C.text} />
        ))}
        <ellipse cx={0} cy={0} rx={rx * 0.9} ry={ry * 0.86} fill={C.text} />
      </>
    );
  } else {
    const spikes = 18;
    const rx = w / 2 + 70;
    const ry = h / 2 + 64;
    const pts = Array.from({ length: spikes * 2 }, (_, i) => {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const out = i % 2 === 0 ? 1 + random(`shout${i}`) * 0.18 : 0.8;
      return `${Math.cos(a) * rx * out},${Math.sin(a) * ry * out}`;
    }).join(" ");
    const tip = `${tx - ux * 10},${ty - uy * 10}`;
    const base = (s: number) => `${-uy * 40 * s + ux * rx * 0.6},${ux * 40 * s + uy * ry * 0.6}`;
    body = (
      <>
        <polygon points={`${base(1)} ${tip} ${base(-1)}`} fill={C.text} stroke={C.bg} strokeWidth={STROKE} strokeLinejoin="round" />
        <polygon points={pts} fill={C.text} stroke={C.bg} strokeWidth={STROKE} strokeLinejoin="round" />
      </>
    );
    fill = null;
  }
  const pad = 700;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit }}>
        {/* Grows out from the tail's end, as if spoken out of it. */}
        <div style={{ position: "absolute", left: x - pad, top: y - pad, width: pad * 2, height: pad * 2, transform: `scale(${pop * (1 - 0.1 * exit)})`, transformOrigin: `${pad + tx}px ${pad + ty}px` }}>
          <svg width={pad * 2} height={pad * 2} viewBox={`${-pad} ${-pad} ${pad * 2} ${pad * 2}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            {body}
            {fill}
          </svg>
          <div style={{ position: "absolute", left: pad - w / 2, top: pad - h / 2, width: w, height: h, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            {lines.map((line, i) => {
              // Typed letters show; the rest hold their place so the bubble doesn't change size.
              const n = Math.max(0, Math.min(line.length, left));
              left -= line.length + 1;
              return (
                <div key={i} style={{ fontFamily, fontSize: SIZE, fontWeight: weight, lineHeight: LINE, color: C.bg, whiteSpace: "pre" }}>
                  {line.slice(0, n)}
                  <span style={{ color: "transparent" }}>{line.slice(n)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
