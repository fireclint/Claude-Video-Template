import React, { useId } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

const place = z.object({ name: z.string(), detail: z.string() });

export const routeLineSchema = z.object({
  bg: bgSchema,
  from: place,
  to: place,
  mode: z.enum(["plane", "car", "train"]),
  // How long it took or how far: "3h 10m by train". Empty = none.
  detail: z.string(),
  // Seconds the trip takes on screen.
  travel: z.number().min(0.4).max(6),
  top: z.number().optional(),
});

// Drawn facing right, 24 units wide.
const ICONS = {
  plane: "M2 11.2h18.5a1.6 0.8 0 0 1 0 1.6H2z M8 11.2L6 3.5h2.2l5 7.7z M8 12.8L6 20.5h2.2l5-7.7z M2.5 11.2L1.5 7.5h1.6l2.4 3.7z M2.5 12.8L1.5 16.5h1.6l2.4-3.7z",
  car: "M3 14.5v-3l2.2-4.2h9.3l3.8 4.2h2.2a1.5 1.5 0 0 1 1.5 1.5v1.5z M5 16a2 2 0 1 0 4 0a2 2 0 1 0-4 0z M15 16a2 2 0 1 0 4 0a2 2 0 1 0-4 0z",
  train: "M3 6h13l4 4v7H3z M5 8h3v3H5z M10 8h3v3h-3z M4.5 18.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0z M14.5 18.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0z",
};
const PIN = "M12 1.5C7.6 1.5 4 5 4 9.4c0 5.9 8 13.1 8 13.1s8-7.2 8-13.1C20 5 16.4 1.5 12 1.5zm0 11a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4z";

const W = 940;
const H = 520;

// A trip from one place to another on a card: two pins, a dotted route drawing between them with a
// plane, car or train riding along it, and how long it took.
export const RouteLine: React.FC<z.infer<typeof routeLineSchema>> = ({ bg, from, to, mode, detail, travel, top = SPLIT.top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const id = `route${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const cardIn = ramp(frame, 0, 9, EASE_OUT);
  // In card coordinates: from the lower left to the upper right, bowing up.
  const a = { x: 170, y: 360 };
  const b = { x: 770, y: 170 };
  const c = { x: 420, y: 60 };
  const start = 10;
  const run = Math.round(travel * fps);
  const p = ramp(frame, start, run, (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2));
  const at = (t: number) => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y });
  const pos = at(p);
  const tan = { x: 2 * (1 - p) * (c.x - a.x) + 2 * p * (b.x - c.x), y: 2 * (1 - p) * (c.y - a.y) + 2 * p * (b.y - c.y) };
  const angle = (Math.atan2(tan.y, tan.x) * 180) / Math.PI;
  const d = `M ${a.x} ${a.y} Q ${c.x} ${c.y} ${b.x} ${b.y}`;
  const pinA = ramp(frame, 2, 9, OVERSHOOT);
  const pinB = ramp(frame, start + run, 9, OVERSHOOT);
  const end = ramp(frame, start + run + 4, 8, EASE_OUT);
  const ICON = 76;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ fontFamily, color: C.text, opacity: cardIn * (1 - exit), transform: `translateY(${(1 - cardIn) * 30 + exit * 20}px)` }}>
        <div style={{ position: "absolute", left: 70, top, width: W, height: H, borderRadius: 28, overflow: "hidden", background: C.bg, border: `2px solid ${C.line}`, boxSizing: "border-box", boxShadow: soft(`0 20px 50px color-mix(in srgb, #000 40%, transparent)`) }}>
          <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
            <defs>
              <pattern id={`${id}dots`} width={34} height={34} patternUnits="userSpaceOnUse">
                <circle cx={17} cy={17} r={2.4} fill={C.line} />
              </pattern>
              <mask id={`${id}reveal`}>
                <path d={d} pathLength={1} fill="none" stroke="#fff" strokeWidth={20} strokeDasharray="1 1" strokeDashoffset={1 - p} />
              </mask>
            </defs>
            <rect width={W} height={H} fill={`url(#${id}dots)`} />
            <path d={d} fill="none" stroke={C.accentLight} strokeWidth={8} strokeLinecap="round" strokeDasharray="2 22" mask={`url(#${id}reveal)`} />
          </svg>
          {/* The pins */}
          {[
            { pt: a, s: pinA, color: C.accentLight },
            { pt: b, s: pinB, color: C.highlight },
          ].map((pin, i) => (
            <svg key={i} width={70} height={70} viewBox="0 0 24 24" style={{ position: "absolute", left: pin.pt.x - 35, top: pin.pt.y - 66, transform: `scale(${pin.s})`, transformOrigin: "50% 100%", overflow: "visible" }}>
              <path d={PIN} fill={pin.color} stroke={C.bg} strokeWidth={1.2} />
            </svg>
          ))}
          {/* The ride */}
          {frame >= start ? (
            <div style={{ position: "absolute", left: pos.x - ICON / 2, top: pos.y - ICON / 2, width: ICON, height: ICON, borderRadius: ICON / 2, background: C.accent, display: "flex", alignItems: "center", justifyContent: "center", opacity: 1 - end, transform: `scale(${1 - 0.4 * end})` }}>
              <svg width={48} height={48} viewBox="0 0 24 24" style={{ transform: mode === "plane" ? `rotate(${angle}deg)` : undefined }}>
                <path d={ICONS[mode]} fill={C.text} fillRule="evenodd" />
              </svg>
            </div>
          ) : null}
          {/* The places */}
          <div style={{ position: "absolute", left: a.x - 140, width: 280, top: a.y + 14, textAlign: "center", opacity: pinA }}>
            <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: -0.5 }}>{from.name}</div>
            {from.detail ? <div style={{ fontFamily: MONO, fontSize: 24, color: C.muted, marginTop: 4 }}>{from.detail}</div> : null}
          </div>
          <div style={{ position: "absolute", left: b.x - 150, width: 300, top: b.y + 14, textAlign: "center", opacity: pinB }}>
            <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: -0.5 }}>{to.name}</div>
            {to.detail ? <div style={{ fontFamily: MONO, fontSize: 24, color: C.muted, marginTop: 4 }}>{to.detail}</div> : null}
          </div>
          {detail ? (
            <div style={{ position: "absolute", right: 30, bottom: 28, padding: "10px 22px", borderRadius: 16, background: C.accent, fontFamily: MONO, fontSize: 30, fontWeight: 700, opacity: end, transform: `translateY(${(1 - end) * 16}px)` }}>{detail}</div>
          ) : null}
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
