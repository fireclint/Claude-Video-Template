import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, SAFE_TOP, fontFamily } from "../../shared/theme";
import { CheckIcon } from "../../shared/ui";
import { useExit } from "../kit";

export const stopwatchSchema = z.object({
  bg: bgSchema,
  // Above the time: "Time", "Done in", "Total".
  label: z.string(),
  // The time it counts from and to, in seconds. Use the real time it took.
  from: z.number().min(0),
  to: z.number().min(0),
  // How long the count runs on screen, in seconds: shorter than `to - from` fast-forwards it.
  countSeconds: z.number().min(0.2),
  top: z.number().optional(),
});

// m:ss.cc
const clock = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const cs = Math.floor((s * 100) % 100);
  return `${m}:${String(sec).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
};

const RING = 78;

// A running timer in the top corner. When it stops, the ring becomes a tick.
export const Stopwatch: React.FC<z.infer<typeof stopwatchSchema>> = ({ bg, label, from, to, countSeconds, top = SAFE_TOP + 24 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const start = 6;
  const end = start + Math.round(countSeconds * fps);
  const p = interpolate(frame, [start, end], [0, 1], clamp);
  const done = frame >= end;
  const pop = ramp(frame, 0, 9, OVERSHOOT);
  const tick = ramp(frame, end, 9, OVERSHOOT);
  const circ = Math.PI * (RING - 10);

  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <div
          style={{
            position: "absolute",
            right: 70,
            top,
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "16px 34px 16px 18px",
            borderRadius: 30,
            background: C.bg,
            border: `3px solid ${done ? C.accent : C.line}`,
            fontFamily,
            color: C.text,
            opacity: ramp(frame, 0, 3) * (1 - exit),
            transform: `scale(${(0.85 + 0.15 * pop) * (1 - 0.15 * exit)})`,
            transformOrigin: "100% 0%",
          }}
        >
          <div style={{ width: RING, height: RING, position: "relative" }}>
            {done ? (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: RING / 2,
                  background: C.accent,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: `scale(${tick})`,
                }}
              >
                <CheckIcon size={50} />
              </div>
            ) : (
              <svg width={RING} height={RING}>
                <circle cx={RING / 2} cy={RING / 2} r={(RING - 10) / 2} fill="none" stroke={C.line} strokeWidth={8} />
                <circle
                  cx={RING / 2}
                  cy={RING / 2}
                  r={(RING - 10) / 2}
                  fill="none"
                  stroke={C.accent}
                  strokeWidth={8}
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - p)}
                  transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
                />
              </svg>
            )}
          </div>
          <div>
            <div style={{ fontFamily: MONO, fontSize: 24, fontWeight: 600, color: C.accentLight, textTransform: "uppercase", letterSpacing: 2 }}>{label}</div>
            <div style={{ fontFamily: MONO, fontSize: 64, fontWeight: 800, lineHeight: 1.05, fontVariantNumeric: "tabular-nums" }}>{clock(from + (to - from) * p)}</div>
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
