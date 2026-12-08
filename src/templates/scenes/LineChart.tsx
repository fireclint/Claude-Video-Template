import React, { useId } from "react";
import { Easing, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { OVERSHOOT, ramp } from "../../shared/anim";
import { Kinetic } from "../../shared/Kinetic";
import { formatNumber } from "../../shared/NumberCounter";
import { C, MONO } from "../../shared/theme";
import { Scene, ZONE, useExit } from "../kit";

export const lineChartSchema = z.object({
  // Say the finding. Kinetic markup works: *accent*.
  title: z.string(),
  // Three to eight points, oldest first: a short label (a month, a year) and its value.
  points: z.array(z.object({ label: z.string(), value: z.number() })),
  prefix: z.string().optional(),
  suffix: z.string().optional(),
  decimals: z.number().optional(),
  // Where the numbers come from. Every statistic in an ad needs one.
  source: z.string().optional(),
});

const X0 = ZONE.left + 40;
const X1 = ZONE.left + ZONE.width - 40;
const Y0 = ZONE.top + 330;
const Y1 = ZONE.bottom - 170;
const DRAW = Easing.inOut(Easing.cubic);

// A line that draws itself left to right from zero, each point popping as it's reached, and the last
// value called out.
export const LineChart: React.FC<z.infer<typeof lineChartSchema>> = ({ title, points, prefix = "", suffix = "", decimals = 0, source }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const id = `area${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const n = Math.max(points.length, 2);
  const max = Math.max(...points.map((p) => p.value), 1e-9) * 1.15;
  const xs = points.map((_, i) => X0 + ((X1 - X0) * i) / (n - 1));
  const ys = points.map((p) => Y1 - (Math.max(0, p.value) / max) * (Y1 - Y0));
  const drawFrom = 12;
  const drawFrames = Math.round(Math.min(2, 0.3 * n) * fps);
  const g = ramp(frame, drawFrom, drawFrames, DRAW);
  const line = points.map((_, i) => `${i ? "L" : "M"} ${xs[i]} ${ys[i]}`).join(" ");
  const area = `${line} L ${xs[xs.length - 1]} ${Y1} L ${xs[0]} ${Y1} Z`;
  const last = points.length - 1;
  const done = drawFrom + drawFrames;
  const callout = ramp(frame, done, 10, OVERSHOOT);

  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - exit, transform: `translateY(${-exit * 20}px)` }}>
        <div style={{ position: "absolute", left: ZONE.left, width: ZONE.width, top: ZONE.top, height: 220, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Kinetic text={title} fontSize={84} delay={2} />
        </div>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={C.accent} stopOpacity={0.4} />
              <stop offset="1" stopColor={C.accent} stopOpacity={0} />
            </linearGradient>
            <clipPath id={`${id}c`}>
              <rect x={X0 - 30} y={0} width={(X1 - X0) * g + 30} height={1920} />
            </clipPath>
          </defs>
          {[0, 0.5, 1].map((f) => (
            <line key={f} x1={X0} x2={X1} y1={Y1 - f * (Y1 - Y0)} y2={Y1 - f * (Y1 - Y0)} stroke={C.line} strokeWidth={2} strokeDasharray={f ? "8 10" : undefined} opacity={ramp(frame, 2, 8)} />
          ))}
          <path d={area} fill={`url(#${id}g)`} clipPath={`url(#${id}c)`} />
          <path d={line} fill="none" stroke={C.accent} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - g} />
          {points.map((_, i) => {
            const reach = ramp(frame, drawFrom + (drawFrames * i) / (n - 1) - 1, 7, OVERSHOOT);
            return <circle key={i} cx={xs[i]} cy={ys[i]} r={14 * reach} fill={i === last ? C.highlight : C.text} stroke={C.bg} strokeWidth={6} />;
          })}
        </svg>
        {points.map((p, i) => (
          <div key={i} style={{ position: "absolute", left: xs[i] - 90, width: 180, top: Y1 + 26, textAlign: "center", fontFamily: MONO, fontSize: 28, fontWeight: 600, color: C.muted, opacity: ramp(frame, 4 + i, 8) }}>
            {p.label}
          </div>
        ))}
        {points.length ? (
          <div
            style={{
              position: "absolute",
              left: Math.min(xs[last], 1010) - 20,
              top: ys[last] - 130,
              transform: `translateX(-100%) scale(${callout})`,
              transformOrigin: "100% 100%",
              fontFamily: MONO,
              fontSize: 54,
              fontWeight: 800,
              background: C.accent,
              borderRadius: 18,
              padding: "10px 22px",
              whiteSpace: "nowrap",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {prefix}
            {formatNumber(points[last].value, decimals)}
            {suffix}
          </div>
        ) : null}
        {source ? (
          <div style={{ position: "absolute", left: ZONE.left, top: ZONE.bottom - 54, fontFamily: MONO, fontSize: 28, fontWeight: 500, color: C.accentLight, opacity: ramp(frame, done + 8, 8) }}>{source}</div>
        ) : null}
      </div>
    </Scene>
  );
};
