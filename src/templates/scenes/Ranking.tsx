import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp, shake } from "../../shared/anim";
import { Kinetic } from "../../shared/Kinetic";
import { C, MONO, fontFamily } from "../../shared/theme";
import { Scene, ZONE, cardStyle, useExit } from "../kit";

export const rankingSchema = z.object({
  // Kinetic markup works: *accent*.
  title: z.string(),
  // Three to five entries, best first. They're revealed from the bottom up, number one last.
  items: z.array(z.string()),
  // Seconds between one reveal and the next.
  stagger: z.number().optional(),
});

// A top-N list filled in from the bottom up, saving number one for last.
export const Ranking: React.FC<z.infer<typeof rankingSchema>> = ({ title, items, stagger = 0.45 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const n = items.length;
  const y0 = ZONE.top + 270;
  const rowH = Math.min(158, (ZONE.bottom - 30 - y0) / Math.max(1, n));
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - exit, transform: `translateY(${-exit * 20}px)` }}>
        <div style={{ position: "absolute", left: ZONE.left, width: ZONE.width, top: ZONE.top, height: 220, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Kinetic text={title} fontSize={84} delay={2} />
        </div>
        {items.map((text, i) => {
          const first = i === 0;
          // Last place first; number one waits an extra beat.
          const start = Math.round((0.5 + (n - 1 - i) * stagger + (first ? 0.3 : 0)) * fps);
          const show = ramp(frame, start, first ? 11 : 9, first ? OVERSHOOT : EASE_OUT);
          const pending = frame < start;
          return (
            <div
              key={i}
              style={{
                ...cardStyle,
                position: "absolute",
                left: ZONE.left,
                width: ZONE.width,
                top: y0 + i * rowH,
                height: rowH - 20,
                display: "flex",
                alignItems: "center",
                gap: 28,
                padding: "0 28px 0 16px",
                border: `3px solid ${first && !pending ? C.accent : C.line}`,
                background: pending ? "transparent" : C.card,
                transform: `translateX(${first ? shake(frame, start + 6, 10, 10) : 0}px)`,
              }}
            >
              <div
                style={{
                  width: rowH - 52,
                  height: rowH - 52,
                  flexShrink: 0,
                  borderRadius: 18,
                  background: first ? C.accent : C.cardRaised,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: MONO,
                  fontSize: 52,
                  fontWeight: 800,
                  color: C.text,
                  opacity: pending ? 0.35 : 1,
                }}
              >
                {i + 1}
              </div>
              <div
                style={{
                  fontFamily,
                  fontSize: first ? 56 : 48,
                  fontWeight: 800,
                  letterSpacing: -0.8,
                  lineHeight: 1.1,
                  opacity: show,
                  transform: `translateX(${(1 - show) * 50}px) scale(${first ? 0.9 + 0.1 * show : 1})`,
                  transformOrigin: "0% 50%",
                }}
              >
                {text}
              </div>
            </div>
          );
        })}
      </div>
    </Scene>
  );
};
