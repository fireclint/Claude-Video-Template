import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const modeToggleSchema = z.object({
  bg: bgSchema,
  // What's being switched: "Honest mode", "Full body mode", "Do not disturb".
  label: z.string(),
  // The words either side of the switch flipping: "OFF" → "ON".
  off: z.string(),
  on: z.string(),
  // When it flips, in seconds into the clip.
  at: z.number().min(0),
  // The switch's color once it's on.
  tone: z.enum(["accent", "green", "red"]),
  // Centre of the pill, in frame pixels down. The default sits on the chest.
  y: z.number().optional(),
});

const TRACK = { w: 156, h: 88 };
const KNOB = 70;
const mix = (a: string, b: string, t: number) => `color-mix(in srgb, ${b} ${Math.round(t * 100)}%, ${a})`;

// A label with a switch beside it that flips on with a click: the knob slides across, the track
// lights up and the word beside it rolls from "OFF" to "ON".
export const ModeToggle: React.FC<z.infer<typeof modeToggleSchema>> = ({ bg, label, off, on, at, tone, y = 1080 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const f = Math.round(at * fps);
  const enter = ramp(frame, 0, 10, OVERSHOOT);
  const flip = ramp(frame, f, 9, OVERSHOOT);
  const color = ramp(frame, f, 6, EASE_OUT);
  const since = frame - f;
  const bump = since >= 0 && since < 10 ? Math.sin((since / 10) * Math.PI) : 0;
  const lit = { accent: C.accent, green: C.green, red: C.red }[tone];
  const roll = ramp(frame, f + 1, 7, EASE_OUT);
  const word = (text: string, shown: number, dir: number, c: string) => (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: shown, transform: `translateY(${(1 - shown) * 40 * dir}px)`, color: c }}>{text}</div>
  );
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: Math.min(1, enter * 3) * (1 - exit) }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", transform: `translateY(-50%) translateY(${(1 - enter) * 60}px) scale(${(1 + 0.05 * bump) * (1 - 0.1 * exit)})` }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 30,
              padding: "22px 24px 22px 44px",
              borderRadius: 40,
              background: C.bg,
              border: `3px solid ${frame >= f ? mix(C.line, lit, color) : C.line}`,
            }}
          >
            <div style={{ fontFamily, fontSize: [...label].length > 11 ? 46 : 56, fontWeight: 900, letterSpacing: -1, textTransform: "uppercase", whiteSpace: "nowrap" }}>{label}</div>
            <div style={{ position: "relative", width: Math.max(off.length, on.length) * 30 + 20, height: 60, overflow: "hidden", fontFamily: MONO, fontSize: 46, fontWeight: 700 }}>
              {word(off, 1 - roll, -1, C.muted)}
              {word(on, roll, 1, lit)}
            </div>
            <div style={{ position: "relative", width: TRACK.w, height: TRACK.h, borderRadius: TRACK.h / 2, background: mix(C.line, lit, color), flex: "none" }}>
              <div
                style={{
                  position: "absolute",
                  top: (TRACK.h - KNOB) / 2,
                  left: (TRACK.h - KNOB) / 2 + flip * (TRACK.w - TRACK.h),
                  width: KNOB,
                  height: KNOB,
                  borderRadius: KNOB / 2,
                  background: C.text,
                  // Squashes as it slides.
                  transform: `scaleX(${1 + 0.25 * (since >= 0 && since < 6 ? Math.sin((since / 6) * Math.PI) : 0)})`,
                }}
              />
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
