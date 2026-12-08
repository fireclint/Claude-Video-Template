import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { cardStyle, useExit } from "../kit";

export const priceBreakdownSchema = z.object({
  bg: bgSchema,
  title: z.string(),
  // Each cost and what it is. Real figures only.
  items: z.array(z.object({ label: z.string(), amount: z.number() })),
  // Before and after each amount: "$", "/mo".
  prefix: z.string(),
  suffix: z.string(),
  decimals: z.number().int().min(0).max(2),
  // The bottom line's label. The total is the items added up.
  totalLabel: z.string(),
  // Seconds between one line and the next.
  stagger: z.number().min(0.1),
  top: z.number().optional(),
});

// A list of costs appears line by line, a rule draws under them and the total counts up.
export const PriceBreakdown: React.FC<z.infer<typeof priceBreakdownSchema>> = ({ bg, title, items, prefix, suffix, decimals, totalLabel, stagger, top = SPLIT.top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const cardIn = ramp(frame, 0, 9, EASE_OUT);
  const money = (n: number) => `${prefix}${n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
  const lineAt = (i: number) => Math.round((0.35 + i * stagger) * fps);
  const ruleAt = lineAt(items.length);
  const total = items.reduce((a, it) => a + it.amount, 0);
  const count = ramp(frame, ruleAt + 6, 22, EASE_OUT);
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: cardIn * (1 - exit), transform: `translateY(${(1 - cardIn) * 30 - exit * 20}px)` }}>
        <div style={{ ...cardStyle, position: "absolute", left: 70, width: 940, top, padding: "36px 44px 40px", fontFamily, color: C.text, boxShadow: soft(`0 20px 50px color-mix(in srgb, #000 40%, transparent)`) }}>
          <div style={{ fontSize: 52, fontWeight: 800, letterSpacing: -0.8, marginBottom: 22 }}>{title}</div>
          {items.map((it, i) => {
            const show = ramp(frame, lineAt(i), 8, EASE_OUT);
            return (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "12px 0", fontSize: 42, opacity: show, transform: `translateX(${(1 - show) * 40}px)` }}>
                <span style={{ fontWeight: 600, color: `color-mix(in srgb, ${C.text} 85%, ${C.bg})` }}>{it.label}</span>
                <span style={{ fontFamily: MONO, fontWeight: 700 }}>{money(it.amount)}</span>
              </div>
            );
          })}
          <div style={{ height: 4, borderRadius: 2, background: C.line, margin: "18px 0 20px", width: `${ramp(frame, ruleAt, 10, EASE_OUT) * 100}%` }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", opacity: ramp(frame, ruleAt + 4, 6) }}>
            <span style={{ fontSize: 48, fontWeight: 800 }}>{totalLabel}</span>
            <span style={{ fontFamily: MONO, fontSize: 72, fontWeight: 800, color: C.highlight, fontVariantNumeric: "tabular-nums" }}>{money(total * count)}</span>
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
