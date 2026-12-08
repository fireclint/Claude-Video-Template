import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const searchBarSchema = z.object({
  bg: bgSchema,
  // What gets typed.
  query: z.string(),
  // Up to four suggestions that drop in under it once it's typed.
  suggestions: z.array(z.string()),
  // How long the typing takes, in seconds.
  typeSeconds: z.number().optional(),
  top: z.number().optional(),
});

const INK = C.bg;
const FAINT = `color-mix(in srgb, ${C.bg} 50%, ${C.text})`;

const Magnifier: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <circle cx="10.5" cy="10.5" r="6.5" stroke={color} strokeWidth={2.8} />
    <path d="M15.5 15.5L20.5 20.5" stroke={color} strokeWidth={2.8} strokeLinecap="round" />
  </svg>
);

// The rest of a suggestion after what's been typed, in bold, the way search boxes do it.
const Suggestion: React.FC<{ text: string; typed: string }> = ({ text, typed }) => {
  const match = typed && text.toLowerCase().startsWith(typed.toLowerCase());
  return match ? (
    <span>
      {text.slice(0, typed.length)}
      <b style={{ fontWeight: 800 }}>{text.slice(typed.length)}</b>
    </span>
  ) : (
    <span>{text}</span>
  );
};

// A search box that types itself, then drops its suggestions. A hook for "everyone's searching for…".
export const SearchBar: React.FC<z.infer<typeof searchBarSchema>> = ({ bg, query, suggestions, typeSeconds = 1.4, top = SPLIT.top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const typeFrom = 8;
  const typeTo = typeFrom + Math.round(typeSeconds * fps);
  const shown = query.slice(0, Math.floor(interpolate(frame, [typeFrom, typeTo], [0, query.length], clamp)));
  const caret = frame < typeTo + 6 ? Math.floor(frame / 8) % 2 === 0 : false;
  const barIn = ramp(frame, 0, 9, OVERSHOOT);
  const listFrom = typeTo + 5;

  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ fontFamily, opacity: 1 - exit, transform: `translateY(${-exit * 20}px)` }}>
        <div
          style={{
            position: "absolute",
            left: 70,
            width: 940,
            top,
            height: 124,
            borderRadius: 62,
            background: C.text,
            color: INK,
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "0 40px",
            boxSizing: "border-box",
            boxShadow: soft(`0 18px 44px color-mix(in srgb, #000 35%, transparent)`),
            opacity: ramp(frame, 0, 3),
            transform: `scale(${0.9 + 0.1 * barIn})`,
          }}
        >
          <Magnifier size={50} color={C.accent} />
          <div style={{ fontSize: 48, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", display: "flex", alignItems: "center" }}>
            {shown || <span style={{ color: FAINT }}>{frame < typeFrom ? "Search" : ""}</span>}
            <span style={{ width: 4, height: 54, marginLeft: 3, background: C.accent, opacity: caret ? 1 : 0 }} />
          </div>
        </div>
        {suggestions.length && frame >= listFrom ? (
          <div
            style={{
              position: "absolute",
              left: 70,
              width: 940,
              top: top + 140,
              borderRadius: 34,
              background: C.text,
              color: INK,
              overflow: "hidden",
              padding: "10px 0",
              boxShadow: soft(`0 18px 44px color-mix(in srgb, #000 35%, transparent)`),
              opacity: ramp(frame, listFrom, 5),
              transform: `translateY(${(1 - ramp(frame, listFrom, 8, EASE_OUT)) * -16}px)`,
            }}
          >
            {suggestions.slice(0, 4).map((s, i) => {
              const row = ramp(frame, listFrom + 2 + i * 3, 6, EASE_OUT);
              return (
                <div
                  key={i}
                  style={{
                    height: 96,
                    display: "flex",
                    alignItems: "center",
                    gap: 22,
                    padding: "0 40px",
                    fontSize: 42,
                    whiteSpace: "nowrap",
                    background: i === 0 ? `color-mix(in srgb, ${C.accent} 14%, ${C.text})` : "transparent",
                    opacity: row,
                    transform: `translateX(${(1 - row) * 20}px)`,
                  }}
                >
                  <Magnifier size={36} color={FAINT} />
                  <Suggestion text={s} typed={query} />
                </div>
              );
            })}
          </div>
        ) : null}
      </AbsoluteFill>
    </Stage>
  );
};
