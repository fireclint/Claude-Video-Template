import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { outline } from "../../shared/ui";
import { useExit } from "../kit";

export const wordStackSchema = z.object({
  bg: bgSchema,
  // The words in reading order, each slamming in at the bottom when it's said (seconds into the clip).
  // One to three words each. The last one lands in the `tone` color.
  words: z.array(z.object({ at: z.number().min(0), text: z.string() })).min(1).max(8),
  // How wide the stack is, in pixels. Every word is sized to fill it, so short words come out big.
  width: z.number().min(300).max(1000),
  // Where the bottom of the stack sits, in frame pixels down. It grows upward from here, so keep the
  // whole stack below the face: a few words of about 150 px each.
  bottom: z.number().optional(),
  tone: z.enum(["accent", "highlight", "light"]).optional(),
});

// Frames a word takes to slam in (and the ones above to make room), and the gap between stacked words.
const SLAM = 6;
const GAP = 12;
// The tallest a word may get, in pixels of font size, however short it is.
const MAX_SIZE = 240;
const LETTER = -0.02;

let ctx: CanvasRenderingContext2D | null = null;
// The width of a word set at 100 px in the headline font, uppercase and heavy, as drawn.
const widthAt100 = (text: string) => {
  if (!ctx) ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return [...text].length * 62;
  ctx.font = `900 100px "${fontFamily}"`;
  const chars = [...text.toUpperCase()];
  return ctx.measureText(chars.join("")).width + LETTER * 100 * Math.max(0, chars.length - 1);
};

// A tight tower of words that reads top to bottom: each word slams in at the bottom when it's said,
// sized to the same width as the rest so the edges line up, and pushes the ones above it up.
export const WordStack: React.FC<z.infer<typeof wordStackSchema>> = ({ bg, words, width, bottom = 1240, tone = "accent" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const lastColor = { accent: C.accent, highlight: C.highlight, light: C.text }[tone];
  // Each word's size and height (caps only, so the stack sits tight).
  const sized = words.map((w) => {
    const size = Math.min(MAX_SIZE, (100 * width) / Math.max(1, widthAt100(w.text)));
    return { ...w, size, h: size * 0.74, f: Math.round(w.at * fps) };
  });
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit, transform: `translateY(${exit * 40}px)` }}>
        {sized.map((s, i) => {
          if (frame < s.f) return null;
          // Lifted by every word that has come in under it.
          const lift = sized.slice(i + 1).reduce((sum, n) => sum + (n.h + GAP) * ramp(frame, n.f, SLAM, EASE_OUT), 0);
          const slam = ramp(frame, s.f, SLAM, EASE_IN);
          const land = s.f + SLAM;
          const squash = frame >= land ? 1 - ramp(frame, land, 9, EASE_OUT) : 0;
          const last = i === sized.length - 1;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 540 - width / 2 - 40,
                width: width + 80,
                top: bottom - s.h - lift,
                height: s.h,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily,
                fontSize: s.size,
                fontWeight: 900,
                letterSpacing: `${LETTER}em`,
                lineHeight: 1,
                textTransform: "uppercase",
                whiteSpace: "nowrap",
                color: last ? lastColor : C.text,
                textShadow: outline(Math.max(3, s.size * 0.022)),
                opacity: ramp(frame, s.f, 2),
                transformOrigin: "50% 100%",
                transform: `translateY(${(1 - slam) * 60}px) scale(${(1 + 0.6 * (1 - slam)) * (1 + 0.07 * squash)}, ${(1 + 0.6 * (1 - slam)) * (1 - 0.16 * squash)})`,
              }}
            >
              {s.text}
            </div>
          );
        })}
      </AbsoluteFill>
    </Stage>
  );
};
