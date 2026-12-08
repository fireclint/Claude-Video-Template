import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { Sheet, Stroke, crossMark, sketchRing } from "../../shared/ink";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const streakCalendarSchema = z.object({
  bg: bgSchema,
  // The month's name and how many days it has.
  month: z.string(),
  days: z.number().int().min(28).max(31),
  // The weekday the 1st falls on: 0 = Monday … 6 = Sunday.
  firstWeekday: z.number().int().min(0).max(6),
  // Today's date: circled, with every day before it crossed off except the missed ones. The streak counts today.
  today: z.number().int().min(1).max(31),
  missed: z.array(z.number().int().min(1).max(31)),
  // After the streak's number: "day streak".
  label: z.string(),
  top: z.number().optional(),
});

const W = 940;
const PAD = 34;
const CELL_W = (W - PAD * 2) / 7;
const CELL_H = 62;
const HEAD = 150;
const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

// A month on a card: each day up to today gets a marker cross in turn, today gets circled, and the
// streak (the days in a row up to today) counts up.
export const StreakCalendar: React.FC<z.infer<typeof streakCalendarSchema>> = ({ bg, month, days, firstWeekday, today, missed, label, top = SPLIT.top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const t = frame / fps;
  const cardIn = ramp(frame, 0, 9, EASE_OUT);
  const last = Math.min(today, days);
  const miss = new Set(missed);
  let streak = 0;
  for (let d = last; d >= 1 && !miss.has(d); d--) streak++;
  const crossed = Array.from({ length: last }, (_, i) => i + 1).filter((d) => !miss.has(d));
  // The crosses go on quickly, one after another, then today is circled.
  const per = Math.min(0.06, 1.1 / Math.max(1, crossed.length));
  const crossAt = (k: number) => 0.3 + k * per;
  const ringAt = crossAt(crossed.length) + 0.1;
  const rows = Math.ceil((firstWeekday + days) / 7);
  const height = HEAD + rows * CELL_H + PAD;
  const cell = (d: number) => {
    const i = firstWeekday + d - 1;
    return { x: 70 + PAD + (i % 7) * CELL_W, y: top + HEAD + Math.floor(i / 7) * CELL_H };
  };
  const count = Math.round(streak * ramp(frame, 0.3 * fps, Math.max(1, (ringAt - 0.3) * fps), EASE_OUT));
  const ring = cell(last);
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ fontFamily, color: C.text, opacity: cardIn * (1 - exit), transform: `translateY(${(1 - cardIn) * 30 + exit * 20}px)` }}>
        <div style={{ position: "absolute", left: 70, top, width: W, height, boxSizing: "border-box", borderRadius: 28, background: C.bg, border: `2px solid ${C.line}`, boxShadow: soft(`0 20px 50px color-mix(in srgb, #000 40%, transparent)`) }}>
          <div style={{ position: "absolute", left: PAD, top: 26, fontSize: 56, fontWeight: 800, letterSpacing: -1 }}>{month}</div>
          <div style={{ position: "absolute", right: PAD, top: 24, display: "flex", alignItems: "baseline", gap: 12 }}>
            <span style={{ fontFamily: MONO, fontSize: 60, fontWeight: 700, color: C.highlight, fontVariantNumeric: "tabular-nums", display: "inline-block", transform: `scale(${1 + 0.12 * (ramp(frame, ringAt * fps, 4) - ramp(frame, ringAt * fps + 4, 6))})` }}>{count}</span>
            <span style={{ fontSize: 34, fontWeight: 700, color: C.muted }}>{label}</span>
          </div>
          {WEEK.map((w, i) => (
            <div key={i} style={{ position: "absolute", left: PAD + i * CELL_W, width: CELL_W, top: HEAD - 46, textAlign: "center", fontFamily: MONO, fontSize: 24, fontWeight: 700, color: C.muted }}>
              {w}
            </div>
          ))}
        </div>
        {Array.from({ length: days }, (_, k) => {
          const d = k + 1;
          const { x, y } = cell(d);
          const past = d <= last && !miss.has(d);
          return (
            <div key={d} style={{ position: "absolute", left: x, top: y, width: CELL_W, height: CELL_H, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 30, fontWeight: d === last ? 700 : 500, color: d === last ? C.text : past ? C.muted : miss.has(d) && d < last ? C.red : `color-mix(in srgb, ${C.muted} 70%, ${C.bg})` }}>
              {d}
            </div>
          );
        })}
        <Sheet band={[top, top + height]} wobble={4} rough={2}>
          {crossed.map((d, k) => {
            if (d === last) return null;
            const { x, y } = cell(d);
            return <Stroke key={d} d={crossMark(x + CELL_W / 2, y + CELL_H / 2, 40)} p={Math.min(1, Math.max(0, (t - crossAt(k)) / 0.12))} color={C.accent} width={7} />;
          })}
          {last >= 1 ? <Stroke d={sketchRing(ring.x + CELL_W / 2, ring.y + CELL_H / 2, 46, 38, "today")} p={Math.min(1, Math.max(0, (t - ringAt) / 0.3))} color={C.highlight} width={7} /> : null}
        </Sheet>
      </AbsoluteFill>
    </Stage>
  );
};
