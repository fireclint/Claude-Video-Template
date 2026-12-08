import React from "react";
import { useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { Kinetic } from "../../shared/Kinetic";
import { formatNumber } from "../../shared/NumberCounter";
import { C, MONO, fontFamily } from "../../shared/theme";
import { Scene, ZONE, useExit } from "../kit";

export const donutChartSchema = z.object({
  // Say the finding. Kinetic markup works: *accent*.
  title: z.string(),
  percent: z.number().min(0).max(100),
  // What the percentage is of, under the number.
  label: z.string(),
  // Where it comes from. Every statistic in an ad needs one.
  source: z.string().optional(),
});

const R = 262;
const STROKE = 66;
const QUIET = `color-mix(in srgb, ${C.text} 18%, ${C.bg})`;

// One percentage as a ring that fills while the number counts up in its middle.
export const DonutChart: React.FC<z.infer<typeof donutChartSchema>> = ({ title, percent, label, source }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const fill = ramp(frame, 12, 28, EASE_OUT);
  const ringIn = ramp(frame, 4, 10, EASE_OUT);
  const cx = 540;
  // Under the title, and clear of the source line at the bottom of the zone.
  const cy = ZONE.top + 236 + R + STROKE / 2;
  const circ = 2 * Math.PI * R;
  const value = percent * fill;
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - exit, transform: `translateY(${-exit * 20}px)` }}>
        <div style={{ position: "absolute", left: ZONE.left, width: ZONE.width, top: ZONE.top, height: 220, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Kinetic text={title} fontSize={84} delay={2} />
        </div>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: ringIn, transform: `scale(${0.9 + 0.1 * ringIn})`, transformOrigin: `${cx}px ${cy}px` }}>
          <circle cx={cx} cy={cy} r={R} fill="none" stroke={QUIET} strokeWidth={STROKE} />
          <circle
            cx={cx}
            cy={cy}
            r={R}
            fill="none"
            stroke={C.accent}
            strokeWidth={STROKE}
            strokeLinecap={value > 0.5 ? "round" : "butt"}
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - value / 100)}
            transform={`rotate(-90 ${cx} ${cy})`}
          />
        </svg>
        <div style={{ position: "absolute", left: cx - R + STROKE, width: (R - STROKE) * 2, top: cy - 140, height: 280, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
          <div style={{ fontFamily: MONO, fontSize: 136, fontWeight: 800, lineHeight: 1, letterSpacing: -4, fontVariantNumeric: "tabular-nums" }}>{formatNumber(value)}%</div>
          <div style={{ fontFamily, fontSize: 38, fontWeight: 700, color: C.muted, marginTop: 14, lineHeight: 1.15, opacity: ramp(frame, 20, 8) }}>{label}</div>
        </div>
        {source ? (
          <div style={{ position: "absolute", left: ZONE.left, top: ZONE.bottom - 54, fontFamily: MONO, fontSize: 28, fontWeight: 500, color: C.accentLight, opacity: ramp(frame, 40, 8) }}>{source}</div>
        ) : null}
      </div>
    </Scene>
  );
};
