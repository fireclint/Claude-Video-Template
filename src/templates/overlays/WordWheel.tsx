import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { emphasis, useExit } from "../kit";

export const wordWheelSchema = z.object({
  bg: bgSchema,
  // The line above the wheel: "I'm a", "Today I'm", "Best for". *word* = light accent. Empty = none.
  lead: z.string(),
  // The words on the wheel, in order. It rolls to each at its cue (seconds into the clip).
  words: z.array(z.object({ at: z.number().min(0), text: z.string() })).min(2).max(10),
  // Centre of the wheel, in frame pixels down. The default sits on the chest.
  y: z.number().optional(),
});

// Frames the wheel takes to roll from one word to the next.
const ROLL = 12;
// Degrees between two words on the drum, and the drum's radius in pixels.
const STEP_DEG = 34;
const RADIUS = 250;
const WIDTH_PX = 860;
const MAX_SIZE = 116;

let ctx: CanvasRenderingContext2D | null = null;
// The width of a word set at 100 px in the headline font, heavy, as drawn.
const widthAt100 = (text: string) => {
  if (!ctx) ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return [...text].length * 60;
  ctx.font = `900 100px "${fontFamily}"`;
  return ctx.measureText(text).width;
};

const mix = (a: string, b: string, t: number) => `color-mix(in srgb, ${b} ${Math.round(Math.min(1, Math.max(0, t)) * 100)}%, ${a})`;

// A drum of words turning behind a window, with an arrow marking the chosen one. On each cue it rolls
// to the next word: "I'm a → editor / dad / runner".
export const WordWheel: React.FC<z.infer<typeof wordWheelSchema>> = ({ bg, lead, words, y = 1040 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const n = words.length;
  // Where the drum is: word k is in the window when pos = k. It spins in two words before the first cue.
  let pos = -2;
  let landed = -Infinity;
  words.forEach((w, k) => {
    const start = Math.round(w.at * fps);
    const from = k === 0 ? -2 : k - 1;
    if (frame >= start) {
      pos = from + (k - from) * interpolate(frame, [start, start + ROLL], [0, 1], { ...clamp, easing: OVERSHOOT });
      landed = start + ROLL;
    }
  });
  const enter = ramp(frame, 0, 10, OVERSHOOT);
  const kick = Number.isFinite(landed) ? 1 - ramp(frame, landed, 10, EASE_OUT) : 0;
  const near = Math.round(pos);
  const rows = [];
  for (let j = near - 3; j <= near + 3; j++) {
    const deg = (j - pos) * STEP_DEG;
    if (Math.abs(deg) >= 88) continue;
    const rad = (deg * Math.PI) / 180;
    const text = words[((j % n) + n) % n].text;
    const size = Math.min(MAX_SIZE, (100 * (WIDTH_PX - 180)) / Math.max(1, widthAt100(text)));
    const off = Math.min(1, Math.abs(deg) / STEP_DEG);
    rows.push(
      <div
        key={j}
        style={{
          position: "absolute",
          left: 150,
          right: 30,
          top: RADIUS,
          height: 0,
          display: "flex",
          alignItems: "center",
          transform: `translateY(${RADIUS * Math.sin(rad)}px) scaleY(${Math.cos(rad)}) scale(${0.82 + 0.18 * Math.cos(rad)})`,
          transformOrigin: "0 50%",
          fontFamily,
          fontWeight: 900,
          fontSize: size,
          letterSpacing: -1,
          lineHeight: 1,
          whiteSpace: "nowrap",
          // Nothing is lit until the wheel first starts turning.
          color: Number.isFinite(landed) ? mix(C.text, C.muted, off * 1.4) : C.muted,
        }}
      >
        {text}
      </div>,
    );
  }
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: Math.min(1, enter * 3) * (1 - exit) }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", transform: `translateY(-50%) translateY(${(1 - enter) * 60}px) scale(${1 - 0.1 * exit})` }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
            {lead ? (
              <div style={{ marginLeft: 28, padding: "10px 26px", borderRadius: 20, background: C.bg, fontFamily, fontSize: 62, fontWeight: 800, color: C.text, whiteSpace: "nowrap" }}>
                {emphasis(lead)}
              </div>
            ) : null}
            <div style={{ position: "relative", width: WIDTH_PX, height: RADIUS * 2, borderRadius: 40, overflow: "hidden", background: C.bg }}>
              {/* The band the chosen word sits in */}
              <div style={{ position: "absolute", left: 18, right: 18, top: RADIUS - MAX_SIZE * 0.68, height: MAX_SIZE * 1.36, borderRadius: 26, background: C.card }} />
              {rows}
              <svg width={110} height={90} viewBox="0 0 110 90" style={{ position: "absolute", left: 30 + kick * 16, top: RADIUS - 45 }}>
                <path d="M8 45 H82 M56 16 L88 45 L56 74" stroke={Number.isFinite(landed) ? C.accent : C.line} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </svg>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
