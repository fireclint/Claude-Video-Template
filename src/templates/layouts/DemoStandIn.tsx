import React from "react";
import { interpolate } from "remotion";
import { EASE_OUT, OVERSHOOT, clamp } from "../../shared/anim";
import { C, MONO, fontFamily } from "../../shared/theme";

// A stand-in for a screen recording, so the demo layouts show something before a real recording is
// dropped in: a generic app where a link is pasted, a button pressed and results appear. It says it's a
// stand-in on screen. It's drawn at STAND_IN size and scaled to fit, and runs on `t`, the seconds into the
// "recording", so a layout's start and speed apply to it the same as to a real file. Everything that
// matters sits in the middle (x 380-1220), so a full-bleed crop that cuts the sides still shows it.
export const STAND_IN = { width: 1600, height: 900 };

// When things happen in the stand-in, in seconds. The sample taps and zooms in registry.ts land on these.
const CLICK_FIELD = 2.0;
const TYPE = { from: 2.2, to: 3.6 };
const CLICK_BUTTON = 4.3;
const PROGRESS = { from: 4.5, to: 6.1 };
const RESULTS = 6.2;
const TYPED = "my-first-project";

// Where the cursor is: [seconds, x, y] keyframes, eased between.
const CURSOR: [number, number, number][] = [
  [0, 1350, 760],
  [1.7, 560, 360],
  [3.7, 560, 360],
  [4.15, 1090, 360],
  [5.0, 1090, 360],
  [6.0, 1180, 860],
];

const at = (t: number, keys: [number, number, number][], i: 1 | 2) => {
  const k = keys.findIndex((p) => p[0] > t);
  if (k === -1) return keys[keys.length - 1][i];
  if (k === 0) return keys[0][i];
  const [a, b] = [keys[k - 1], keys[k]];
  return interpolate(t, [a[0], b[0]], [a[i], b[i]], { ...clamp, easing: EASE_OUT });
};

const Bar: React.FC<{ w: number; h?: number; color?: string; style?: React.CSSProperties }> = ({ w, h = 18, color = C.cardRaised, style }) => (
  <div style={{ width: w, height: h, borderRadius: h / 2, background: color, ...style }} />
);

export const DemoStandIn: React.FC<{ t: number; width: number; height: number }> = ({ t, width, height }) => {
  const k = Math.min(width / STAND_IN.width, height / STAND_IN.height);
  const typed = TYPED.slice(0, Math.floor(interpolate(t, [TYPE.from, TYPE.to], [0, TYPED.length], clamp)));
  const focused = t >= CLICK_FIELD;
  const caretOn = focused && Math.floor(t * 2.4) % 2 === 0;
  const press = Math.max(0, 1 - Math.abs(t - CLICK_BUTTON - 0.05) / 0.12);
  const progress = interpolate(t, [PROGRESS.from, PROGRESS.to], [0, 1], { ...clamp, easing: EASE_OUT });
  const x = at(t, CURSOR, 1);
  const y = at(t, CURSOR, 2);
  const tapping = [CLICK_FIELD, CLICK_BUTTON].some((c) => t >= c - 0.02 && t < c + 0.12);

  return (
    <div style={{ position: "absolute", left: 0, top: 0, width, height, overflow: "hidden", background: C.card }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: STAND_IN.width,
          height: STAND_IN.height,
          transform: `scale(${k})`,
          transformOrigin: "0 0",
          fontFamily,
          color: C.text,
        }}
      >
        {/* Sidebar */}
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 240, background: C.bg, borderRight: `2px solid ${C.line}` }}>
          <div style={{ position: "absolute", left: 40, top: 44, width: 56, height: 56, borderRadius: 16, background: C.accent }} />
          {[150, 210, 270, 330].map((top, i) => (
            <Bar key={top} w={i === 0 ? 150 : 120 - i * 10} color={i === 0 ? C.line : C.cardRaised} style={{ position: "absolute", left: 40, top }} />
          ))}
        </div>

        {/* Heading */}
        <div style={{ position: "absolute", left: 380, top: 140, fontSize: 56, fontWeight: 800, letterSpacing: -1.5 }}>Paste a link to start</div>
        <Bar w={440} color={C.cardRaised} style={{ position: "absolute", left: 380, top: 236 }} />

        {/* The field */}
        <div
          style={{
            position: "absolute",
            left: 380,
            top: 310,
            width: 560,
            height: 100,
            borderRadius: 18,
            background: C.bg,
            border: `3px solid ${focused ? C.accent : C.line}`,
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            padding: "0 30px",
            fontFamily: MONO,
            fontSize: 40,
            color: typed ? C.text : C.muted,
          }}
        >
          {typed || (focused ? "" : "Paste your link")}
          <div style={{ width: 4, height: 46, marginLeft: 4, background: C.accentLight, opacity: caretOn ? 1 : 0 }} />
        </div>

        {/* The button */}
        <div
          style={{
            position: "absolute",
            left: 960,
            top: 310,
            width: 260,
            height: 100,
            borderRadius: 18,
            background: C.accent,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 38,
            fontWeight: 800,
            transform: `scale(${1 - 0.06 * press})`,
          }}
        >
          Generate
        </div>

        {/* Progress */}
        {t >= PROGRESS.from ? (
          <div style={{ position: "absolute", left: 380, top: 456, width: 840, height: 16, borderRadius: 8, background: C.line, overflow: "hidden" }}>
            <div style={{ width: `${progress * 100}%`, height: "100%", background: C.accent }} />
          </div>
        ) : null}

        {/* Results */}
        {[380, 670, 960].map((left, i) => {
          const pop = interpolate(t, [RESULTS + i * 0.15, RESULTS + i * 0.15 + 0.3], [0, 1], { ...clamp, easing: OVERSHOOT });
          if (pop <= 0) return null;
          return (
            <div
              key={left}
              style={{
                position: "absolute",
                left,
                top: 510,
                width: 260,
                height: 300,
                borderRadius: 22,
                background: C.bg,
                border: `2px solid ${C.line}`,
                boxSizing: "border-box",
                padding: 22,
                opacity: Math.min(1, pop * 2),
                transform: `translateY(${(1 - pop) * 30}px) scale(${0.9 + 0.1 * pop})`,
              }}
            >
              <div style={{ height: 150, borderRadius: 14, background: i === 0 ? C.accent : C.cardRaised }} />
              <Bar w={190} color={C.line} style={{ marginTop: 26 }} />
              <Bar w={130} color={C.cardRaised} style={{ marginTop: 16 }} />
            </div>
          );
        })}

        {/* Says what it is */}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 24, textAlign: "center", fontFamily: MONO, fontSize: 26, color: C.muted }}>Stand-in · your screen recording goes here</div>

        {/* Cursor */}
        <svg
          width={54}
          height={54}
          viewBox="0 0 24 24"
          style={{ position: "absolute", left: x - 8, top: y - 6, transform: `scale(${tapping ? 0.86 : 1})`, transformOrigin: "8px 6px" }}
        >
          <path d="M5 3l14 8-6.2 1.6L10 19z" fill={C.text} stroke={C.bg} strokeWidth={1.6} strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
};
