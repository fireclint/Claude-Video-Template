import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { useExit, wrapText } from "../kit";

export const faqAccordionSchema = z.object({
  bg: bgSchema,
  // A heading over the list: "FAQ", "Your top questions". Empty = none.
  title: z.string(),
  // Each question with its short answer (accurate, in your own words), and when it opens (seconds into
  // the clip). The one before closes as it opens.
  items: z.array(z.object({ q: z.string(), a: z.string(), at: z.number().min(0) })).min(2).max(6),
  // The band the list fills, in frame pixels down. The default is the SPLIT panel.
  top: z.number().optional(),
  bottom: z.number().optional(),
});

const X = 50;
const RW = 980;
const GAP = 12;
const Q_SIZE = 40;
const A_SIZE = 34;
const PAD = 18;
const BADGE = 56;
const TITLE_H = 58;
// The list shrinks to fit the band, down to this; past it, it scrolls.
const MIN_FIT = 0.72;
// Frames a question takes to open or close.
const OPEN = 12;

const Plus: React.FC<{ open: number }> = ({ open }) => (
  <div style={{ position: "relative", width: 40, height: 40, flexShrink: 0, transform: `rotate(${open * 135}deg)` }}>
    <div style={{ position: "absolute", left: 0, top: 17, width: 40, height: 6, borderRadius: 3, background: open > 0.5 ? C.accent : C.text }} />
    <div style={{ position: "absolute", left: 17, top: 0, width: 6, height: 40, borderRadius: 3, background: open > 0.5 ? C.accent : C.text }} />
  </div>
);

// A list of questions that opens one at a time, like an FAQ page: on each cue a question slides open to
// show its answer while the one before closes, and the list scrolls to keep it in view. For the
// questions people always ask about your product, service or routine.
export const FaqAccordion: React.FC<z.infer<typeof faqAccordionSchema>> = ({ bg, title, items, top = SPLIT.top, bottom = SPLIT.bottom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const band = Math.max(200, bottom - top);
  const head = title ? TITLE_H : 0;
  const textW = RW - PAD * 2 - BADGE - 20 - 40 - 20;
  const rows = items.map((it, i) => {
    const at = Math.round(it.at * fps);
    const next = i + 1 < items.length ? Math.round(items[i + 1].at * fps) : Infinity;
    const open = ramp(frame, at, OPEN, EASE_OUT) * (Number.isFinite(next) ? 1 - ramp(frame, next, OPEN, EASE_OUT) : 1);
    const qLines = wrapText(it.q, 800, Q_SIZE, fontFamily, textW).length;
    const aLines = wrapText(it.a, 600, A_SIZE, fontFamily, textW).length;
    const base = Math.max(BADGE, qLines * Q_SIZE * 1.15) + PAD * 2;
    const answer = aLines * A_SIZE * 1.3 + PAD;
    return { open, base, answer, height: base + answer * open };
  });
  let y = 0;
  const tops = rows.map((r) => {
    const t = y;
    y += r.height + GAP;
    return t;
  });
  // Shrink the list so every question and the longest answer fit the band; if even that's too
  // small, scroll so the open question and its answer stay inside it.
  const room = band - head;
  const needed = rows.reduce((h, r) => h + r.base + GAP, -GAP) + Math.max(...rows.map((r) => r.answer));
  const fit = Math.max(MIN_FIT, Math.min(1, room / needed));
  const focus = rows.reduce((best, r, i) => (r.open > rows[best].open ? i : best), 0);
  const scroll = Math.max(0, Math.min(tops[focus], tops[focus] + rows[focus].height - room / fit));
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit }}>
        {title ? (
          <div style={{ position: "absolute", left: X + (RW * (1 - fit)) / 2, top, height: TITLE_H, display: "flex", alignItems: "center", fontFamily: MONO, fontSize: 34, fontWeight: 700, letterSpacing: 6, textTransform: "uppercase", color: C.accentLight, opacity: ramp(frame, 0, 10, EASE_OUT) }}>
            {title}
          </div>
        ) : null}
        <div style={{ position: "absolute", left: X + (RW * (1 - fit)) / 2, top: top + head, width: RW * fit, height: room, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: RW, height: room / fit, transform: `scale(${fit})`, transformOrigin: "0 0" }}>
          {items.map((it, i) => {
            const r = rows[i];
            const enter = ramp(frame, 2 + i * 3, 12, EASE_OUT);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: 0,
                  width: RW,
                  top: tops[i] - scroll,
                  height: r.height,
                  borderRadius: 24,
                  background: C.bg,
                  border: `3px solid ${r.open > 0.5 ? C.accent : C.line}`,
                  boxSizing: "border-box",
                  overflow: "hidden",
                  opacity: enter,
                  transform: `translateX(${(1 - enter) * -80}px)`,
                }}
              >
                <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 10, background: C.accent, transform: `scaleY(${r.open})`, transformOrigin: "top" }} />
                <div style={{ display: "flex", alignItems: "center", gap: 20, padding: `${PAD}px ${PAD}px`, minHeight: r.base, boxSizing: "border-box" }}>
                  <div style={{ width: BADGE, height: BADGE, flexShrink: 0, borderRadius: BADGE / 2, background: r.open > 0.5 ? C.accent : C.cardRaised, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 30, fontWeight: 800, color: C.text }}>
                    {i + 1}
                  </div>
                  <div style={{ flex: 1, fontFamily, fontSize: Q_SIZE, fontWeight: 800, lineHeight: 1.15, letterSpacing: -0.4, color: C.text }}>{it.q}</div>
                  <Plus open={r.open} />
                </div>
                <div style={{ paddingLeft: PAD + BADGE + 20, paddingRight: PAD + 60, fontFamily, fontSize: A_SIZE, fontWeight: 600, lineHeight: 1.3, color: C.accentLight, opacity: r.open * r.open }}>{it.a}</div>
              </div>
            );
          })}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
