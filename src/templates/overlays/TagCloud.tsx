import React from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const tagCloudSchema = z.object({
  bg: bgSchema,
  // Above the tags. Empty = none.
  title: z.string(),
  // Short words or phrases. *tag* fills it with the accent, for the ones that matter most.
  tags: z.array(z.string()),
  // Seconds between one tag and the next.
  stagger: z.number().min(0.05),
  top: z.number().optional(),
});

// Keywords pop in one after another as pills, a little scattered, then settle into rows.
export const TagCloud: React.FC<z.infer<typeof tagCloudSchema>> = ({ bg, title, tags, stagger, top = SPLIT.top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const titleIn = ramp(frame, 0, 9, EASE_OUT);
  const first = title ? 6 : 2;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit, transform: `translateY(${-exit * 20}px)` }}>
        <div style={{ position: "absolute", left: 70, width: 940, top, fontFamily, color: C.text }}>
          {title ? (
            <div style={{ fontFamily: MONO, fontSize: 34, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", color: C.accentLight, textAlign: "center", marginBottom: 30, opacity: titleIn }}>
              {title}
            </div>
          ) : null}
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 20 }}>
            {tags.map((raw, i) => {
              const hot = raw.length > 2 && raw.startsWith("*") && raw.endsWith("*");
              const text = hot ? raw.slice(1, -1) : raw;
              const at = first + Math.round(i * stagger * fps);
              const pop = ramp(frame, at, 9, OVERSHOOT);
              const settle = ramp(frame, at, 16, EASE_OUT);
              const tilt = (random(`tag${i}`) - 0.5) * 14 * (1 - settle);
              const dx = (random(`tagx${i}`) - 0.5) * 80 * (1 - settle);
              const dy = (random(`tagy${i}`) - 0.5) * 60 * (1 - settle);
              return (
                <div
                  key={i}
                  style={{
                    padding: "16px 34px",
                    borderRadius: 999,
                    background: hot ? C.accent : C.bg,
                    border: `3px solid ${hot ? C.accent : C.line}`,
                    fontSize: 46,
                    fontWeight: hot ? 800 : 700,
                    letterSpacing: -0.4,
                    whiteSpace: "nowrap",
                    opacity: Math.min(1, pop * 3),
                    transform: `translate(${dx}px, ${dy}px) rotate(${tilt}deg) scale(${pop})`,
                  }}
                >
                  {text}
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
