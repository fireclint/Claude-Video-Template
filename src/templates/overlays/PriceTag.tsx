import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, SAFE_TOP, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const priceTagSchema = z.object({
  bg: bgSchema,
  // The real price, as you'd write it: "$29", "€12/mo".
  price: z.string(),
  // The price it was, struck through. Only if it really was. Empty = none.
  was: z.string(),
  // A short line above the price: "Launch price", "Per month".
  label: z.string(),
  // highlight: the rare highlight color, for money moments. accent: your accent. light: white.
  tone: z.enum(["highlight", "accent", "light"]).optional(),
  // Where it hangs from, in frame pixels.
  x: z.number().optional(),
  y: z.number().optional(),
});

const TONES = {
  highlight: { bg: C.highlight, fg: C.bg },
  accent: { bg: C.accent, fg: C.text },
  light: { bg: C.text, fg: C.bg },
};

const W = 300;
const H = 360;
const STRING = 70;

// A price tag that drops in on its string and swings to a stop.
export const PriceTag: React.FC<z.infer<typeof priceTagSchema>> = ({ bg, price, was, label, tone = "highlight", x = 880, y = SAFE_TOP + 30 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const t = TONES[tone];
  const drop = ramp(frame, 0, 10, OVERSHOOT);
  const s = Math.max(0, frame - 6) / fps;
  const swing = frame < 6 ? -16 * (1 - drop) : 16 * Math.exp(-s * 2.4) * Math.cos(s * 7.5 + Math.PI);
  const strike = ramp(frame, 14, 8, EASE_OUT);
  const size = price.length > 5 ? 84 : 112;
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <div style={{ position: "absolute", left: x - 10, top: y - 10, width: 20, height: 20, borderRadius: 10, background: C.bg, border: `4px solid ${C.text}`, boxSizing: "border-box", opacity: 1 - exit }} />
        <div
          style={{
            position: "absolute",
            left: x - W / 2,
            top: y,
            width: W,
            transformOrigin: `${W / 2}px 0px`,
            transform: `translateY(${-(1 - drop) * 260 + exit * 40}px) rotate(${swing}deg)`,
            opacity: ramp(frame, 0, 3) * (1 - exit),
          }}
        >
          <div style={{ marginLeft: W / 2 - 2, width: 4, height: STRING, background: C.text }} />
          <div style={{ filter: soft(`drop-shadow(0 16px 26px color-mix(in srgb, #000 40%, transparent))`) }}>
            <div
              style={{
                position: "relative",
                width: W,
                height: H,
                marginTop: -22,
                background: t.bg,
                color: t.fg,
                clipPath: "polygon(50% 0, 100% 20%, 100% 100%, 0 100%, 0 20%)",
                borderRadius: 18,
                fontFamily,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "flex-end",
                paddingBottom: 46,
                boxSizing: "border-box",
              }}
            >
              <div style={{ position: "absolute", left: W / 2 - 15, top: 22, width: 30, height: 30, borderRadius: 15, background: C.bg }} />
              {label ? <div style={{ fontFamily: MONO, fontSize: 28, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", opacity: 0.8 }}>{label}</div> : null}
              <div style={{ fontFamily: MONO, fontSize: size, fontWeight: 800, lineHeight: 1, letterSpacing: -4, marginTop: 8 }}>{price}</div>
              {was ? (
                <div style={{ position: "relative", fontFamily: MONO, fontSize: 44, fontWeight: 700, marginTop: 12, opacity: 0.65 }}>
                  {was}
                  <div style={{ position: "absolute", left: -6, top: "52%", height: 6, borderRadius: 3, width: `calc(${strike * 100}% + 12px)`, background: C.red }} />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
