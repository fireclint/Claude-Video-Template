import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const linkStickerSchema = z.object({
  bg: bgSchema,
  // "Link in bio", "Link below", "Comment LINK".
  text: z.string(),
  // Its middle, in frame pixels, and its tilt.
  x: z.number().optional(),
  y: z.number().optional(),
  rotate: z.number().optional(),
  // An arrow under it, pointing down to where the link is.
  arrow: z.boolean().optional(),
});

// A white sticker with a link icon that slaps on, and an arrow under it that nudges twice toward the link.
export const LinkSticker: React.FC<z.infer<typeof linkStickerSchema>> = ({ bg, text, x = 540, y = 1100, rotate = -4, arrow = true }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const pop = ramp(frame, 0, 9, OVERSHOOT);
  const spin = interpolate(pop, [0, 1], [rotate + 14, rotate]);
  // Two nudges, then it rests.
  const nudge = frame > 10 && frame < 40 ? Math.abs(Math.sin(((frame - 10) / 15) * Math.PI)) * 22 : 0;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: ramp(frame, 0, 2) * (1 - exit) }}>
        <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${spin}deg) scale(${pop * (1 - 0.2 * exit)})` }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "24px 40px 24px 30px",
              borderRadius: 26,
              background: C.text,
              color: C.bg,
              fontFamily,
              fontSize: 60,
              fontWeight: 900,
              letterSpacing: -1,
              whiteSpace: "nowrap",
              boxShadow: soft(`0 18px 40px color-mix(in srgb, #000 40%, transparent)`) ?? `8px 8px 0 ${C.bg}`,
            }}
          >
            <svg width={62} height={62} viewBox="0 0 24 24" fill="none" stroke={C.accent} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
              <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
            </svg>
            {text}
          </div>
        </div>
        {arrow ? (
          <svg
            width={90}
            height={110}
            viewBox="0 0 24 30"
            style={{ position: "absolute", left: x - 45, top: y + 90 + nudge, opacity: ramp(frame, 8, 5) }}
          >
            <path d="M12 2v24M4 18l8 8 8-8" fill="none" stroke={C.bg} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 2v24M4 18l8 8 8-8" fill="none" stroke={C.text} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : null}
      </AbsoluteFill>
    </Stage>
  );
};
