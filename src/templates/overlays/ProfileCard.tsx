import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, HEIGHT, MONO, WIDTH, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const profileCardSchema = z.object({
  bg: bgSchema,
  name: z.string(),
  // A line under the name: what you do. "Editor · Coffee first".
  title: z.string(),
  // Small labels in the card's corners: a number and a type. Empty = none.
  number: z.string(),
  type: z.string(),
  // Up to four bars, 0-100, filling one after another from `statsAt` seconds. Your own, for fun: never
  // present them as measured.
  stats: z.array(z.object({ label: z.string(), value: z.number().min(0).max(100) })).max(4),
  statsAt: z.number().min(0),
  // The window your footage shows through, in frame pixels: put your face in it. `node scripts/track-face.mjs` helps.
  window: z.object({ top: z.number().min(0).max(1400), height: z.number().min(200).max(900) }),
});

const CARD = { left: 100, width: 880, pad: 30, border: 8, radius: 34 };
const BELOW = { name: 84, title: 46, stat: 56 };

const roundRect = (x: number, y: number, w: number, h: number, r: number) =>
  `M ${x + r} ${y} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} V ${y + h - r} A ${r} ${r} 0 0 1 ${x + w - r} ${y + h} H ${x + r} A ${r} ${r} 0 0 1 ${x} ${y + h - r} V ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} Z`;

// You, framed as a collectible card: your footage shows through the card's window, with your name, a
// title and a few stat bars below. The card flips in, the bars fill one by one, and the frame around it dims.
export const ProfileCard: React.FC<z.infer<typeof profileCardSchema>> = ({ bg, name, title, number, type, stats, statsAt, window: win }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const flip = ramp(frame, 0, 13, OVERSHOOT);
  const top = win.top - CARD.pad;
  const winBox = { x: CARD.left + CARD.pad, y: win.top, w: CARD.width - CARD.pad * 2, h: win.height };
  const height = CARD.pad + win.height + 26 + BELOW.name + BELOW.title + 18 + stats.length * BELOW.stat + CARD.pad;
  const card = roundRect(CARD.left, top, CARD.width, height, CARD.radius);
  const hole = roundRect(winBox.x, winBox.y, winBox.w, winBox.h, 20);
  const dim = bg === "green" ? 0 : 0.6 * ramp(frame, 0, 10, EASE_OUT) * (1 - exit);
  const textIn = ramp(frame, 7, 9, EASE_OUT);
  const start = Math.round(statsAt * fps);
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        {/* The frame around the card, dimmed (not on green, where a see-through layer smears the key) */}
        {dim > 0 ? (
          <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
            <path d={`M0 0 H${WIDTH} V${HEIGHT} H0 Z ${card}`} fill={C.bg} fillRule="evenodd" opacity={dim} />
          </svg>
        ) : null}
        <AbsoluteFill
          style={{
            opacity: Math.min(1, flip * 3) * (1 - exit),
            transform: `perspective(2400px) rotateY(${(1 - flip) * -70}deg) scale(${(0.9 + 0.1 * flip) * (1 - 0.08 * exit)})`,
            transformOrigin: `540px ${top + height / 2}px`,
          }}
        >
          <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
            <path d={`${card} ${hole}`} fill={C.bg} fillRule="evenodd" />
            <path d={card} fill="none" stroke={C.accent} strokeWidth={CARD.border} />
            <path d={hole} fill="none" stroke={C.line} strokeWidth={4} />
          </svg>
          {number ? (
            <div style={{ position: "absolute", left: winBox.x + 18, top: winBox.y + 18, padding: "8px 18px", borderRadius: 12, background: C.accent, fontFamily: MONO, fontSize: 30, fontWeight: 700 }}>
              {number}
            </div>
          ) : null}
          {type ? (
            <div
              style={{
                position: "absolute",
                right: WIDTH - (winBox.x + winBox.w) + 18,
                top: winBox.y + 18,
                padding: "8px 18px",
                borderRadius: 12,
                background: C.bg,
                border: `2px solid ${C.line}`,
                fontFamily: MONO,
                fontSize: 28,
                fontWeight: 700,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: C.accentLight,
              }}
            >
              {type}
            </div>
          ) : null}
          <div style={{ position: "absolute", left: winBox.x, width: winBox.w, top: winBox.y + winBox.h + 26, opacity: textIn, transform: `translateY(${(1 - textIn) * 14}px)` }}>
            <div style={{ height: BELOW.name, display: "flex", alignItems: "center", fontFamily, fontSize: name.length > 16 ? 62 : 76, fontWeight: 900, letterSpacing: -1.6, lineHeight: 1, whiteSpace: "nowrap" }}>
              {name}
            </div>
            <div style={{ height: BELOW.title, fontFamily: MONO, fontSize: 30, fontWeight: 600, color: C.accentLight, whiteSpace: "nowrap" }}>{title}</div>
            <div style={{ height: 18 }} />
            {stats.map((s, i) => {
              const f = start + i * 7;
              const fill = ramp(frame, f, 14, EASE_OUT);
              const value = Math.round(interpolate(fill, [0, 1], [0, s.value], clamp));
              return (
                <div key={i} style={{ height: BELOW.stat, display: "flex", alignItems: "center", gap: 22 }}>
                  <div style={{ width: 230, fontFamily: MONO, fontSize: 28, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, whiteSpace: "nowrap" }}>{s.label}</div>
                  <div style={{ flex: 1, height: 22, borderRadius: 11, background: C.card, overflow: "hidden" }}>
                    <div style={{ width: `${s.value * fill}%`, height: "100%", borderRadius: 11, background: i === 0 ? C.accent : C.accentLight }} />
                  </div>
                  <div style={{ width: 70, textAlign: "right", fontFamily: MONO, fontSize: 30, fontWeight: 700, opacity: frame >= f ? 1 : 0.3 }}>{value}</div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    </Stage>
  );
};
