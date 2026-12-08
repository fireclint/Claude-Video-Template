import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { Kinetic } from "../../shared/Kinetic";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, SAFE_TOP, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const questionBannerSchema = z.object({
  bg: bgSchema,
  // The tab on top: "Asking strangers", "Q&A". Empty = none.
  label: z.string(),
  // The question everyone's answering. *word* = accent box.
  question: z.string(),
  top: z.number().optional(),
});

const MIC = "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zm-6 9a6 6 0 0 0 5 5.9V21h2v-3.1A6 6 0 0 0 18 12h-2a4 4 0 0 1-8 0H6z";

// The question pinned across the top while people answer it, as street interviews and Q&As do.
export const QuestionBanner: React.FC<z.infer<typeof questionBannerSchema>> = ({ bg, label, question, top = SAFE_TOP + 30 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const drop = ramp(frame, 0, 10, EASE_OUT);
  const chars = question.replace(/[*!+]/g, "").length;
  const size = chars <= 28 ? 62 : chars <= 56 ? 52 : 44;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ fontFamily }}>
        <div style={{ position: "absolute", left: 40, right: 40, top, opacity: Math.min(1, drop * 2) * (1 - exit), transform: `translateY(${(1 - drop) * -120 - exit * 40}px)` }}>
          <div style={{ position: "relative", padding: label ? "44px 36px 30px" : "30px 36px", borderRadius: 28, background: C.text, boxShadow: soft(`0 18px 44px color-mix(in srgb, #000 40%, transparent)`) }}>
            <Kinetic text={question} fontSize={size} delay={4} color={C.bg} />
          </div>
          {label ? (
            <div style={{ position: "absolute", left: 30, top: -26, display: "flex", alignItems: "center", gap: 10, padding: "10px 20px 10px 14px", borderRadius: 16, background: C.accent, color: C.text, fontFamily: MONO, fontSize: 28, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" }}>
              <svg width={30} height={30} viewBox="0 0 24 24">
                <path d={MIC} fill={C.text} />
              </svg>
              {label}
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
