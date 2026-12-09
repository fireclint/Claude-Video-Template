import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { emphasis, useExit } from "../kit";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD");

export const tearCalendarSchema = z.object({
  bg: bgSchema,
  // The page it starts on and the page it lands on, as YYYY-MM-DD. The pages between tear off one by one.
  from: isoDate,
  to: isoDate,
  // A line under the calendar once it lands: "Drops *Friday*", "Launch day". Empty = none.
  label: z.string(),
  // When the pages start tearing (seconds into the clip), and how long until the last one is gone.
  at: z.number().min(0),
  seconds: z.number().min(0.3).max(6),
  // Centre of the calendar, in frame pixels down. The default sits on the chest.
  y: z.number().optional(),
});

const W = 440;
const H = 500;
const BIND = 70;
// Frames a torn page takes to fly off and drop away.
const FLY = 22;
// The most pages that tear on screen; with more days between, it skips ahead in even steps.
const MAX_PAGES = 14;

const DAY = 86400000;
const parse = (iso: string) => {
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isFinite(t) ? t : 0;
};

const Page: React.FC<{ time: number; style?: React.CSSProperties }> = ({ time, style }) => {
  const d = new Date(time);
  const month = d.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
  const weekday = d.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
  return (
    <div style={{ position: "absolute", left: 0, top: BIND, width: W, height: H - BIND, background: C.text, borderRadius: "0 0 28px 28px", display: "flex", flexDirection: "column", alignItems: "center", overflow: "hidden", ...style }}>
      <div style={{ alignSelf: "stretch", height: 76, background: C.red, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 36, fontWeight: 700, letterSpacing: 6, textTransform: "uppercase", color: C.text }}>{month}</div>
      <div style={{ fontFamily, fontSize: 230, fontWeight: 900, lineHeight: 1, letterSpacing: -6, color: C.bg, marginTop: 22 }}>{d.getUTCDate()}</div>
      <div style={{ fontFamily: MONO, fontSize: 32, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase", color: C.muted, marginTop: 8 }}>{weekday}</div>
    </div>
  );
};

// A desk calendar whose pages tear off one after another, each flying away, until it lands on your date.
// For "drops Friday", a countdown to a launch, or how long something took.
export const TearCalendar: React.FC<z.infer<typeof tearCalendarSchema>> = ({ bg, from, to, label, at, seconds, y = 1020 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const a = parse(from);
  const b = Math.max(a, parse(to));
  const days = Math.round((b - a) / DAY);
  const pages = Math.min(days, MAX_PAGES);
  // The date on each page in the pad, first to last: evenly spaced when there are more days than pages.
  const dates = Array.from({ length: pages + 1 }, (_, i) => a + Math.round((days * i) / Math.max(1, pages)) * DAY);
  const start = Math.round(at * fps);
  const span = Math.max(1, Math.round(seconds * fps) - FLY);
  // Pages leave faster and faster, the way you'd rip through a pad.
  const tearAt = (i: number) => start + Math.round(span * Math.pow(i / Math.max(1, pages), 0.8));
  const torn = dates.filter((_, i) => i < pages && frame >= tearAt(i)).length;
  const landed = pages === 0 ? start : tearAt(pages - 1) + 4;
  const enter = ramp(frame, 0, 12, OVERSHOOT);
  const settle = frame >= landed ? Math.sin(Math.min(1, (frame - landed) / 10) * Math.PI) : 0;
  const showLabel = label ? ramp(frame, landed + 4, 10, OVERSHOOT) : 0;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: Math.min(1, enter * 3) * (1 - exit) }}>
        <div style={{ position: "absolute", left: (1080 - W) / 2, top: y - H / 2, width: W, height: H, transform: `translateY(${(1 - enter) * 80}px) scale(${(1 + settle * 0.04) * (1 - 0.1 * exit)})` }}>
          {/* The pad's thickness under the top page */}
          {[3, 2, 1].map((k) => (
            <div key={k} style={{ position: "absolute", left: 6 * k, right: 6 * k, top: BIND, height: H - BIND + k * 9, background: k % 2 ? C.line : C.muted, borderRadius: "0 0 28px 28px" }} />
          ))}
          {/* The page under the one on top, then the top page */}
          {torn + 1 <= pages ? <Page time={dates[torn + 1]} /> : null}
          <Page time={dates[torn]} />
          {/* Pages flying away */}
          {dates.slice(0, pages).map((t, i) => {
            const f = frame - tearAt(i);
            if (f < 0 || f > FLY) return null;
            const p = interpolate(f, [0, FLY], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
            const side = random(`page${i}`) < 0.5 ? -1 : 1;
            return (
              <Page
                key={i}
                time={t}
                style={{ transformOrigin: side > 0 ? "100% 0%" : "0% 0%", transform: `translate(${side * p * 300}px, ${p * p * 1100}px) rotate(${side * p * 55}deg)` }}
              />
            );
          })}
          {/* The binding, with its two rings */}
          <div style={{ position: "absolute", left: 0, top: 0, width: W, height: BIND + 6, borderRadius: "28px 28px 0 0", background: C.accent }} />
          {[0.28, 0.72].map((fx) => (
            <div key={fx} style={{ position: "absolute", left: W * fx - 14, top: -22, width: 28, height: 70, borderRadius: 14, background: C.bg, border: `5px solid ${C.text}`, boxSizing: "border-box" }} />
          ))}
        </div>
        {label ? (
          <div style={{ position: "absolute", left: 0, right: 0, top: y + H / 2 + 50, display: "flex", justifyContent: "center", transform: `scale(${showLabel})` }}>
            <div style={{ padding: "12px 30px", borderRadius: 22, background: C.bg, fontFamily, fontSize: 60, fontWeight: 900, color: C.text, whiteSpace: "nowrap" }}>{emphasis(label)}</div>
          </div>
        ) : null}
      </AbsoluteFill>
    </Stage>
  );
};
