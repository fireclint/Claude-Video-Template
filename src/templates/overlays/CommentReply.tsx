import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const commentReplySchema = z.object({
  bg: bgSchema,
  // The line above the comment: "Replying to", "Reply to".
  label: z.string(),
  // Who left it, as it shows on the platform.
  username: z.string(),
  // The comment, word for word. Only a real one: never write one.
  text: z.string(),
  // Where its top sits, and its tilt in degrees.
  top: z.number().optional(),
  rotate: z.number().optional(),
});

// The comment you're answering, as a speech bubble that pops in under your chin, as reply videos open with.
export const CommentReply: React.FC<z.infer<typeof commentReplySchema>> = ({ bg, label, username, text, top = 880, rotate = -2 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const pop = ramp(frame, 0, 10, OVERSHOOT);
  const words = ramp(frame, 5, 8, EASE_OUT);
  const size = text.length > 70 ? 46 : text.length > 40 ? 52 : 58;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ alignItems: "center" }}>
        <div
          style={{
            position: "absolute",
            top,
            maxWidth: 860,
            opacity: ramp(frame, 0, 3) * (1 - exit),
            transform: `rotate(${rotate}deg) scale(${(0.6 + 0.4 * pop) * (1 - 0.15 * exit)})`,
            transformOrigin: "12% 100%",
            filter: soft(`drop-shadow(0 18px 30px color-mix(in srgb, #000 40%, transparent))`),
          }}
        >
          <div style={{ background: C.text, color: C.bg, borderRadius: 34, padding: "26px 36px 32px", fontFamily }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 32, fontWeight: 600, color: `color-mix(in srgb, ${C.bg} 60%, ${C.text})` }}>
              <div
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 27,
                  background: C.accent,
                  color: C.text,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 28,
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {username.replace(/^@/, "").charAt(0).toUpperCase()}
              </div>
              <span>
                {label} <span style={{ fontWeight: 800, color: C.bg }}>{username}</span>
              </span>
            </div>
            <div style={{ fontSize: size, fontWeight: 800, lineHeight: 1.15, letterSpacing: -0.6, marginTop: 16, opacity: words, transform: `translateY(${(1 - words) * 10}px)` }}>{text}</div>
          </div>
          {/* The tail */}
          <svg width={70} height={46} viewBox="0 0 70 46" style={{ display: "block", marginLeft: 70, marginTop: -2 }}>
            <path d="M0 0 H70 L14 46 Z" fill={C.text} />
          </svg>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
