import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, clamp, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO } from "../../shared/theme";
import { useExit } from "../kit";

export const terminalSchema = z.object({
  bg: bgSchema,
  // The window's title. Empty = none.
  title: z.string(),
  // Each line from its time in seconds. command: typed after a prompt. output: appears at once.
  // success: appears with a tick. Real commands only: never show a key, a token or a private path.
  lines: z.array(z.object({ at: z.number().min(0), text: z.string(), kind: z.enum(["command", "output", "success"]) })),
  top: z.number().optional(),
});

const SIZE = 34;
const PER_CHAR = 0.035;

// A terminal window where commands type themselves out and their output appears under them.
export const Terminal: React.FC<z.infer<typeof terminalSchema>> = ({ bg, title, lines, top = SPLIT.top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const t = frame / fps;
  const cardIn = ramp(frame, 0, 9, EASE_OUT);
  const shown = lines.filter((l) => t >= l.at);
  const last = shown[shown.length - 1];
  const typing = last?.kind === "command" && t < last.at + Math.min(1.4, last.text.length * PER_CHAR);
  const blink = Math.floor(frame / 15) % 2 === 0 || typing;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: cardIn * (1 - exit), transform: `translateY(${(1 - cardIn) * 30 - exit * 20}px)` }}>
        <div
          style={{
            position: "absolute",
            left: 70,
            width: 940,
            top,
            minHeight: 420,
            borderRadius: 26,
            overflow: "hidden",
            background: `color-mix(in srgb, #000 55%, ${C.bg})`,
            border: `2px solid ${C.line}`,
            boxShadow: soft(`0 24px 60px color-mix(in srgb, #000 45%, transparent)`),
            fontFamily: MONO,
            fontSize: SIZE,
            color: C.text,
          }}
        >
          <div style={{ height: 58, background: C.cardRaised, display: "flex", alignItems: "center", gap: 12, padding: "0 22px" }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ width: 16, height: 16, borderRadius: 8, background: C.line }} />
            ))}
            {title ? <div style={{ flex: 1, textAlign: "center", paddingRight: 80, fontSize: 24, color: C.muted }}>{title}</div> : null}
          </div>
          <div style={{ padding: "26px 32px 34px", lineHeight: 1.45 }}>
            {shown.map((l, i) => {
              const isLast = i === shown.length - 1;
              if (l.kind === "command") {
                const n = Math.floor(interpolate(t, [l.at, l.at + Math.min(1.4, l.text.length * PER_CHAR)], [0, l.text.length], clamp));
                return (
                  <div key={i} style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
                    <span style={{ color: C.accentLight }}>$ </span>
                    {l.text.slice(0, n)}
                    {isLast ? <span style={{ display: "inline-block", width: SIZE * 0.6, height: SIZE * 1.05, marginLeft: 2, verticalAlign: "text-bottom", background: C.text, opacity: blink ? 1 : 0 }} /> : null}
                  </div>
                );
              }
              return (
                <div key={i} style={{ whiteSpace: "pre-wrap", color: l.kind === "success" ? C.green : `color-mix(in srgb, ${C.text} 72%, ${C.bg})`, opacity: ramp(frame, l.at * fps, 3) }}>
                  {l.kind === "success" ? "✓ " : ""}
                  {l.text}
                </div>
              );
            })}
            {last && last.kind !== "command" ? (
              <div>
                <span style={{ color: C.accentLight }}>$ </span>
                <span style={{ display: "inline-block", width: SIZE * 0.6, height: SIZE * 1.05, verticalAlign: "text-bottom", background: C.text, opacity: blink ? 1 : 0 }} />
              </div>
            ) : null}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
