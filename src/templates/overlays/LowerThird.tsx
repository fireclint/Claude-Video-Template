import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const lowerThirdSchema = z.object({
  bg: bgSchema,
  // The big line: a name, a brand or a product.
  name: z.string(),
  // The small line under it: who they are or what it is.
  title: z.string(),
  // Top of the tag, in frame pixels. The default sits low in the safe area, under the face.
  y: z.number().optional(),
});

// A name tag that slides out of an accent bar on the left, and back into it at the end.
export const LowerThird: React.FC<z.infer<typeof lowerThirdSchema>> = ({ bg, name, title, y = 1060 }) => {
  const frame = useCurrentFrame();
  const exit = useExit();
  const bar = ramp(frame, 0, 6, EASE_OUT);
  const slide = ramp(frame, 3, 10, EASE_OUT) * (1 - exit);
  const sub = ramp(frame, 9, 8, EASE_OUT);
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <div style={{ position: "absolute", left: 60, top: y, display: "flex" }}>
          <div style={{ width: 16, background: C.accent, transform: `scaleY(${bar * (1 - exit)})`, transformOrigin: "50% 100%" }} />
          <div style={{ overflow: "hidden" }}>
            <div style={{ background: C.bg, padding: "22px 40px 26px 30px", transform: `translateX(${(slide - 1) * 102}%)` }}>
              <div style={{ fontFamily, fontSize: 68, fontWeight: 800, lineHeight: 1.02, letterSpacing: -1.5, color: C.text, whiteSpace: "nowrap" }}>{name}</div>
              <div
                style={{
                  marginTop: 10,
                  fontFamily: MONO,
                  fontSize: 32,
                  fontWeight: 600,
                  color: C.accentLight,
                  whiteSpace: "nowrap",
                  opacity: sub,
                  transform: `translateY(${(1 - sub) * 10}px)`,
                }}
              >
                {title}
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
