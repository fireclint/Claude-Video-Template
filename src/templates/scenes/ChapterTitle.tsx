import React from "react";
import { useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { Kinetic } from "../../shared/Kinetic";
import { C, MONO } from "../../shared/theme";
import { Scene, useExit } from "../kit";

export const chapterTitleSchema = z.object({
  // "Part", "Step", "Chapter".
  label: z.string(),
  number: z.number().int().min(0),
  // The chapter's name. Kinetic markup works: *accent*.
  title: z.string(),
});

// A title card between sections: a huge outlined number rises behind the label and the title.
export const ChapterTitle: React.FC<z.infer<typeof chapterTitleSchema>> = ({ label, number, title }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const rise = ramp(frame, 0, 16, EASE_OUT);
  const tag = ramp(frame, 4, 9, EASE_OUT);
  const rule = ramp(frame, 8, 10, EASE_OUT);
  const words = title.split(/\s+/).length;
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - exit, transform: `scale(${1 + 0.04 * exit})` }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 480,
            textAlign: "center",
            fontFamily: MONO,
            fontSize: 620,
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: -30,
            color: "transparent",
            WebkitTextStroke: `5px ${C.line}`,
            opacity: rise,
            transform: `translateY(${(1 - rise) * 120}px)`,
          }}
        >
          {String(number).padStart(2, "0")}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 690, textAlign: "center", fontFamily: MONO, fontSize: 40, fontWeight: 700, letterSpacing: 8, textTransform: "uppercase", color: C.accentLight, opacity: tag, transform: `translateY(${(1 - tag) * 16}px)` }}>
          {label} {number}
        </div>
        <div style={{ position: "absolute", left: 540 - 90 * rule, width: 180 * rule, top: 762, height: 10, borderRadius: 5, background: C.accent }} />
        <div style={{ position: "absolute", left: 80, right: 80, top: 810, height: 300, display: "flex", alignItems: "flex-start", justifyContent: "center" }}>
          <Kinetic text={title} fontSize={words > 4 ? 100 : 124} delay={10} />
        </div>
      </div>
    </Scene>
  );
};
