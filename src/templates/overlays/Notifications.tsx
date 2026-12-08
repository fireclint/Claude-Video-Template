import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema, useSoftShadow } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const notificationsSchema = z.object({
  bg: bgSchema,
  // The app the notifications come from: its name, and the letter on its icon.
  app: z.string(),
  // Each drops in at its time (seconds), pushing the earlier ones down. Use real ones only.
  items: z.array(z.object({ at: z.number(), title: z.string(), body: z.string() })),
  // Top of the stack, in frame pixels.
  top: z.number().optional(),
});

const H = 164;
const GAP = 18;
// How many stay on screen; older ones fade as they're pushed past this.
const KEEP = 3;

// Phone-style notification banners, newest on top.
export const Notifications: React.FC<z.infer<typeof notificationsSchema>> = ({ bg, app, items, top = SPLIT.top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const soft = useSoftShadow(bg);
  const starts = items.map((it) => Math.round(it.at * fps));

  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit, transform: `translateY(${-exit * 30}px)` }}>
        {items.map((it, i) => {
          if (frame < starts[i]) return null;
          // Pushed down one slot by each later notification as it arrives.
          const slot = starts.reduce((a, s, j) => (j > i ? a + ramp(frame, s, 9, EASE_OUT) : a), 0);
          const drop = ramp(frame, starts[i], 10, OVERSHOOT);
          const fade = Math.max(0, Math.min(1, slot - (KEEP - 1)));
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 70,
                width: 940,
                top: top + slot * (H + GAP),
                height: H,
                boxSizing: "border-box",
                display: "flex",
                alignItems: "center",
                gap: 26,
                padding: "0 32px",
                borderRadius: 36,
                background: C.card,
                border: `2px solid ${C.line}`,
                boxShadow: soft(`0 18px 40px color-mix(in srgb, #000 35%, transparent)`),
                opacity: ramp(frame, starts[i], 4) * (1 - fade),
                transform: `translateY(${(1 - drop) * -(H + 40)}px) scale(${1 - 0.05 * fade})`,
                fontFamily,
                color: C.text,
              }}
            >
              <div
                style={{
                  width: 84,
                  height: 84,
                  flexShrink: 0,
                  borderRadius: 22,
                  background: C.accent,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 48,
                  fontWeight: 900,
                }}
              >
                {app.trim().charAt(0).toUpperCase()}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 24, color: C.muted, textTransform: "uppercase", letterSpacing: 1 }}>
                  <span>{app}</span>
                  <span>now</span>
                </div>
                <div style={{ fontSize: 38, fontWeight: 800, marginTop: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.title}</div>
                <div style={{ fontSize: 32, color: C.muted, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.body}</div>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </Stage>
  );
};
