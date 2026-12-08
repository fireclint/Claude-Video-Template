import React from "react";
import { C, MONO } from "../../shared/theme";

// A stand-in for a photo or a B-roll clip, so the layouts show something before real files are dropped
// in: a flat landscape in the theme's colors that covers any box. `variant` changes the scene, so
// several stand-ins in a row look different. It says it's a stand-in.
const SCENES = [
  { sky: C.card, sun: C.accent, sunAt: [760, 640], near: C.line, far: C.cardRaised },
  { sky: C.cardRaised, sun: C.highlight, sunAt: [300, 560], near: C.bg, far: C.line },
  { sky: C.bg, sun: C.accentLight, sunAt: [620, 760], near: C.cardRaised, far: C.card },
  { sky: C.card, sun: C.highlight, sunAt: [820, 480], near: C.cardRaised, far: C.line },
];

export const PhotoStandIn: React.FC<{ width: number; height: number; variant?: number; label?: string; style?: React.CSSProperties }> = ({
  width,
  height,
  variant = 0,
  label = "Stand-in · your picture goes here",
  style,
}) => {
  const s = SCENES[((variant % SCENES.length) + SCENES.length) % SCENES.length];
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width, height, overflow: "hidden", ...style }}>
      <svg width={width} height={height} viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={{ display: "block" }}>
        <rect width={1080} height={1920} fill={s.sky} />
        <circle cx={s.sunAt[0]} cy={s.sunAt[1]} r={180} fill={s.sun} />
        <path d="M0 1180 Q 280 980 600 1160 T 1080 1100 V1920 H0Z" fill={s.far} />
        <path d="M0 1420 Q 420 1240 780 1400 T 1080 1360 V1920 H0Z" fill={s.near} />
        <rect x={130} y={1250} width={150} height={260} rx={12} fill={s.far} />
        <rect x={170} y={1300} width={70} height={70} rx={8} fill={s.sun} opacity={0.5} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: Math.max(16, height * 0.03), textAlign: "center", fontFamily: MONO, fontSize: Math.max(18, Math.min(28, width / 30)), color: C.muted }}>
        {label}
      </div>
    </div>
  );
};
