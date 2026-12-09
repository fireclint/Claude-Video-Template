import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { emphasis, useExit } from "../kit";

export const bentoSchema = z.object({
  bg: bgSchema,
  // A line above the grid. Empty = none. *word* is set in the light accent.
  title: z.string(),
  // Each card snaps into its slot `at` seconds into the clip: hang these off the words that say them.
  // `big` is an optional large word or number on the card ("HD", "9:16", "2x"). `wide` spans both columns.
  cards: z.array(z.object({ at: z.number().min(0), title: z.string(), big: z.string(), wide: z.boolean() })),
  // Top and bottom of the area it fills, in frame pixels. The default fills the SPLIT panel.
  top: z.number().optional(),
  bottom: z.number().optional(),
});

const LEFT = 70;
const WIDE = 940;
const GAP = 20;

// Feature cards that snap one by one into a tidy grid of slots, each landing as it's said. The empty
// slots show from the start, so the grid reads as filling up.
export const Bento: React.FC<z.infer<typeof bentoSchema>> = ({ bg, title, cards, top = SPLIT.top, bottom = SPLIT.bottom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  // Lay the cards out: a wide card takes a row; two narrow ones share one (a lone narrow one stays half).
  const placed: { col: number; row: number; span: number }[] = [];
  let row = 0;
  let col = 0;
  for (const card of cards) {
    if (card.wide) {
      if (col) row++;
      placed.push({ col: 0, row, span: 2 });
      row++;
      col = 0;
    } else {
      placed.push({ col, row, span: 1 });
      col = col ? 0 : 1;
      if (!col) row++;
    }
  }
  const rows = row + (col ? 1 : 0);
  const titleH = title ? 84 : 0;
  const rowH = Math.min(230, (bottom - top - titleH - GAP * (rows - 1)) / Math.max(1, rows));
  const colW = (WIDE - GAP) / 2;
  const panelIn = ramp(frame, 0, 9, EASE_OUT);
  const titleIn = ramp(frame, 2, 9, EASE_OUT);
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: panelIn * (1 - exit), transform: `translateY(${(1 - panelIn) * 24 - exit * 16}px)` }}>
        {title ? (
          <div
            style={{
              position: "absolute",
              left: LEFT,
              width: WIDE,
              top,
              height: titleH - 16,
              display: "flex",
              alignItems: "center",
              fontFamily,
              fontSize: 60,
              fontWeight: 900,
              letterSpacing: -1.4,
              opacity: titleIn,
              transform: `translateX(${(1 - titleIn) * -20}px)`,
            }}
          >
            {/* In a span: a flex box would drop the space before an emphasised word. */}
            <span>{emphasis(title)}</span>
          </div>
        ) : null}
        {cards.map((card, i) => {
          const at = placed[i];
          const box = {
            left: LEFT + at.col * (colW + GAP),
            top: top + titleH + at.row * (rowH + GAP),
            width: at.span === 2 ? WIDE : colW,
            height: rowH,
          };
          const f = Math.round(card.at * fps);
          const snap = ramp(frame, f, 10, OVERSHOOT);
          const lit = 1 - interpolate(frame, [f + 4, f + 18], [0, 1], clamp);
          const shown = frame >= f;
          const bigSize = Math.min(rowH * 0.46, at.span === 2 ? 110 : 84);
          return (
            <React.Fragment key={i}>
              {/* The empty slot, waiting */}
              <div style={{ position: "absolute", ...box, borderRadius: 26, border: `3px dashed ${C.line}`, boxSizing: "border-box", opacity: shown ? 1 - snap : 0.9 }} />
              {shown ? (
                <div
                  style={{
                    position: "absolute",
                    ...box,
                    boxSizing: "border-box",
                    borderRadius: 26,
                    background: C.bg,
                    border: `3px solid ${lit > 0 ? `color-mix(in srgb, ${C.accent} ${Math.round(lit * 100)}%, ${C.line})` : C.line}`,
                    padding: "0 34px",
                    display: "flex",
                    flexDirection: card.big && at.span === 2 ? "row" : "column",
                    alignItems: card.big && at.span === 2 ? "center" : "flex-start",
                    justifyContent: "center",
                    gap: card.big && at.span === 2 ? 34 : 6,
                    opacity: Math.min(1, snap * 2),
                    transform: `translateY(${(1 - snap) * 26}px) scale(${0.9 + 0.1 * snap})`,
                  }}
                >
                  {card.big ? (
                    <div style={{ fontFamily: MONO, fontSize: bigSize, fontWeight: 700, letterSpacing: -bigSize * 0.04, lineHeight: 1, color: C.accentLight, whiteSpace: "nowrap" }}>
                      {card.big}
                    </div>
                  ) : null}
                  <div style={{ fontFamily, fontSize: card.big ? 38 : 44, fontWeight: 800, letterSpacing: -0.6, lineHeight: 1.12 }}>{emphasis(card.title)}</div>
                </div>
              ) : null}
            </React.Fragment>
          );
        })}
      </AbsoluteFill>
    </Stage>
  );
};
