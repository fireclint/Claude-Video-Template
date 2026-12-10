import React, { createContext, useContext } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE_IN, EXIT, ramp } from "../shared/anim";
import { C, SAFE_BOTTOM, SAFE_TOP, fontFamily } from "../shared/theme";

// Shared bits for the templates in src/templates. Every template reads its colors and fonts from
// src/shared/theme.ts, so changing the theme restyles all of them.

// Where a full-screen scene keeps anything people must read: inside the platforms' safe area
// (below their top bar, above their captions and buttons).
export const ZONE = { top: SAFE_TOP + 40, bottom: SAFE_BOTTOM - 10, left: 70, width: 940 };

const ExitContext = createContext(true);

// Inside this, templates skip their own exit: for when whatever holds them moves them off screen
// itself, as the 15-second ad's swipe does.
export const NoExit: React.FC<{ children: React.ReactNode }> = ({ children }) => <ExitContext.Provider value={false}>{children}</ExitContext.Provider>;

// 0 while the clip is on screen, rising to 1 over its last EXIT frames.
export const useExit = () => {
  const on = useContext(ExitContext);
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return on ? ramp(frame, durationInFrames - EXIT, EXIT, EASE_IN) : 0;
};

// Seconds into the clip → frames.
export const useFrames = () => {
  const { fps } = useVideoConfig();
  return (seconds: number) => Math.round(seconds * fps);
};

// *word* inside plain text is set in the light accent.
export const emphasis = (text: string, color: string = C.accentLight) =>
  text.split(/(\*[^*]+\*)/g).map((part, i) =>
    part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
      <span key={i} style={{ color }}>
        {part.slice(1, -1)}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );

// A full-screen scene's flat background.
export const Scene: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>{children}</AbsoluteFill>
);

// A dark card, the same as TextCard's, for lists that sit over footage or on the SPLIT panel.
export const cardStyle: React.CSSProperties = {
  background: C.bg,
  border: `2px solid ${C.line}`,
  borderRadius: 26,
  boxSizing: "border-box",
};

export const Arrow: React.FC<{ size: number; color?: string; nudge?: number }> = ({ size, color = C.text, nudge = 0 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ transform: `translateX(${nudge * size * 0.3}px)` }}>
    <path d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// A pill button with a little depth. `press` (0..1) pushes it down; `ripple` (0..1) sends a ring out
// from its edge, as a tap would.
export const Button: React.FC<{ label: string; width?: number; height?: number; fontSize?: number; press?: number; ripple?: number }> = ({
  label,
  width = 780,
  height = 150,
  fontSize = 62,
  press = 0,
  ripple = 0,
}) => {
  const depth = 12;
  const spread = ripple * 56;
  return (
    <div style={{ position: "relative", width, height: height + depth }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: depth, height, borderRadius: height / 2, background: `color-mix(in srgb, ${C.accent} 55%, #000)` }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: press * depth,
          height,
          borderRadius: height / 2,
          background: C.accent,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: fontSize * 0.32,
          fontFamily,
          fontSize,
          fontWeight: 800,
          letterSpacing: -fontSize * 0.01,
          color: C.text,
          whiteSpace: "nowrap",
        }}
      >
        {label}
        <Arrow size={fontSize * 0.85} nudge={press} />
      </div>
      {ripple > 0 && ripple < 1 ? (
        <div
          style={{
            position: "absolute",
            left: -spread,
            right: -spread,
            top: press * depth - spread,
            height: height + spread * 2,
            borderRadius: height / 2 + spread,
            border: `6px solid ${C.text}`,
            boxSizing: "border-box",
            opacity: (1 - ripple) * 0.9,
          }}
        />
      ) : null}
    </div>
  );
};

// How far into a press (0..1..0) the button is, `at` frames into the clip, over 8 frames.
export const pressAmount = (frame: number, at: number) => {
  const p = frame - at;
  return p >= 0 && p <= 8 ? Math.sin((p / 8) * Math.PI) : 0;
};

let measureCtx: CanvasRenderingContext2D | null = null;
// The lines `text` wraps into at a font (weight, size, family) within maxWidth, measured the way the
// browser draws it, so a card can be sized to its words before they're shown. *Markup* is ignored.
export const wrapText = (text: string, weight: number, size: number, family: string, maxWidth: number): string[] => {
  const words = text.replace(/[*!+]/g, "").split(/\s+/).filter(Boolean);
  if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
  const ctx = measureCtx;
  const width = (s: string) => (ctx ? ctx.measureText(s).width : s.length * size * 0.56);
  if (ctx) ctx.font = `${weight} ${size}px "${family}"`;
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && width(next) > maxWidth) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
};
