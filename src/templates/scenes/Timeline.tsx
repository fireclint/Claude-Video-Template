import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Kinetic } from "../../shared/Kinetic";
import { C, MONO, fontFamily } from "../../shared/theme";
import { Scene, ZONE, useExit } from "../kit";

export const timelineSchema = z.object({
  // Kinetic markup works: *accent*.
  title: z.string(),
  // Two to five moments, oldest first: a short date and what happened.
  events: z.array(z.object({ date: z.string(), text: z.string() })),
  // Seconds between one event and the next.
  stagger: z.number().optional(),
});

const LINE_X = ZONE.left + 44;
const DOT = 38;

// A line runs down the frame and each moment lands on it in turn; the last one is where things stand.
export const Timeline: React.FC<z.infer<typeof timelineSchema>> = ({ title, events, stagger = 0.6 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const y0 = ZONE.top + 280;
  const rowH = Math.min(200, (ZONE.bottom - 40 - y0) / Math.max(1, events.length));
  const startOf = (i: number) => Math.round((0.45 + i * stagger) * fps);
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - exit, transform: `translateY(${-exit * 20}px)` }}>
        <div style={{ position: "absolute", left: ZONE.left, width: ZONE.width, top: ZONE.top, height: 220, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Kinetic text={title} fontSize={84} delay={2} />
        </div>
        {events.map((e, i) => {
          const s = startOf(i);
          const y = y0 + i * rowH;
          const dot = ramp(frame, s, 9, OVERSHOOT);
          const text = ramp(frame, s + 2, 9, EASE_OUT);
          const last = i === events.length - 1;
          // The line grows from this dot to the next one while waiting for it.
          const grow = last ? 0 : ramp(frame, s + 4, startOf(i + 1) - s - 4, EASE_OUT);
          return (
            <React.Fragment key={i}>
              {!last ? <div style={{ position: "absolute", left: LINE_X - 4, top: y + DOT / 2, width: 8, height: rowH * grow, borderRadius: 4, background: C.line }} /> : null}
              <div
                style={{
                  position: "absolute",
                  left: LINE_X - DOT / 2,
                  top: y,
                  width: DOT,
                  height: DOT,
                  borderRadius: DOT / 2,
                  boxSizing: "border-box",
                  background: last ? C.accent : C.bg,
                  border: `7px solid ${C.accent}`,
                  transform: `scale(${dot})`,
                }}
              />
              <div style={{ position: "absolute", left: LINE_X + 54, width: ZONE.left + ZONE.width - LINE_X - 54, top: y - 8, opacity: text, transform: `translateX(${(1 - text) * 24}px)` }}>
                <div style={{ fontFamily: MONO, fontSize: 32, fontWeight: 700, color: C.accentLight, letterSpacing: 1 }}>{e.date}</div>
                <div style={{ fontFamily, fontSize: 48, fontWeight: 800, lineHeight: 1.12, letterSpacing: -0.8, marginTop: 6, color: last ? C.text : `color-mix(in srgb, ${C.text} 82%, ${C.bg})` }}>{e.text}</div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </Scene>
  );
};
