import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { Star } from "../../shared/ui";
import { cardStyle, useExit } from "../kit";

export const quoteCardSchema = z.object({
  bg: bgSchema,
  // A real quote, word for word: a customer review, a press line, a comment. Never write one.
  // *word* is set in the light accent.
  quote: z.string(),
  // Who said it, and where (a product page, a publication, a platform).
  name: z.string(),
  detail: z.string().optional(),
  // 0 hides the stars. Only use the rating the review actually gave.
  stars: z.number().min(0).max(5).optional(),
  // How long the words take to appear, in seconds.
  readSeconds: z.number().optional(),
  top: z.number().optional(),
});

// A quote on a card: stars fill in, the words appear in reading order, then the name.
export const QuoteCard: React.FC<z.infer<typeof quoteCardSchema>> = ({ bg, quote, name, detail, stars = 5, readSeconds = 1.4, top = SPLIT.top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const cardIn = ramp(frame, 0, 9, EASE_OUT);
  const words = quote.split(/\s+/).filter(Boolean);
  const startF = 8;
  const per = (readSeconds * fps) / Math.max(1, words.length);
  const nameIn = ramp(frame, startF + readSeconds * fps - 4, 8, EASE_OUT);
  let accent = false;
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <div
          style={{
            ...cardStyle,
            position: "absolute",
            left: 70,
            width: 940,
            top,
            padding: "34px 48px 42px",
            opacity: cardIn * (1 - exit),
            transform: `translateY(${(1 - cardIn) * 30 - exit * 16}px)`,
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", height: 84 }}>
            <div style={{ fontFamily, fontSize: 190, fontWeight: 900, lineHeight: 0.82, color: C.accent }}>&ldquo;</div>
            {stars > 0 ? (
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} size={50} fill={Math.min(stars - i, 1) * ramp(frame, 6 + i * 3, 5, EASE_OUT)} />
                ))}
              </div>
            ) : null}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", columnGap: 14, rowGap: 4, fontFamily, fontSize: 54, fontWeight: 700, lineHeight: 1.18, letterSpacing: -0.6 }}>
            {words.map((w, i) => {
              const opens = w.startsWith("*");
              const closes = w.endsWith("*") && (w.length > 1 || !opens);
              if (opens) accent = true;
              const color = accent ? C.accentLight : C.text;
              if (closes) accent = false;
              const o = ramp(frame, startF + i * per, 4);
              return (
                <span key={i} style={{ color, opacity: o, transform: `translateY(${(1 - o) * 8}px)` }}>
                  {w.replace(/\*/g, "")}
                </span>
              );
            })}
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 18, marginTop: 30, opacity: nameIn, transform: `translateY(${(1 - nameIn) * 10}px)` }}>
            <div style={{ width: 44, height: 6, background: C.accent, alignSelf: "center" }} />
            <div style={{ fontFamily, fontSize: 40, fontWeight: 800, color: C.text, whiteSpace: "nowrap" }}>{name}</div>
            {detail ? <div style={{ fontFamily: MONO, fontSize: 28, fontWeight: 500, color: C.muted, whiteSpace: "nowrap" }}>{detail}</div> : null}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
