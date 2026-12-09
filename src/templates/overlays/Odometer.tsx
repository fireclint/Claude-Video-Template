import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const odometerSchema = z.object({
  bg: bgSchema,
  // The number it rolls to. Only a real one: your followers, views, sales, days in a row.
  value: z.number().min(0),
  // Digits after the point.
  decimals: z.number().int().min(0).max(2),
  // Before and after the number: "$", "+", "%", "k". Empty = none.
  prefix: z.string(),
  suffix: z.string(),
  // A short line above it: "Followers", "Days in a row". Empty = none.
  label: z.string(),
  // When the wheels start turning (seconds into the clip), and how long until the last one settles.
  at: z.number().min(0),
  seconds: z.number().min(0.5).max(6),
  // Centre of the counter, in frame pixels down. The default sits on the chest.
  y: z.number().optional(),
});

const mix = (a: string, b: string, t: number) => `color-mix(in srgb, ${b} ${Math.round(t * 100)}%, ${a})`;
const mod10 = (n: number) => ((n % 10) + 10) % 10;

// The characters of the number as shown: digits roll, separators and the point stay put.
const charsOf = (value: number, decimals: number) => {
  const [whole, frac] = value.toFixed(decimals).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return [...(frac ? `${grouped}.${frac}` : grouped)];
};

// One digit's wheel: a strip of 0-9 seen through a window, turning `turns` full times before it stops
// on `digit` with a little mechanical overshoot.
const Wheel: React.FC<{ digit: number; turns: number; from: number; to: number; w: number; h: number; size: number }> = ({ digit, turns, from, to, w, h, size }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [from, to], [0, 1], { ...clamp, easing: OVERSHOOT });
  const pos = (turns * 10 + digit) * p;
  const base = Math.floor(pos);
  const frac = pos - base;
  const landed = frame >= to ? 1 - ramp(frame, to, 10, EASE_OUT) : 0;
  return (
    <div style={{ position: "relative", width: w, height: h, borderRadius: w * 0.16, overflow: "hidden", background: C.card, border: `3px solid ${mix(C.line, C.accent, landed)}`, boxSizing: "border-box" }}>
      {[-1, 0, 1, 2].map((j) => (
        <div
          key={j}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: (j - frac) * h,
            height: h,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: MONO,
            fontSize: size,
            fontWeight: 700,
            color: C.text,
          }}
        >
          {mod10(base + j)}
        </div>
      ))}
    </div>
  );
};

// A number that rolls into place like a mechanical counter: each digit's wheel spins and settles in
// turn, left to right, then an accent bar underlines the total.
export const Odometer: React.FC<z.infer<typeof odometerSchema>> = ({ bg, value, decimals, prefix, suffix, label, at, seconds, y = 1060 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const chars = charsOf(value, decimals);
  const digits = chars.filter((c) => /\d/.test(c)).length;
  const seps = chars.length - digits;
  const extra = [...prefix, ...suffix].length;
  const gap = 10;
  // Window size: as big as fits about 900 px across.
  const w = Math.min(138, 900 / (digits + seps * 0.38 + extra * 0.62 + (chars.length - 1) * 0.08));
  const h = w * 1.42;
  const size = w * 1.12;
  const start = Math.round(at * fps);
  const total = Math.round(seconds * fps);
  const enter = ramp(frame, 0, 10, OVERSHOOT);
  let k = 0;
  const ends: number[] = [];
  const parts = chars.map((c, i) => {
    if (!/\d/.test(c)) {
      return (
        <div key={i} style={{ width: w * 0.38, height: h, display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: h * 0.12, boxSizing: "border-box", fontFamily: MONO, fontSize: size, fontWeight: 700, color: C.accentLight }}>
          {c}
        </div>
      );
    }
    // The leftmost wheel settles first and turns least; each one to its right turns once more and lands later.
    const order = k++;
    const end = start + Math.round(total * (digits > 1 ? 0.45 + (0.55 * order) / (digits - 1) : 1));
    ends.push(end);
    return <Wheel key={i} digit={Number(c)} turns={1 + order} from={start} to={end} w={w} h={h} size={size} />;
  });
  const last = Math.max(start, ...ends);
  const bar = ramp(frame, last + 2, 10, EASE_OUT);
  const pop = frame >= last ? Math.sin(Math.min(1, (frame - last) / 9) * Math.PI) : 0;
  const affix = (text: string) =>
    text ? <div style={{ fontFamily, fontSize: h * 0.62, fontWeight: 900, letterSpacing: -1, color: C.text, whiteSpace: "nowrap", lineHeight: 1 }}>{text}</div> : null;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: Math.min(1, enter * 3) * (1 - exit) }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", transform: `translateY(-50%) translateY(${(1 - enter) * 60}px) scale(${(1 + 0.04 * pop) * (1 - 0.1 * exit)})` }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, padding: "26px 30px 30px", borderRadius: 34, background: C.bg }}>
            {label ? <div style={{ fontFamily: MONO, fontSize: 32, fontWeight: 700, letterSpacing: 5, textTransform: "uppercase", color: C.accentLight }}>{label}</div> : null}
            <div style={{ display: "flex", alignItems: "center", gap }}>
              {affix(prefix)}
              {parts}
              {affix(suffix)}
            </div>
            <div style={{ alignSelf: "stretch", height: 10, borderRadius: 5, background: C.accent, transform: `scaleX(${bar})`, transformOrigin: "left center" }} />
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
