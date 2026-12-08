import React from "react";
import { useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { Kinetic, parseMarkup } from "../../shared/Kinetic";
import { C, MONO } from "../../shared/theme";
import { Scene, ZONE, useExit } from "../kit";

export const headlineSchema = z.object({
  // Word by word. *word* boxes a word in the accent, !word! in red, +word+ in green.
  text: z.string(),
  // A small mono line under it.
  sub: z.string().optional(),
  // true: every word is already in place on frame 0, which is what feeds and covers show. Use it when
  // this opens a video or an ad. false: the words pop in one by one.
  landed: z.boolean().optional(),
});

// A full-screen headline, popping in word by word.
export const Headline: React.FC<z.infer<typeof headlineSchema>> = ({ text, sub, landed = false }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const len = text.replace(/[*!+]/g, "").length;
  const size = len <= 18 ? 150 : len <= 34 ? 124 : len <= 56 ? 104 : 88;
  const tokens = parseMarkup(text).length;
  const delay = landed ? -(tokens * 3 + 8) : 6;
  const subIn = ramp(frame, Math.max(delay + tokens * 3 + 4, 12), 8, EASE_OUT);
  return (
    <Scene>
      <div
        style={{
          position: "absolute",
          left: ZONE.left,
          width: ZONE.width,
          top: ZONE.top,
          height: ZONE.bottom - ZONE.top,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: 44,
          opacity: 1 - exit,
          transform: `scale(${1 - 0.05 * exit})`,
        }}
      >
        <Kinetic text={text} fontSize={size} delay={delay} />
        {sub ? (
          <div
            style={{
              fontFamily: MONO,
              fontSize: 40,
              fontWeight: 600,
              color: C.accentLight,
              textAlign: "center",
              opacity: subIn,
              transform: `translateY(${(1 - subIn) * 14}px)`,
            }}
          >
            {sub}
          </div>
        ) : null}
      </div>
    </Scene>
  );
};
