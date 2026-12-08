import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, OVERSHOOT, clamp, ramp, shake } from "../../shared/anim";
import { Kinetic } from "../../shared/Kinetic";
import { C, MONO, fontFamily } from "../../shared/theme";
import { Scene, ZONE, useExit } from "../kit";

export const listicleNumberSchema = z.object({
  // Which one this is, and how many there are ("#3", "of 5").
  number: z.number(),
  total: z.number().optional(),
  // Kinetic markup works: *accent*.
  title: z.string(),
  sub: z.string().optional(),
});

const BLOCK = 430;

// A countdown card for "top 5" videos: the number slams onto an accent block, then the title.
export const ListicleNumber: React.FC<z.infer<typeof listicleNumberSchema>> = ({ number, total, title, sub }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const block = ramp(frame, 0, 9, OVERSHOOT);
  const fall = interpolate(frame, [4, 8], [1.8, 1], { ...clamp, easing: EASE_IN });
  const squash = frame >= 8 ? 1 - 0.06 * Math.sin(interpolate(frame, [8, 13], [0, 1], clamp) * Math.PI) : 1;
  const totalIn = ramp(frame, 12, 7, EASE_OUT);
  const subIn = ramp(frame, 26, 8, EASE_OUT);
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - exit, transform: `scale(${1 - 0.04 * exit})` }}>
        <div
          style={{
            position: "absolute",
            left: 540 - BLOCK / 2,
            top: ZONE.top + 20,
            width: BLOCK,
            height: BLOCK,
            borderRadius: 44,
            background: C.accent,
            transform: `rotate(${interpolate(block, [0, 1], [-16, -4])}deg) scale(${block})`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 540 - BLOCK / 2,
            top: ZONE.top + 20,
            width: BLOCK,
            height: BLOCK,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily,
            fontSize: 300,
            fontWeight: 900,
            letterSpacing: -12,
            color: C.text,
            opacity: ramp(frame, 4, 2),
            transform: `translateX(${shake(frame, 8, 10, 8)}px) scale(${fall * squash})`,
          }}
        >
          #{number}
        </div>
        {total ? (
          <div
            style={{
              position: "absolute",
              left: 540 + BLOCK / 2 - 90,
              top: ZONE.top + 20 + BLOCK - 50,
              padding: "10px 24px",
              borderRadius: 12,
              background: C.bg,
              border: `3px solid ${C.text}`,
              fontFamily: MONO,
              fontSize: 38,
              fontWeight: 700,
              color: C.text,
              whiteSpace: "nowrap",
              opacity: totalIn,
              transform: `translateY(${(1 - totalIn) * 12}px)`,
            }}
          >
            of {total}
          </div>
        ) : null}
        <div style={{ position: "absolute", left: ZONE.left, width: ZONE.width, top: ZONE.top + BLOCK + 90, height: 300, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Kinetic text={title} fontSize={96} delay={12} />
        </div>
        {sub ? (
          <div
            style={{
              position: "absolute",
              left: ZONE.left,
              width: ZONE.width,
              top: ZONE.top + BLOCK + 400,
              textAlign: "center",
              fontFamily: MONO,
              fontSize: 36,
              fontWeight: 600,
              color: C.accentLight,
              opacity: subIn,
            }}
          >
            {sub}
          </div>
        ) : null}
      </div>
    </Scene>
  );
};
