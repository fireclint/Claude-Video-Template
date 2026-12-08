import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO } from "../../shared/theme";
import { Button, pressAmount, useExit } from "../kit";

export const ctaButtonSchema = z.object({
  bg: bgSchema,
  // The button: match the offer and the button the platform shows ("Shop now", "Learn more").
  label: z.string(),
  // A small line above it, such as "Tap the button below".
  sub: z.string().optional(),
  // Centre of the button, in frame pixels. The default sits on the chest, inside the safe area.
  y: z.number().optional(),
  // When it gets tapped, in seconds into the clip.
  pressAt: z.number().optional(),
});

// A call-to-action button that rises in, gets tapped once (press and a ring), then holds.
export const CtaButton: React.FC<z.infer<typeof ctaButtonSchema>> = ({ bg, label, sub, y = 1110, pressAt = 1.1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const rise = ramp(frame, 0, 10, OVERSHOOT);
  const at = Math.round(pressAt * fps);
  const press = pressAmount(frame, at);
  const ripple = frame >= at + 2 ? ramp(frame, at + 2, 14, EASE_OUT) : 0;
  const subIn = ramp(frame, 6, 8, EASE_OUT);
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: y - 81,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            opacity: ramp(frame, 0, 3) * (1 - exit),
            transform: `translateY(${(1 - rise) * 70 + exit * 30}px)`,
          }}
        >
          {sub ? (
            <div
              style={{
                position: "absolute",
                bottom: "100%",
                marginBottom: 22,
                fontFamily: MONO,
                fontSize: 34,
                fontWeight: 600,
                color: C.text,
                background: C.bg,
                padding: "10px 24px",
                borderRadius: 12,
                whiteSpace: "nowrap",
                opacity: subIn,
                transform: `translateY(${(1 - subIn) * 12}px)`,
              }}
            >
              {sub}
            </div>
          ) : null}
          <Button label={label} press={press} ripple={ripple} />
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
