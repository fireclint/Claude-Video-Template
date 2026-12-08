import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, SAFE_TOP, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const locationPinSchema = z.object({
  bg: bgSchema,
  // The place: "Lisbon, Portugal".
  place: z.string(),
  // A small line under it: "Day 3", "Our new studio". Empty = none.
  detail: z.string(),
  top: z.number().optional(),
  left: z.number().optional(),
});

const PIN = "M12 1.5C7.6 1.5 4 5 4 9.4c0 5.9 8 13.1 8 13.1s8-7.2 8-13.1C20 5 16.4 1.5 12 1.5zm0 11a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4z";

// A map pin drops onto a tag with the place's name, which slides out beside it.
export const LocationPin: React.FC<z.infer<typeof locationPinSchema>> = ({ bg, place, detail, top = SAFE_TOP, left = 50 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  // Falls, lands at frame 8, bounces once.
  const fall = interpolate(frame, [0, 8], [-260, 0], { ...clamp, easing: EASE_IN });
  const bounce = frame > 8 ? -Math.abs(Math.sin(((frame - 8) / 10) * Math.PI)) * 26 * Math.max(0, 1 - (frame - 8) / 14) : 0;
  const squash = frame >= 8 && frame < 12 ? 1 - 0.12 * Math.sin(((frame - 8) / 4) * Math.PI) : 1;
  const open = ramp(frame, 9, 10, EASE_OUT);
  const H = detail ? 132 : 104;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit, transform: `translateY(${-exit * 16}px)` }}>
        <div
          style={{
            position: "absolute",
            left,
            top,
            height: H,
            display: "flex",
            alignItems: "center",
            gap: 18,
            paddingLeft: 20,
            paddingRight: 34 * open,
            borderRadius: H / 2,
            background: C.bg,
            border: `2px solid ${C.line}`,
            boxShadow: soft(`0 16px 40px color-mix(in srgb, #000 40%, transparent)`),
            fontFamily,
            color: C.text,
            opacity: ramp(frame, 6, 3),
          }}
        >
          <div style={{ width: 76, height: 76, flexShrink: 0 }} />
          <div style={{ maxWidth: 760 * open, overflow: "hidden", whiteSpace: "nowrap" }}>
            <div style={{ fontSize: 46, fontWeight: 800, letterSpacing: -0.6, lineHeight: 1.1 }}>{place}</div>
            {detail ? <div style={{ fontFamily: MONO, fontSize: 28, color: C.accentLight, marginTop: 4 }}>{detail}</div> : null}
          </div>
        </div>
        <svg
          width={84}
          height={84}
          viewBox="0 0 24 24"
          style={{ position: "absolute", left: left + 16, top: top + H / 2 - 50 + fall + bounce, transform: `scaleY(${squash})`, transformOrigin: "50% 100%", overflow: "visible" }}
        >
          <path d={PIN} fill={C.accent} fillRule="evenodd" stroke={C.text} strokeWidth={1.2} />
        </svg>
      </AbsoluteFill>
    </Stage>
  );
};
