import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { CheckIcon } from "../../shared/ui";
import { cardStyle, useExit } from "../kit";

export const loadingBarSchema = z.object({
  bg: bgSchema,
  // While it fills, and once it's full: "Uploading…" → "Done".
  label: z.string(),
  done: z.string(),
  // How long it takes to fill, in seconds.
  seconds: z.number().min(0.5),
  // Fill in fits and starts, the way real progress bars do, rather than smoothly.
  stutter: z.boolean(),
  top: z.number().optional(),
});

// [share of the time, share filled]: quick, a pause, a crawl near the end, done.
const STUTTER: [number, number][] = [
  [0, 0],
  [0.22, 0.38],
  [0.4, 0.42],
  [0.7, 0.83],
  [0.86, 0.86],
  [1, 1],
];

// A progress bar that fills, then turns green with a tick.
export const LoadingBar: React.FC<z.infer<typeof loadingBarSchema>> = ({ bg, label, done, seconds, stutter, top = 1010 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const start = 6;
  const end = start + Math.round(seconds * fps);
  const p = (frame - start) / (end - start);
  const fill = stutter
    ? interpolate(p, STUTTER.map((k) => k[0]), STUTTER.map((k) => k[1]), { ...clamp, easing: EASE_OUT })
    : interpolate(p, [0, 1], [0, 1], { ...clamp, easing: EASE_OUT });
  const finished = frame >= end;
  const tick = ramp(frame, end, 8, OVERSHOOT);
  const cardIn = ramp(frame, 0, 9, EASE_OUT);
  const barColor = finished ? C.green : C.accent;
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <div
          style={{
            ...cardStyle,
            position: "absolute",
            left: 70,
            width: 940,
            top,
            padding: "34px 40px 40px",
            fontFamily,
            color: C.text,
            opacity: cardIn * (1 - exit),
            transform: `translateY(${(1 - cardIn) * 40 + exit * 24}px)`,
            boxShadow: soft(`0 20px 50px color-mix(in srgb, #000 40%, transparent)`),
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 48, fontWeight: 800, letterSpacing: -0.6 }}>
              {finished ? (
                <div style={{ width: 60, height: 60, borderRadius: 30, background: C.green, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${tick})` }}>
                  <CheckIcon size={40} color={C.bg} stroke={3.8} />
                </div>
              ) : null}
              {finished ? done : label}
            </div>
            <div style={{ fontFamily: MONO, fontSize: 48, fontWeight: 800, fontVariantNumeric: "tabular-nums", color: finished ? C.green : C.text }}>{Math.round(fill * 100)}%</div>
          </div>
          <div style={{ height: 34, borderRadius: 17, background: C.line, marginTop: 24, overflow: "hidden" }}>
            <div style={{ width: `${fill * 100}%`, height: "100%", borderRadius: 17, background: barColor }} />
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
