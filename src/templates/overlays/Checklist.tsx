import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, clamp, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { cardStyle, emphasis, useExit } from "../kit";

export const checklistSchema = z.object({
  bg: bgSchema,
  title: z.string().optional(),
  // Each item lights up and gets its tick `at` seconds into the clip: hang these off the words that say them.
  // *word* is set in the light accent.
  items: z.array(z.object({ at: z.number(), text: z.string() })),
  // Top of the card. The default fills the SPLIT panel.
  top: z.number().optional(),
});

const BOX = 62;

// A list on a card, every item waiting dimmed, each one ticked off as it's said.
export const Checklist: React.FC<z.infer<typeof checklistSchema>> = ({ bg, title, items, top = SPLIT.top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const cardIn = ramp(frame, 0, 9, EASE_OUT);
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
          {title ? <div style={{ fontFamily, fontSize: 58, fontWeight: 800, letterSpacing: -1.2, lineHeight: 1.05, marginBottom: 30 }}>{title}</div> : null}
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            {items.map((it, i) => {
              const f = Math.round(it.at * fps);
              const on = ramp(frame, f, 6, EASE_OUT);
              const tick = ramp(frame, f + 3, 7, EASE_OUT);
              const bump = 1 + 0.16 * Math.sin(interpolate(frame, [f + 3, f + 10], [0, 1], clamp) * Math.PI);
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 28, transform: `translateX(${on * 8}px)` }}>
                  <div
                    style={{
                      position: "relative",
                      flex: "none",
                      width: BOX,
                      height: BOX,
                      borderRadius: 16,
                      boxSizing: "border-box",
                      border: `4px solid ${tick > 0 ? C.accent : C.line}`,
                      background: tick > 0 ? C.accent : "transparent",
                      transform: `scale(${bump})`,
                    }}
                  >
                    <svg width={BOX - 8} height={BOX - 8} viewBox="0 0 24 24" fill="none" style={{ position: "absolute", inset: 0 }}>
                      <path
                        d="M5 12.5l4.4 4.4L19 7.5"
                        pathLength={1}
                        stroke={C.text}
                        strokeWidth={3.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray={`${tick} 2`}
                      />
                    </svg>
                  </div>
                  <div
                    style={{
                      fontFamily,
                      fontSize: 50,
                      fontWeight: 700,
                      lineHeight: 1.15,
                      letterSpacing: -0.5,
                      color: on > 0.5 ? C.text : C.muted,
                      opacity: 0.4 + 0.6 * on,
                    }}
                  >
                    {emphasis(it.text)}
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
