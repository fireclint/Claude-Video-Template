import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, SAFE_TOP, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

const icon = z.enum(["none", "spinner", "check", "cross", "dot", "bell", "arrow"]);
type Icon = z.infer<typeof icon>;
const tone = z.enum(["dark", "accent", "green", "red"]);
type Tone = z.infer<typeof tone>;

export const statusMorphSchema = z.object({
  bg: bgSchema,
  // Each state the pill turns into, from `at` seconds into the clip: a word or two, an icon, or both.
  // Hang them off the words that say them ("hit generate" → spinner → check → "Saved").
  states: z.array(z.object({ at: z.number().min(0), text: z.string(), icon, tone })),
  // top: across the top, like a phone's status pill. center: on the chest, like a button.
  place: z.enum(["top", "center"]),
});

const TONES: Record<Tone, { fill: string; ink: string }> = {
  dark: { fill: C.bg, ink: C.text },
  accent: { fill: C.accent, ink: C.text },
  green: { fill: C.green, ink: C.bg },
  red: { fill: C.red, ink: C.text },
};
const MORPH = 9;

const Glyph: React.FC<{ kind: Icon; size: number; color: string; t: number; frame: number }> = ({ kind, size, color, t, frame }) => {
  const stroke = { stroke: color, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  switch (kind) {
    case "spinner":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${frame * 14}deg)` }}>
          <circle cx={12} cy={12} r={9} {...stroke} opacity={0.25} />
          <path d="M12 3a9 9 0 0 1 9 9" {...stroke} />
        </svg>
      );
    case "check":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24">
          <path d="M5 12.5l4.4 4.4L19 7.5" pathLength={1} strokeDasharray={`${t} 2`} {...stroke} strokeWidth={3.4} />
        </svg>
      );
    case "cross":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24">
          <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" pathLength={1} strokeDasharray={`${t} 2`} {...stroke} strokeWidth={3.4} />
        </svg>
      );
    case "dot":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24">
          <circle cx={12} cy={12} r={6 * (0.6 + 0.4 * t)} fill={C.red} />
        </svg>
      );
    case "bell":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${Math.sin(t * Math.PI * 3) * 18 * (1 - t)}deg)`, transformOrigin: "50% 15%" }}>
          <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" {...stroke} />
          <path d="M10 20.5a2 2 0 0 0 4 0" {...stroke} />
        </svg>
      );
    case "arrow":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `translateX(${(1 - t) * -6}px)` }}>
          <path d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5" {...stroke} />
        </svg>
      );
    default:
      return null;
  }
};

// How wide a state's pill is: an icon alone is a circle; text adds its rough width.
const widthOf = (s: { text: string; icon: Icon }, h: number, size: number) => {
  const textW = s.text ? [...s.text].length * size * 0.56 : 0;
  const iconW = s.icon !== "none" ? size * 1.15 : 0;
  if (!textW) return h;
  return textW + iconW + (iconW ? size * 0.4 : 0) + h * 0.9;
};

const mix = (a: string, b: string, t: number) => `color-mix(in srgb, ${b} ${Math.round(t * 100)}%, ${a})`;

// One pill that changes shape on each cue: its width, color and contents morph from one state to the
// next (a button, a spinner, a check, a short status line), with a small press as each lands.
export const StatusMorph: React.FC<z.infer<typeof statusMorphSchema>> = ({ bg, states, place }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  if (!states.length) return null;
  const top = place === "top";
  const h = top ? 112 : 170;
  const size = top ? 42 : 64;
  const starts = states.map((s) => Math.round(s.at * fps));
  const i = Math.max(0, starts.filter((f) => frame >= f).length - 1);
  const cur = states[i];
  const prev = states[Math.max(0, i - 1)];
  const m = i === 0 ? 1 : ramp(frame, starts[i], MORPH, EASE_OUT);
  const w = interpolate(m, [0, 1], [widthOf(prev, h, size), widthOf(cur, h, size)]);
  const fill = mix(TONES[prev.tone].fill, TONES[cur.tone].fill, m);
  const ink = TONES[cur.tone].ink;
  // A short squash as each new state lands, and a pop as the first appears.
  const since = frame - starts[i];
  const press = i > 0 && since >= 0 && since < 8 ? Math.sin((since / 8) * Math.PI) : 0;
  const enter = ramp(frame, starts[0], 10, OVERSHOOT);
  const scale = (0.6 + 0.4 * enter) * (1 - 0.06 * press) * (1 - 0.15 * exit);
  // The new contents fade up as the old ones fade out.
  const inT = interpolate(since, [2, 8], [0, 1], clamp);
  const outT = i === 0 ? 0 : 1 - interpolate(since, [0, 4], [0, 1], clamp);
  const iconT = ramp(frame, starts[i] + 3, 8, EASE_OUT);
  const content = (s: typeof cur, opacity: number, t: number, color: string) =>
    opacity > 0 ? (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: size * 0.4,
          opacity,
          color,
          fontFamily,
          fontSize: size,
          fontWeight: 800,
          letterSpacing: -size * 0.01,
          whiteSpace: "nowrap",
          transform: `translateY(${(1 - opacity) * (s === cur ? 10 : -10)}px)`,
        }}
      >
        {s.icon !== "none" ? <Glyph kind={s.icon} size={size * 1.15} color={color} t={t} frame={frame} /> : null}
        {s.text}
      </div>
    ) : null;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: Math.min(1, enter * 3) * (1 - exit) }}>
        <div
          style={{
            position: "absolute",
            left: 540 - w / 2,
            top: top ? SAFE_TOP + 24 : 1100 - h / 2,
            width: w,
            height: h,
            borderRadius: h / 2,
            background: fill,
            border: cur.tone === "dark" ? `3px solid ${C.line}` : undefined,
            boxSizing: "border-box",
            overflow: "hidden",
            transform: `scale(${scale})`,
          }}
        >
          {content(prev, outT, 1, TONES[prev.tone].ink)}
          {content(cur, i === 0 ? 1 : inT, i === 0 ? ramp(frame, starts[0] + 3, 8, EASE_OUT) : iconT, ink)}
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
