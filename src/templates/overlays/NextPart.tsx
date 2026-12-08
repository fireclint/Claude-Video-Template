import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { emphasis, useExit } from "../kit";

export const nextPartSchema = z.object({
  bg: bgSchema,
  // The next part's number, and how many parts the series has (0 = not saying).
  part: z.number().int().min(1),
  total: z.number().int().min(0).max(20),
  // What's in it: "How I priced it". *word* = accent.
  title: z.string(),
  // The small line under it: "Follow so you don't miss it".
  note: z.string(),
  top: z.number().optional(),
});

// The end of a part in a series: the next part's number slams onto a card with what's in it, and the
// series' parts light up to where you are.
export const NextPart: React.FC<z.infer<typeof nextPartSchema>> = ({ bg, part, total, title, note, top = 960 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const card = ramp(frame, 0, 9, EASE_OUT);
  const slam = ramp(frame, 5, 9, OVERSHOOT);
  const text = ramp(frame, 9, 8, EASE_OUT);
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ alignItems: "center", fontFamily, color: C.text }}>
        <div
          style={{
            position: "absolute",
            top,
            width: 920,
            display: "flex",
            alignItems: "stretch",
            borderRadius: 30,
            overflow: "hidden",
            background: C.bg,
            border: `2px solid ${C.line}`,
            boxShadow: soft(`0 22px 50px color-mix(in srgb, #000 45%, transparent)`),
            opacity: Math.min(1, card * 2) * (1 - exit),
            transform: `translateY(${(1 - card) * 60 + exit * 30}px)`,
          }}
        >
          <div style={{ width: 230, flexShrink: 0, background: C.accent, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "22px 0" }}>
            <div style={{ fontFamily: MONO, fontSize: 30, fontWeight: 700, letterSpacing: 4 }}>PART</div>
            <div style={{ fontSize: 150, fontWeight: 900, lineHeight: 1, letterSpacing: -4, transform: `scale(${0.4 + 0.6 * slam})` }}>{part}</div>
          </div>
          <div style={{ flex: 1, padding: "30px 36px", display: "flex", flexDirection: "column", justifyContent: "center", opacity: text, transform: `translateX(${(1 - text) * 24}px)` }}>
            <div style={{ fontFamily: MONO, fontSize: 28, fontWeight: 700, letterSpacing: 3, color: C.accentLight }}>NEXT UP</div>
            <div style={{ fontSize: title.length > 24 ? 46 : 56, fontWeight: 800, letterSpacing: -0.8, lineHeight: 1.1, marginTop: 8 }}>{emphasis(title)}</div>
            {note ? <div style={{ fontSize: 32, fontWeight: 600, color: C.muted, marginTop: 12 }}>{note}</div> : null}
            {total > 0 ? (
              <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                {Array.from({ length: total }, (_, i) => {
                  const n = i + 1;
                  const lit = ramp(frame, 12 + i * 2, 6, EASE_OUT);
                  return (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        maxWidth: 70,
                        height: 12,
                        borderRadius: 6,
                        boxSizing: "border-box",
                        background: n < part ? `color-mix(in srgb, ${C.text} ${Math.round(lit * 100)}%, ${C.line})` : C.line,
                        border: n === part ? `3px solid ${C.accent}` : "none",
                      }}
                    />
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
