import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, SAFE_BOTTOM, SAFE_TOP } from "../../shared/theme";

export const videoProgressSchema = z.object({
  bg: bgSchema,
  // Along the top of the safe area, or the bottom.
  position: z.enum(["top", "bottom"]),
  // Marks along the bar, each with a label that shows for a moment as the bar reaches it. Seconds into the clip.
  chapters: z.array(z.object({ at: z.number().min(0), label: z.string() })),
});

// A thin bar that fills across the whole video, so viewers see how much is left. Give it the whole
// video's length in a plan. Chapter marks sit along it and name themselves as the bar passes.
export const VideoProgress: React.FC<z.infer<typeof videoProgressSchema>> = ({ bg, position, chapters }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const y = position === "top" ? SAFE_TOP - 6 : SAFE_BOTTOM - 20;
  const p = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  const W = 1000;
  const current = chapters.filter((c) => frame >= c.at * fps).length - 1;
  const ch = current >= 0 ? chapters[current] : null;
  const show = ch ? ramp(frame, ch.at * fps, 7, EASE_OUT) * (1 - ramp(frame, ch.at * fps + 1.8 * fps, 7, EASE_IN)) : 0;
  return (
    <Stage bg={bg}>
      <AbsoluteFill>
        <div style={{ position: "absolute", left: 40, width: W, top: y, height: 12, borderRadius: 6, background: `color-mix(in srgb, ${C.bg} 65%, transparent)` }}>
          <div style={{ width: `${p * 100}%`, height: "100%", borderRadius: 6, background: C.accent }} />
          {chapters.map((c, i) => {
            const x = Math.min(1, (c.at * fps) / Math.max(1, durationInFrames - 1)) * W;
            return <div key={i} style={{ position: "absolute", left: x - 3, top: -4, width: 6, height: 20, borderRadius: 3, background: frame >= c.at * fps ? C.text : C.muted }} />;
          })}
        </div>
        {ch && show > 0 ? (
          <div
            style={{
              position: "absolute",
              left: Math.max(40, Math.min(1040 - 360, 40 + Math.min(1, (ch.at * fps) / Math.max(1, durationInFrames - 1)) * W - 40)),
              top: position === "top" ? y + 26 : y - 70,
              padding: "8px 18px",
              borderRadius: 12,
              background: C.bg,
              fontFamily: MONO,
              fontSize: 28,
              fontWeight: 700,
              color: C.text,
              opacity: show,
              transform: `translateY(${(1 - show) * (position === "top" ? -10 : 10)}px)`,
              whiteSpace: "nowrap",
            }}
          >
            {ch.label}
          </div>
        ) : null}
      </AbsoluteFill>
    </Stage>
  );
};
