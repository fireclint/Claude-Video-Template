import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { Kinetic } from "../../shared/Kinetic";
import { formatNumber } from "../../shared/NumberCounter";
import { C, MONO, fontFamily } from "../../shared/theme";
import { Scene, ZONE, useExit } from "../kit";

export const barChartSchema = z.object({
  // Say the finding, not the topic. Kinetic markup works: *accent*.
  title: z.string(),
  // Two to five bars. Mark the one that matters with highlight.
  bars: z.array(z.object({ label: z.string(), value: z.number(), highlight: z.boolean().optional() })),
  prefix: z.string().optional(),
  suffix: z.string().optional(),
  decimals: z.number().optional(),
  // Where the numbers come from. Every statistic in an ad needs one.
  source: z.string().optional(),
});

const MAX_BAR = 660;
// The bars that aren't the point: a quiet mix of the text and background colors.
const QUIET = `color-mix(in srgb, ${C.text} 28%, ${C.bg})`;

// Horizontal bars growing one after another, their values counting with them.
export const BarChart: React.FC<z.infer<typeof barChartSchema>> = ({ title, bars, prefix = "", suffix = "", decimals = 0, source }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const max = Math.max(...bars.map((b) => b.value), 1e-9);
  const areaTop = ZONE.top + 250;
  const areaH = ZONE.bottom - 80 - areaTop;
  const rowH = Math.min(185, areaH / Math.max(1, bars.length));
  const sourceIn = ramp(frame, Math.round((0.5 + bars.length * 0.25) * fps) + 14, 8, EASE_OUT);
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - exit, transform: `translateY(${-exit * 20}px)` }}>
        <div style={{ position: "absolute", left: ZONE.left, width: ZONE.width, top: ZONE.top, height: 220, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Kinetic text={title} fontSize={84} delay={2} />
        </div>
        {bars.map((b, i) => {
          const start = Math.round((0.5 + i * 0.25) * fps);
          const g = ramp(frame, start, 18, EASE_OUT);
          const labelIn = ramp(frame, start - 4, 6, EASE_OUT);
          const w = Math.max(12, (b.value / max) * MAX_BAR * g);
          return (
            <div key={i} style={{ position: "absolute", left: ZONE.left, width: ZONE.width, top: areaTop + i * rowH, height: rowH, opacity: labelIn }}>
              <div style={{ fontFamily, fontSize: 44, fontWeight: 700, color: b.highlight ? C.text : C.muted, marginBottom: 12, whiteSpace: "nowrap" }}>{b.label}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
                <div style={{ width: w, height: 80, borderRadius: 14, background: b.highlight ? C.accent : QUIET }} />
                <div style={{ fontFamily: MONO, fontSize: 54, fontWeight: 800, color: b.highlight ? C.text : C.muted, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                  {prefix}
                  {formatNumber(b.value * g, decimals)}
                  {suffix}
                </div>
              </div>
            </div>
          );
        })}
        {source ? (
          <div style={{ position: "absolute", left: ZONE.left, top: ZONE.bottom - 54, fontFamily: MONO, fontSize: 28, fontWeight: 500, color: C.accentLight, opacity: sourceIn }}>
            {source}
          </div>
        ) : null}
      </div>
    </Scene>
  );
};
