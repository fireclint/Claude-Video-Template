import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { CheckIcon } from "../../shared/ui";
import { cardStyle, useExit } from "../kit";

export const pollSchema = z.object({
  bg: bgSchema,
  question: z.string(),
  // Two to four choices. Percentages only from a real poll; leave them out of anything that isn't one.
  options: z.array(z.object({ text: z.string(), percent: z.number().min(0).max(100) })),
  // When the results fill in, in seconds.
  revealAt: z.number(),
  top: z.number().optional(),
});

const QUIET = `color-mix(in srgb, ${C.text} 22%, ${C.bg})`;

// "This or that?": the choices appear, then the results fill in and the winner gets a tick.
export const Poll: React.FC<z.infer<typeof pollSchema>> = ({ bg, question, options, revealAt, top = SPLIT.top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const reveal = Math.round(revealAt * fps);
  const fill = ramp(frame, reveal, 20, EASE_OUT);
  const best = options.reduce((b, o, i) => (o.percent > options[b].percent ? i : b), 0);
  const cardIn = ramp(frame, 0, 9, EASE_OUT);

  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: cardIn * (1 - exit) }}>
        <div
          style={{
            ...cardStyle,
            position: "absolute",
            left: 70,
            width: 940,
            top,
            padding: "40px 40px 44px",
            fontFamily,
            color: C.text,
            transform: `translateY(${(1 - cardIn) * 30 - exit * 20}px)`,
          }}
        >
          <div style={{ fontSize: 56, fontWeight: 800, letterSpacing: -1, lineHeight: 1.1, marginBottom: 30 }}>{question}</div>
          {options.map((o, i) => {
            const show = ramp(frame, 6 + i * 4, 8, OVERSHOOT);
            const won = i === best;
            const picked = won ? ramp(frame, reveal - 9, 6) : 0;
            return (
              <div
                key={i}
                style={{
                  position: "relative",
                  height: 108,
                  marginTop: i ? 18 : 0,
                  borderRadius: 22,
                  overflow: "hidden",
                  border: `3px solid ${picked > 0.5 ? C.accentLight : C.line}`,
                  background: C.bg,
                  opacity: show,
                  transform: `scale(${0.94 + 0.06 * show})`,
                }}
              >
                <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${o.percent * fill}%`, background: won ? C.accent : QUIET }} />
                <div style={{ position: "absolute", inset: "0 30px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 44, fontWeight: 700, whiteSpace: "nowrap" }}>
                    {won && fill > 0 ? (
                      <span style={{ display: "inline-flex", transform: `scale(${ramp(frame, reveal + 10, 8, OVERSHOOT)})` }}>
                        <CheckIcon size={44} />
                      </span>
                    ) : null}
                    {o.text}
                  </div>
                  <div style={{ fontFamily: MONO, fontSize: 46, fontWeight: 800, opacity: fill > 0 ? 1 : 0, fontVariantNumeric: "tabular-nums" }}>{Math.round(o.percent * fill)}%</div>
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
