import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { z } from "zod";
import { OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, HEIGHT, WIDTH, fontFamily } from "../../shared/theme";
import { outline } from "../../shared/ui";

export const comicBurstSchema = z.object({
  bg: bgSchema,
  // Where the burst explodes from, in frame pixels.
  x: z.number(),
  y: z.number(),
  // The word in the middle: "POW", "WAIT", "PLOT TWIST". Short reads best. Empty = none.
  word: z.string(),
});

// 30 frames (1 second), fully covered from frame 13 to 16: put the cut at frame 15.
export const COMIC_BURST = { frames: 30, coveredFrom: 13, coveredTo: 16, cut: 15 };

const SPIKES = 16;
// How deep the valleys between spikes are, as a share of the spike length.
const VALLEY = 0.7;

// A jagged star of `SPIKES` points around (0,0), with spikes of slightly uneven length.
const star = (seed: string, r: number) =>
  Array.from({ length: SPIKES * 2 }, (_, i) => {
    const a = (i / (SPIKES * 2)) * Math.PI * 2 + (random(`${seed}a${i}`) - 0.5) * 0.12;
    const len = i % 2 === 0 ? r * (0.9 + 0.2 * random(`${seed}${i}`)) : r * VALLEY * (0.95 + 0.1 * random(`${seed}${i}`));
    return `${Math.cos(a) * len},${Math.sin(a) * len}`;
  }).join(" ");

// A comic starburst explodes from a point in layers (accent, then white with a word on it), fills the
// frame, then snaps back to the point, showing the next clip.
export const ComicBurst: React.FC<z.infer<typeof comicBurstSchema>> = ({ bg, x, y, word }) => {
  const frame = useCurrentFrame();
  const far = Math.max(...[[0, 0], [WIDTH, 0], [0, HEIGHT], [WIDTH, HEIGHT]].map(([cx, cy]) => Math.hypot(cx - x, cy - y))) + 30;
  // The outer burst's valleys reach the far corner by frame 12 and stay there until 17.
  const full = far / (VALLEY * 0.95);
  const grow = (from: number, to: number, size: number) => interpolate(frame, [from, to], [0, size], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const shrink = (from: number, to: number) => interpolate(frame, [from, to], [1, 0], { ...clamp, easing: Easing.in(Easing.quad) });
  // Out from the point in layers, then back into it in reverse: the word, the white, the accent.
  const outer = grow(0, 12, full) * shrink(17, 27);
  const inner = grow(3, 13, Math.min(full * 0.62, 820)) * shrink(16, 24);
  const pop = ramp(frame, 7, 8, OVERSHOOT) * shrink(14, 20);
  const turn = frame * 0.6;
  // A fresh, slightly different outline every three frames, as hand-drawn comics boil.
  const boil = Math.floor(frame / 3);
  const size = Math.min(230, 900 / Math.max(2.5, [...word].length * 0.66));
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
          <g transform={`translate(${x} ${y}) rotate(${turn})`}>
            {outer > 0 ? <polygon points={star(`o${boil}`, outer)} fill={C.accent} stroke={C.bg} strokeWidth={10} strokeLinejoin="round" /> : null}
            {inner > 0 ? <polygon points={star(`i${boil}`, inner)} fill={C.text} stroke={C.bg} strokeWidth={10} strokeLinejoin="round" /> : null}
          </g>
        </svg>
        {word && pop > 0 ? (
          <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(-7deg) scale(${pop})` }}>
            <div style={{ fontFamily, fontSize: size, fontWeight: 900, letterSpacing: -2, lineHeight: 1, color: C.accent, textTransform: "uppercase", whiteSpace: "nowrap", textShadow: outline(10, C.bg) }}>{word}</div>
          </div>
        ) : null}
      </AbsoluteFill>
    </Stage>
  );
};
