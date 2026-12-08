import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, SAFE_TOP, fontFamily } from "../../shared/theme";
import { cardStyle, useExit } from "../kit";

export const dayCounterSchema = z.object({
  bg: bgSchema,
  // Today's day, and how many in the series.
  day: z.number().int().min(1),
  total: z.number().int().min(1).max(100),
  // What the series is: "30-day challenge", "Building in public".
  label: z.string(),
  top: z.number().optional(),
});

// "Day 12 of 30" for a series: the days fill in, then today's lights up.
export const DayCounter: React.FC<z.infer<typeof dayCounterSchema>> = ({ bg, day, total, label, top = SAFE_TOP + 20 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const today = Math.min(day, total);
  const drop = ramp(frame, 0, 9, EASE_OUT);
  // The days before today fill in quickly, then today pops.
  const fillEnd = 8 + Math.min(18, today);
  const filled = interpolate(frame, [8, fillEnd], [0, today - 1], { ...clamp, easing: EASE_OUT });
  const pop = ramp(frame, fillEnd, 9, OVERSHOOT);
  const shown = Math.max(1, Math.round(filled) + (pop > 0 ? 1 : 0));
  const gap = total > 40 ? 3 : 6;
  const segW = (872 - (total - 1) * gap) / total;

  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: ramp(frame, 0, 4) * (1 - exit) }}>
        <div
          style={{
            ...cardStyle,
            position: "absolute",
            left: 70,
            width: 940,
            top,
            padding: "26px 34px 32px",
            fontFamily,
            color: C.text,
            transform: `translateY(${(1 - drop) * -40 - exit * 20}px)`,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 20 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
              <span style={{ fontSize: 84, fontWeight: 900, letterSpacing: -2, lineHeight: 1 }}>Day</span>
              <span style={{ fontFamily: MONO, fontSize: 92, fontWeight: 800, lineHeight: 1, color: C.accentLight, fontVariantNumeric: "tabular-nums" }}>{shown}</span>
              <span style={{ fontFamily: MONO, fontSize: 48, fontWeight: 600, color: C.muted }}>/{total}</span>
            </div>
            <div style={{ fontFamily: MONO, fontSize: 26, fontWeight: 600, color: C.accentLight, textTransform: "uppercase", letterSpacing: 2, textAlign: "right", maxWidth: 380 }}>{label}</div>
          </div>
          <div style={{ display: "flex", gap, marginTop: 24 }}>
            {Array.from({ length: total }, (_, i) => {
              const isToday = i === today - 1;
              const on = isToday ? pop : Math.max(0, Math.min(1, filled - i + 1));
              return (
                <div
                  key={i}
                  style={{
                    width: segW,
                    height: 24,
                    borderRadius: Math.min(6, segW / 2),
                    background: isToday && pop > 0 ? C.highlight : on > 0.5 ? C.accent : C.line,
                    transform: isToday ? `scaleY(${1 + 0.5 * Math.sin(Math.PI * Math.min(1, pop))})` : undefined,
                  }}
                />
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
