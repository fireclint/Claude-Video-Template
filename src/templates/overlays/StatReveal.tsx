import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, clamp, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { NumberCounter, formatNumber } from "../../shared/NumberCounter";
import { Stage, bgSchema, joinShadows } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { outline } from "../../shared/ui";
import { useExit } from "../kit";

export const statRevealSchema = z.object({
  bg: bgSchema,
  // Counts from `from` to `to`, with an optional prefix ("$") and suffix ("%", "+", "x").
  from: z.number().optional(),
  to: z.number(),
  prefix: z.string().optional(),
  suffix: z.string().optional(),
  decimals: z.number().optional(),
  // What the number counts, in a few words.
  label: z.string(),
  // Where the number comes from. Every statistic in an ad needs one.
  source: z.string().optional(),
  // How long the count takes, in seconds.
  countSeconds: z.number().optional(),
  // Centre of the number, in frame pixels. The default is the middle of the SPLIT panel.
  y: z.number().optional(),
  color: z.enum(["accent", "text", "highlight"]).optional(),
});

// A big number that counts up, lands with a bump, and gets its label and source line.
export const StatReveal: React.FC<z.infer<typeof statRevealSchema>> = ({
  bg,
  from = 0,
  to,
  prefix = "",
  suffix = "",
  decimals = 0,
  label,
  source,
  countSeconds = 1.1,
  y = (SPLIT.top + SPLIT.bottom) / 2 - 60,
  color = "accent",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const start = 0.15;
  const land = Math.round((start + countSeconds) * fps);
  const chars = (prefix + formatNumber(to, decimals) + suffix).length;
  const size = Math.min(250, 930 / (chars * 0.62));
  const bump = 1 + 0.06 * Math.sin(interpolate(frame, [land, land + 7], [0, 1], clamp) * Math.PI);
  const rule = ramp(frame, land - 4, 9, EASE_OUT);
  const labelIn = ramp(frame, land - 8, 8, EASE_OUT);
  const sourceIn = ramp(frame, land, 8, EASE_OUT);
  const shadow = joinShadows(outline(Math.max(5, size * 0.03)), `0 ${Math.max(6, size * 0.04)}px 0 ${C.bg}`);
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <div
          style={{
            position: "absolute",
            left: 60,
            right: 60,
            top: y,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            transform: `translateY(-${size * 0.55}px) translateY(${(1 - ramp(frame, 0, 8, EASE_OUT)) * 30 - exit * 20}px)`,
            opacity: ramp(frame, 0, 4) * (1 - exit),
          }}
        >
          <NumberCounter
            keys={[
              [start, from],
              [start + countSeconds, to],
            ]}
            prefix={prefix}
            suffix={suffix}
            decimals={decimals}
            fontSize={size}
            color={C[color]}
            style={{ textShadow: shadow, transform: `scale(${bump})` }}
          />
          <div style={{ width: 220 * rule, height: 12, marginTop: 34, background: C.accent, borderRadius: 6 }} />
          <div
            style={{
              marginTop: 26,
              maxWidth: 940,
              textAlign: "center",
              fontFamily,
              fontSize: 56,
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: -0.8,
              color: C.text,
              textShadow: outline(5),
              opacity: labelIn,
              transform: `translateY(${(1 - labelIn) * 14}px)`,
            }}
          >
            {label}
          </div>
          {source ? (
            <div
              style={{
                marginTop: 24,
                padding: "8px 18px",
                borderRadius: 8,
                background: C.bg,
                fontFamily: MONO,
                fontSize: 28,
                fontWeight: 500,
                color: C.accentLight,
                whiteSpace: "nowrap",
                opacity: sourceIn,
              }}
            >
              {source}
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
