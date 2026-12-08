import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const chatBubblesSchema = z.object({
  bg: bgSchema,
  // A conversation, one message at a time. "them" messages show a typing bubble first.
  // `at` is when each message lands, in seconds into the clip.
  messages: z.array(z.object({ at: z.number(), from: z.enum(["them", "me"]), text: z.string() })),
  // The box the bubbles stack in. Older messages scroll up and out of its top.
  top: z.number().optional(),
  bottom: z.number().optional(),
});

const TYPING = 0.7;

const Bubble: React.FC<{ from: "them" | "me"; children: React.ReactNode; pop: number }> = ({ from, children, pop }) => {
  const me = from === "me";
  return (
    <div
      style={{
        alignSelf: me ? "flex-end" : "flex-start",
        maxWidth: 760,
        padding: "24px 34px 26px",
        borderRadius: 42,
        borderBottomRightRadius: me ? 12 : 42,
        borderBottomLeftRadius: me ? 42 : 12,
        background: me ? C.accent : C.cardRaised,
        color: C.text,
        fontFamily,
        fontSize: 46,
        fontWeight: 600,
        lineHeight: 1.22,
        transformOrigin: me ? "100% 100%" : "0% 100%",
        transform: `scale(${interpolate(pop, [0, 1], [0.6, 1])})`,
        opacity: Math.min(1, pop * 2),
      }}
    >
      {children}
    </div>
  );
};

const Dots: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ display: "flex", gap: 12, height: 56, alignItems: "center" }}>
    {[0, 1, 2].map((k) => (
      <div key={k} style={{ width: 16, height: 16, borderRadius: 8, background: C.muted, opacity: 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(frame * 0.45 - k * 1.1)) }} />
    ))}
  </div>
);

// A text conversation: bubbles pop in from each side, newest at the bottom, pushing older ones up.
export const ChatBubbles: React.FC<z.infer<typeof chatBubblesSchema>> = ({ bg, messages, top = SPLIT.top, bottom = SPLIT.bottom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <div
          style={{
            position: "absolute",
            left: 60,
            right: 60,
            top,
            height: bottom - top,
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            gap: 20,
            overflow: "hidden",
            opacity: 1 - exit,
            transform: `translateY(${-exit * 16}px)`,
          }}
        >
          {messages.map((m, i) => {
            const land = Math.round(m.at * fps);
            const appear = m.from === "them" ? land - Math.round(TYPING * fps) : land;
            if (frame < appear) return null;
            const grow = ramp(frame, appear, 6, EASE_OUT);
            const typing = frame < land;
            const pop = typing ? ramp(frame, appear, 8, OVERSHOOT) : m.from === "them" ? 1 : ramp(frame, land, 8, OVERSHOOT);
            return (
              <div key={i} style={{ display: "flex", flexDirection: "column", flex: "none", maxHeight: grow * 520, overflow: "visible" }}>
                <Bubble from={m.from} pop={pop}>
                  {typing ? <Dots frame={frame} /> : m.text}
                </Bubble>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
