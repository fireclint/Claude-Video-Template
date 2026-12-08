import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { CheckIcon } from "../../shared/ui";
import { cardStyle, pressAmount, useExit } from "../kit";

export const followPromptSchema = z.object({
  bg: bgSchema,
  name: z.string(),
  handle: z.string(),
  // A picture in public/, e.g. "my-video/avatar.png". Empty = your initial.
  avatar: z.string(),
  // The button before and after it's pressed.
  button: z.string(),
  done: z.string(),
  // When the button is pressed, in seconds.
  pressAt: z.number().min(0),
  top: z.number().optional(),
});

// Your name and handle on a card that rises in, and a Follow button that gets pressed.
export const FollowPrompt: React.FC<z.infer<typeof followPromptSchema>> = ({ bg, name, handle, avatar, button, done, pressAt, top = 1050 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const rise = ramp(frame, 0, 10, EASE_OUT);
  const at = Math.round(pressAt * fps);
  const press = pressAmount(frame, at);
  const pressed = frame >= at + 4;
  const flip = ramp(frame, at + 4, 7, OVERSHOOT);
  const ripple = ramp(frame, at, 14, EASE_OUT);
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
            height: 170,
            display: "flex",
            alignItems: "center",
            gap: 26,
            padding: "0 28px",
            fontFamily,
            color: C.text,
            opacity: rise * (1 - exit),
            transform: `translateY(${(1 - rise) * 60 + exit * 30}px)`,
            boxShadow: soft(`0 20px 50px color-mix(in srgb, #000 40%, transparent)`),
          }}
        >
          <div
            style={{
              width: 112,
              height: 112,
              borderRadius: 56,
              flexShrink: 0,
              overflow: "hidden",
              background: C.accent,
              border: `4px solid ${C.accentLight}`,
              boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 52,
              fontWeight: 900,
            }}
          >
            {avatar ? <Img src={staticFile(avatar)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : name.charAt(0).toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 46, fontWeight: 800, letterSpacing: -0.6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</div>
            <div style={{ fontFamily: MONO, fontSize: 30, color: C.accentLight, marginTop: 4 }}>{handle}</div>
          </div>
          <div style={{ position: "relative", flexShrink: 0 }}>
            <div
              style={{
                height: 96,
                padding: "0 40px",
                borderRadius: 48,
                display: "flex",
                alignItems: "center",
                gap: 12,
                fontSize: 40,
                fontWeight: 800,
                whiteSpace: "nowrap",
                background: pressed ? "transparent" : C.accent,
                border: `4px solid ${pressed ? C.line : C.accent}`,
                boxSizing: "border-box",
                color: pressed ? C.muted : C.text,
                transform: `scale(${(1 - 0.08 * press) * (pressed ? 0.9 + 0.1 * flip : 1)})`,
              }}
            >
              {pressed ? <CheckIcon size={38} color={C.muted} /> : null}
              {pressed ? done : button}
            </div>
            {ripple > 0 && ripple < 1 ? (
              <div
                style={{
                  position: "absolute",
                  inset: -36 * ripple,
                  borderRadius: 60,
                  border: `5px solid ${C.text}`,
                  opacity: (1 - ripple) * 0.9,
                }}
              />
            ) : null}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
