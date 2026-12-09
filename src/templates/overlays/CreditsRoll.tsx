import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, SAFE_BOTTOM, fontFamily } from "../../shared/theme";
import { outline } from "../../shared/ui";
import { emphasis, useExit } from "../kit";

export const creditsRollSchema = z.object({
  bg: bgSchema,
  // A small heading that rolls up first: "Credits", "Starring". Empty = none.
  title: z.string(),
  // The credits, in order: a role and a name. "Written by" / "me", "Lighting" / "the window".
  credits: z.array(z.object({ role: z.string(), name: z.string() })).min(1).max(20),
  // A line that lands in the middle once the roll has passed: "Thanks for *watching*". Empty = none.
  closing: z.string(),
  // The window the credits roll through, in frame pixels down. The default sits on the chest.
  top: z.number().optional(),
  bottom: z.number().optional(),
});

const ROW = 112;
// Frames the closing line holds at the end.
const HOLD = 45;

// End-of-video credits rolling up through a window over the speaker, two columns on a centre line,
// then a closing line lands. The roll takes the whole clip, so a longer clip rolls slower.
export const CreditsRoll: React.FC<z.infer<typeof creditsRollSchema>> = ({ bg, title, credits, closing, top = 700, bottom = SAFE_BOTTOM }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const exit = useExit();
  const height = Math.max(200, bottom - top);
  const list = (title ? 1.4 * ROW : 0) + credits.length * ROW;
  const rollEnd = Math.max(20, durationInFrames - (closing ? HOLD : 8));
  // From just below the window to just above it.
  const scroll = interpolate(frame, [0, rollEnd], [height, -list], clamp);
  const land = closing ? ramp(frame, rollEnd - 6, 12, OVERSHOOT) : 0;
  const shadow = outline(5, C.bg);
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit }}>
        <div style={{ position: "absolute", left: 0, right: 0, top, height, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: scroll }}>
            {title ? (
              <div style={{ height: ROW * 1.4, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 40, fontWeight: 700, letterSpacing: 10, textTransform: "uppercase", color: C.accentLight, textShadow: shadow }}>
                {title}
              </div>
            ) : null}
            {credits.map((c, i) => (
              <div key={i} style={{ height: ROW, display: "flex", alignItems: "center", gap: 36 }}>
                <div style={{ flex: 1, textAlign: "right", fontFamily: MONO, fontSize: 32, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", color: C.accentLight, textShadow: shadow }}>{c.role}</div>
                <div style={{ flex: 1, textAlign: "left", fontFamily, fontSize: 56, fontWeight: 800, color: C.text, textShadow: shadow, whiteSpace: "nowrap" }}>{c.name}</div>
              </div>
            ))}
          </div>
        </div>
        {closing && land > 0 ? (
          <div style={{ position: "absolute", left: 60, right: 60, top: top + height / 2, display: "flex", justifyContent: "center", transform: `translateY(-50%) scale(${land})` }}>
            <div style={{ textAlign: "center", fontFamily, fontSize: 92, fontWeight: 900, lineHeight: 1.05, letterSpacing: -1, color: C.text, textShadow: outline(7, C.bg) }}>{emphasis(closing)}</div>
          </div>
        ) : null}
      </AbsoluteFill>
    </Stage>
  );
};
