import type { Caption } from "@remotion/captions";
import React, { useMemo } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, clamp } from "./anim";
import { MarkerCaptions, Page, Window, buildPages, pageAt } from "./MarkerCaptions";
import { joinShadows } from "./Stage";
import { C, fontFamily } from "./theme";
import { outline } from "./ui";

// Caption looks, all timed to the spoken words and all in the theme's colors and headline font:
//   marker   the default: a page of words, the one being said in the accent.
//   pop      words appear one by one as they're said, each popping in.
//   box      the word being said sits on an accent box.
//   karaoke  words fill with the accent as they're said, left to right, and stay filled.
//   single   one big word at a time, punching in.
//   bold     capitals, a heavy outline, the word being said in the highlight color.
export const captionLookSchema = z.enum(["marker", "pop", "box", "karaoke", "single", "bold"]);
export type CaptionLook = z.infer<typeof captionLookSchema>;

type Props = { captions: Caption[]; off: Window[]; top: number | ((t: number) => number); look: CaptionLook; size?: number };

const shadow = (r: number) => joinShadows(outline(r), `0 ${r + 1}px 0 ${C.bg}`);

// A line of words, centred, each word placed by `word`.
const Line: React.FC<{ y: number; size: number; weight: number; scale?: number; upper?: boolean; children: React.ReactNode }> = ({ y, size, weight, scale = 1, upper, children }) => (
  <div
    style={{
      position: "absolute",
      left: 30,
      right: 30,
      top: y,
      display: "flex",
      justifyContent: "center",
      columnGap: size * 0.24,
      fontFamily,
      fontSize: size,
      fontWeight: weight,
      letterSpacing: -size * 0.01,
      lineHeight: 1.12,
      whiteSpace: "nowrap",
      textTransform: upper ? "uppercase" : "none",
      transform: `scale(${scale})`,
    }}
  >
    {children}
  </div>
);

const usePage = (captions: Caption[], off: Window[], maxWords?: number, maxChars?: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pages = useMemo(() => buildPages(captions, maxWords, maxChars), [captions, maxWords, maxChars]);
  const t = frame / fps;
  return { t, page: pageAt(pages, t, off) };
};

const isOn = (page: Page, i: number, t: number) => {
  const w = page.words[i];
  return t >= w.from && (t < w.to || (i === page.words.length - 1 && t < page.to + 0.25));
};

const Pop: React.FC<Omit<Props, "look">> = ({ captions, off, top, size = 80 }) => {
  const { t, page } = usePage(captions, off);
  if (!page) return null;
  const y = typeof top === "function" ? top(t) : top;
  return (
    <Line y={y} size={size} weight={800}>
      {page.words.map((w, i) => {
        // Every word holds its place from the start, so the line doesn't shift as it fills.
        const p = interpolate(t, [w.from - 0.03, w.from + 0.12], [0, 1], { ...clamp, easing: OVERSHOOT });
        return (
          <span key={i} style={{ display: "inline-block", opacity: t >= w.from - 0.03 ? 1 : 0, transform: `translateY(${(1 - p) * 26}px) scale(${0.55 + 0.45 * p})`, color: isOn(page, i, t) ? C.accent : C.text, textShadow: shadow(4.5) }}>
            {w.text}
          </span>
        );
      })}
    </Line>
  );
};

const Box: React.FC<Omit<Props, "look">> = ({ captions, off, top, size = 76 }) => {
  const { t, page } = usePage(captions, off);
  if (!page) return null;
  const y = typeof top === "function" ? top(t) : top;
  const pop = interpolate(t, [page.from, page.from + 0.1], [0.92, 1], clamp);
  return (
    <Line y={y} size={size} weight={800} scale={pop}>
      {page.words.map((w, i) => {
        const on = isOn(page, i, t);
        const grow = interpolate(t, [w.from, w.from + 0.08], [0.75, 1], { ...clamp, easing: EASE_OUT });
        return (
          <span key={i} style={{ position: "relative", display: "inline-block", padding: `0 ${size * 0.16}px`, margin: `0 ${-size * 0.16}px`, color: C.text, textShadow: on ? "none" : shadow(4.5) }}>
            {on ? <span style={{ position: "absolute", inset: `${size * 0.02}px 0 ${-size * 0.02}px`, borderRadius: size * 0.16, background: C.accent, transform: `scale(${grow})`, boxShadow: `0 ${size * 0.07}px 0 ${C.bg}` }} /> : null}
            <span style={{ position: "relative" }}>{w.text}</span>
          </span>
        );
      })}
    </Line>
  );
};

const Karaoke: React.FC<Omit<Props, "look">> = ({ captions, off, top, size = 76 }) => {
  const { t, page } = usePage(captions, off);
  if (!page) return null;
  const y = typeof top === "function" ? top(t) : top;
  const pop = interpolate(t, [page.from, page.from + 0.1], [0.92, 1], clamp);
  return (
    <Line y={y} size={size} weight={800} scale={pop}>
      {page.words.map((w, i) => {
        // Fills across the word over the time it takes to say it.
        const fill = interpolate(t, [w.from, Math.max(w.from + 0.05, w.to)], [0, 100], clamp);
        return (
          <span key={i} style={{ position: "relative", display: "inline-block", color: C.text, textShadow: shadow(4.5) }}>
            {w.text}
            <span style={{ position: "absolute", left: 0, top: 0, color: C.accent, clipPath: `inset(0 ${100 - fill}% 0 0)` }}>{w.text}</span>
          </span>
        );
      })}
    </Line>
  );
};

const Single: React.FC<Omit<Props, "look">> = ({ captions, off, top, size = 132 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const words = useMemo(() => captions.map((c) => ({ text: c.text.trim().replace(/[.,:;]+$/, ""), from: c.startMs / 1000, to: c.endMs / 1000 })), [captions]);
  if (off.some((w) => t >= w.from && t < w.to)) return null;
  const i = words.filter((w) => t >= w.from).length - 1;
  if (i < 0) return null;
  const w = words[i];
  const next = words[i + 1];
  // A word stays until the next one, or a moment after it's said if a pause follows.
  if (t > w.to + 0.35 && (!next || t < next.from)) return null;
  if (off.some((o) => w.from >= o.from && w.from < o.to)) return null;
  const y = typeof top === "function" ? top(t) : top;
  const fit = Math.min(size, 960 / Math.max(1, w.text.length * 0.62));
  const punch = interpolate(t, [w.from, w.from + 0.1], [1.25, 1], { ...clamp, easing: EASE_OUT });
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: y + (size - fit) / 2,
        textAlign: "center",
        fontFamily,
        fontSize: fit,
        fontWeight: 900,
        letterSpacing: -fit * 0.02,
        lineHeight: 1.1,
        whiteSpace: "nowrap",
        color: C.text,
        textShadow: joinShadows(outline(6), `0 ${fit * 0.07}px 0 ${C.accent}`),
        transform: `scale(${punch}) rotate(${i % 2 ? 2 : -2}deg)`,
      }}
    >
      {w.text}
    </div>
  );
};

const Bold: React.FC<Omit<Props, "look">> = ({ captions, off, top, size = 88 }) => {
  const { t, page } = usePage(captions, off, 3, 15);
  if (!page) return null;
  const y = typeof top === "function" ? top(t) : top;
  const pop = interpolate(t, [page.from, page.from + 0.12], [0.8, 1], { ...clamp, easing: OVERSHOOT });
  return (
    <Line y={y} size={size} weight={900} scale={pop} upper>
      {page.words.map((w, i) => (
        <span key={i} style={{ color: isOn(page, i, t) ? C.highlight : C.text, textShadow: joinShadows(outline(7), `0 9px 0 ${C.bg}`) }}>
          {w.text}
        </span>
      ))}
    </Line>
  );
};

// Captions in any of the looks above. `top` is where the line sits (or a function of the time, to follow a layout).
export const StyledCaptions: React.FC<Props> = ({ look, ...p }) => {
  switch (look) {
    case "pop":
      return <Pop {...p} />;
    case "box":
      return <Box {...p} />;
    case "karaoke":
      return <Karaoke {...p} />;
    case "single":
      return <Single {...p} />;
    case "bold":
      return <Bold {...p} />;
    default:
      return <MarkerCaptions captions={p.captions} off={p.off} top={p.top} />;
  }
};
