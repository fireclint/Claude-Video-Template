import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp, shake } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { CheckIcon } from "../../shared/ui";
import { useExit } from "../kit";

const contender = z.object({ title: z.string(), detail: z.string() });

export const versusSchema = z.object({
  bg: bgSchema,
  left: contender,
  right: contender,
  // Pick one at `winnerAt` seconds: it gets the accent and a tick, the other dims. none = no winner.
  winner: z.enum(["none", "left", "right"]),
  winnerAt: z.number().min(0),
  top: z.number().optional(),
});

const W = 420;
const H = 220;
const VS = 140;

// Two names slide in from both sides and a VS badge slams between them; then, optionally, one wins.
export const Versus: React.FC<z.infer<typeof versusSchema>> = ({ bg, left, right, winner, winnerAt, top = 960 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const inL = ramp(frame, 0, 10, EASE_OUT);
  const inR = ramp(frame, 3, 10, EASE_OUT);
  const vs = ramp(frame, 10, 9, OVERSHOOT);
  const pick = winner === "none" ? 0 : ramp(frame, winnerAt * fps, 8, EASE_OUT);
  const card = (c: z.infer<typeof contender>, side: "left" | "right", inn: number) => {
    const won = winner === side;
    const lost = winner !== "none" && !won;
    return (
      <div
        style={{
          position: "absolute",
          [side]: 70,
          top,
          width: W,
          height: H,
          borderRadius: 28,
          boxSizing: "border-box",
          padding: side === "left" ? "0 58px 0 34px" : "0 34px 0 58px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: side === "left" ? "flex-start" : "flex-end",
          textAlign: side,
          background: won ? `color-mix(in srgb, ${C.accent} ${Math.round(pick * 100)}%, ${C.bg})` : C.bg,
          border: `3px solid ${won && pick > 0.5 ? C.accent : C.line}`,
          opacity: inn * (lost ? 1 - 0.45 * pick : 1),
          transform: `translateX(${(1 - inn) * (side === "left" ? -500 : 500)}px) scale(${won ? 1 + 0.04 * pick : 1 - (lost ? 0.04 * pick : 0)})`,
          boxShadow: soft(`0 18px 44px color-mix(in srgb, #000 40%, transparent)`),
        }}
      >
        {won && pick > 0 ? (
          <div
            style={{
              position: "absolute",
              top: -24,
              [side === "left" ? "left" : "right"]: -24,
              width: 68,
              height: 68,
              borderRadius: 34,
              background: C.text,
              border: `4px solid ${C.bg}`,
              boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `scale(${ramp(frame, winnerAt * fps + 3, 8, OVERSHOOT)})`,
            }}
          >
            <CheckIcon size={40} color={C.accent} stroke={4} />
          </div>
        ) : null}
        <div style={{ fontSize: c.title.length <= 9 ? 62 : c.title.length <= 13 ? 44 : 38, fontWeight: 900, letterSpacing: -1, lineHeight: 1.05 }}>{c.title}</div>
        {c.detail ? <div style={{ fontFamily: MONO, fontSize: 28, color: won && pick > 0.5 ? C.text : C.accentLight, marginTop: 10 }}>{c.detail}</div> : null}
      </div>
    );
  };
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ fontFamily, color: C.text, opacity: 1 - exit, transform: `translateX(${shake(frame, 12, 12, 10)}px)` }}>
        {card(left, "left", inL)}
        {card(right, "right", inR)}
        <div
          style={{
            position: "absolute",
            left: 540 - VS / 2,
            top: top + H / 2 - VS / 2,
            width: VS,
            height: VS,
            borderRadius: VS / 2,
            background: C.accent,
            border: `6px solid ${C.bg}`,
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: MONO,
            fontSize: 54,
            fontWeight: 800,
            fontStyle: "italic",
            transform: `scale(${vs * (1.6 - 0.6 * vs)}) rotate(${(1 - vs) * -30}deg)`,
          }}
        >
          VS
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
