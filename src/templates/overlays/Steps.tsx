import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, clamp, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { CheckIcon } from "../../shared/ui";
import { cardStyle, emphasis, useExit } from "../kit";

export const stepsSchema = z.object({
  bg: bgSchema,
  title: z.string().optional(),
  // Each step becomes the current one `at` seconds into the clip; the one before it gets a tick.
  steps: z.array(z.object({ at: z.number(), text: z.string() })),
  top: z.number().optional(),
});

const BADGE = 84;
const GAP = 30;

// "How it works": numbered steps joined by a line that fills as each one is reached.
export const Steps: React.FC<z.infer<typeof stepsSchema>> = ({ bg, title, steps, top = SPLIT.top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const cardIn = ramp(frame, 0, 9, EASE_OUT);
  const frames = steps.map((s) => Math.round(s.at * fps));
  const current = frames.reduce((acc, f, i) => (frame >= f ? i : acc), -1);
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
            padding: "38px 46px 42px",
            opacity: cardIn * (1 - exit),
            transform: `translateY(${(1 - cardIn) * 30 - exit * 16}px)`,
          }}
        >
          {title ? <div style={{ fontFamily, fontSize: 58, fontWeight: 800, letterSpacing: -1.2, lineHeight: 1.05, marginBottom: 32 }}>{title}</div> : null}
          <div style={{ display: "flex", flexDirection: "column", gap: GAP }}>
            {steps.map((s, i) => {
              const f = frames[i];
              const done = i < current;
              const active = i === current;
              const pop = 1 + 0.14 * Math.sin(interpolate(frame, [f, f + 8], [0, 1], clamp) * Math.PI);
              const next = frames[i + 1];
              const fill = next === undefined ? 0 : ramp(frame, next - 6, 8, EASE_OUT);
              return (
                <div key={i} style={{ position: "relative", display: "flex", alignItems: "center", gap: 30, minHeight: BADGE }}>
                  {next !== undefined ? (
                    <div style={{ position: "absolute", left: BADGE / 2 - 4, top: BADGE, width: 8, height: GAP + 8, background: C.line }}>
                      <div style={{ width: "100%", height: `${fill * 100}%`, background: C.accent }} />
                    </div>
                  ) : null}
                  <div
                    style={{
                      flex: "none",
                      width: BADGE,
                      height: BADGE,
                      borderRadius: BADGE / 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: done ? C.accent : active ? C.text : C.cardRaised,
                      color: active ? C.bg : C.muted,
                      fontFamily: MONO,
                      fontSize: 40,
                      fontWeight: 800,
                      transform: `scale(${active ? pop : 1})`,
                    }}
                  >
                    {done ? <CheckIcon size={44} /> : i + 1}
                  </div>
                  <div
                    style={{
                      fontFamily,
                      fontSize: 50,
                      fontWeight: active ? 800 : 700,
                      lineHeight: 1.12,
                      letterSpacing: -0.5,
                      color: active || done ? C.text : C.muted,
                      opacity: active ? 1 : done ? 0.7 : 0.45,
                    }}
                  >
                    {emphasis(s.text)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
