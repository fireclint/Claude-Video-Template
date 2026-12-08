import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Kinetic } from "../../shared/Kinetic";
import { C, MONO, fontFamily } from "../../shared/theme";
import { CheckIcon, XIcon } from "../../shared/ui";
import { Scene, ZONE, useExit } from "../kit";

const side = z.object({ label: z.string(), items: z.array(z.string()) });

export const comparisonSchema = z.object({
  // Word by word, with Kinetic markup: *accent*, !red!, +green+.
  title: z.string(),
  // The old way (crossed out) and the new way (ticked). Text, not before/after photos: ad platforms
  // restrict those.
  left: side,
  right: side,
  // Seconds between items.
  stagger: z.number().optional(),
});

const Column: React.FC<{
  label: string;
  items: string[];
  starts: number[];
  enter: number;
  good: boolean;
  dim: number;
}> = ({ label, items, starts, enter, good, dim }) => {
  const frame = useCurrentFrame();
  const inP = ramp(frame, enter, 9, good ? OVERSHOOT : EASE_OUT);
  return (
    <div
      style={{
        flex: 1,
        boxSizing: "border-box",
        padding: "40px 30px 46px",
        borderRadius: 26,
        background: C.card,
        border: good ? `5px solid ${C.accent}` : `2px solid ${C.line}`,
        opacity: inP * dim,
        transform: `translateY(${(1 - inP) * 40}px) scale(${good ? interpolate(inP, [0, 1], [0.94, 1]) : 1})`,
      }}
    >
      <div style={{ fontFamily: MONO, fontSize: 32, fontWeight: 700, color: good ? C.accentLight : C.muted, marginBottom: 32 }}>{label}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
        {items.map((it, i) => {
          const p = ramp(frame, starts[i], 7, EASE_OUT);
          return (
            <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 16, opacity: p, transform: `translateX(${(1 - p) * (good ? 24 : -24)}px)` }}>
              <div style={{ flex: "none", marginTop: 2 }}>{good ? <CheckIcon size={48} color={C.green} /> : <XIcon size={48} color={C.red} />}</div>
              <div style={{ fontFamily, fontSize: 46, fontWeight: 700, lineHeight: 1.14, letterSpacing: -0.4, color: good ? C.text : C.muted }}>{it}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Old way vs new way: two columns, the problems crossed out first, then the fixes ticked in.
export const Comparison: React.FC<z.infer<typeof comparisonSchema>> = ({ title, left, right, stagger = 0.32 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const f = (s: number) => Math.round(s * fps);
  const leftStarts = left.items.map((_, i) => f(0.55 + i * stagger));
  const rightEnter = f(0.55 + left.items.length * stagger + 0.2);
  const rightStarts = right.items.map((_, i) => rightEnter + 6 + f(i * stagger));
  const dim = 1 - 0.45 * ramp(frame, rightEnter, 8, EASE_OUT);
  const vs = ramp(frame, f(0.4), 8, OVERSHOOT);
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - exit, transform: `translateY(${-exit * 20}px)` }}>
        <div style={{ position: "absolute", left: ZONE.left, width: ZONE.width, top: ZONE.top, height: 220, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Kinetic text={title} fontSize={86} delay={2} />
        </div>
        <div style={{ position: "absolute", left: ZONE.left, width: ZONE.width, top: ZONE.top + 300, display: "flex", gap: 22, alignItems: "stretch" }}>
          <Column label={left.label} items={left.items} starts={leftStarts} enter={f(0.3)} good={false} dim={dim} />
          <Column label={right.label} items={right.items} starts={rightStarts} enter={rightEnter} good dim={1} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 540 - 48,
            top: ZONE.top + 300 - 48,
            width: 96,
            height: 96,
            borderRadius: 48,
            background: C.text,
            color: C.bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily,
            fontSize: 38,
            fontWeight: 900,
            letterSpacing: -1,
            transform: `scale(${vs})`,
          }}
        >
          VS
        </div>
      </div>
    </Scene>
  );
};
