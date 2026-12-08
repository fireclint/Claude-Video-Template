import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { SPLIT } from "../../shared/layout";
import { C, MONO, fontFamily } from "../../shared/theme";
import { cardStyle, useExit } from "../kit";

export const gaugeSchema = z.object({
  bg: bgSchema,
  // Above the gauge: "Difficulty", "Spice level".
  label: z.string(),
  // Where the needle lands, 0-100.
  value: z.number().min(0).max(100),
  // Under the gauge, once it lands: "Hard", "7/10".
  reading: z.string(),
  // The two ends' labels. Empty = none.
  low: z.string(),
  high: z.string(),
  top: z.number().optional(),
});

const R = 230;
const STROKE = 52;
const SEGMENTS = 5;
const CX = 540;

// A dial whose needle swings up to a reading, overshoots a little and settles.
export const Gauge: React.FC<z.infer<typeof gaugeSchema>> = ({ bg, label, value, reading, low, high, top = SPLIT.top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const cardIn = ramp(frame, 0, 9, EASE_OUT);
  const swing = spring({ frame: frame - 8, fps, config: { damping: 9, stiffness: 90, mass: 0.8 } });
  const v = Math.max(-2, Math.min(103, value * swing));
  const cy = top + 70 + R + STROKE / 2;
  const angle = Math.PI * (1 - v / 100);
  const arc = (from: number, to: number) => {
    const a0 = Math.PI * (1 - from);
    const a1 = Math.PI * (1 - to);
    return `M ${CX + R * Math.cos(a0)} ${cy - R * Math.sin(a0)} A ${R} ${R} 0 0 1 ${CX + R * Math.cos(a1)} ${cy - R * Math.sin(a1)}`;
  };
  const gap = 0.012;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ fontFamily, color: C.text, opacity: cardIn * (1 - exit), transform: `translateY(${(1 - cardIn) * 40 + exit * 24}px)` }}>
        <div style={{ ...cardStyle, position: "absolute", left: 170, width: 740, top, height: cy - top + 175, boxShadow: soft(`0 20px 50px color-mix(in srgb, #000 40%, transparent)`) }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: top + 22, textAlign: "center", fontFamily: MONO, fontSize: 30, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase", color: C.accentLight }}>{label}</div>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <path
              key={i}
              d={arc(i / SEGMENTS + gap, (i + 1) / SEGMENTS - gap)}
              fill="none"
              stroke={`color-mix(in srgb, ${C.accent} ${Math.round(((i + 1) / SEGMENTS) * 100)}%, ${C.bg})`}
              strokeWidth={STROKE}
            />
          ))}
          <line x1={CX} y1={cy} x2={CX + (R - 10) * Math.cos(angle)} y2={cy - (R - 10) * Math.sin(angle)} stroke={C.text} strokeWidth={14} strokeLinecap="round" />
          <circle cx={CX} cy={cy} r={30} fill={C.text} />
          <circle cx={CX} cy={cy} r={12} fill={C.bg} />
        </svg>
        {low ? <div style={{ position: "absolute", left: CX - R - 60, width: 120, top: cy + 12, textAlign: "center", fontFamily: MONO, fontSize: 26, color: C.muted }}>{low}</div> : null}
        {high ? <div style={{ position: "absolute", left: CX + R - 60, width: 120, top: cy + 12, textAlign: "center", fontFamily: MONO, fontSize: 26, color: C.muted }}>{high}</div> : null}
        <div style={{ position: "absolute", left: 200, right: 200, top: cy + 58, textAlign: "center", fontSize: reading.length <= 12 ? 72 : reading.length <= 20 ? 54 : 44, lineHeight: 1.1, fontWeight: 900, letterSpacing: -1.5, opacity: ramp(frame, 26, 6), transform: `scale(${0.85 + 0.15 * ramp(frame, 26, 8, EASE_OUT)})` }}>
          {reading}
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
