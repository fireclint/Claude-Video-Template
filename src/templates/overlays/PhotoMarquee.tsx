import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, WIDTH, fontFamily } from "../../shared/theme";
import { emphasis, useExit } from "../kit";
import { Picture, SHAPES, mod, shapeSchema } from "../picture";

export const photoMarqueeSchema = z.object({
  bg: bgSchema,
  // Your pictures or clips in public/ (empty = stand-ins). Clips show a still.
  items: z.array(z.object({ src: z.string() })).min(2).max(24),
  // rows slide sideways, columns slide up and down. Neighbouring lanes go opposite ways.
  direction: z.enum(["rows", "columns"]),
  lanes: z.number().int().min(1).max(5),
  shape: shapeSchema,
  // How fast the lanes move, in pixels a second.
  speed: z.number().min(10).max(400),
  // An optional line over the middle (*word* = light accent). Empty for none.
  title: z.string(),
  // The band it fills, in frame pixels down. The default is the SPLIT panel.
  top: z.number().optional(),
  bottom: z.number().optional(),
});

const GAP = 18;

// Lanes of the user's pictures sliding past forever, neighbouring lanes the opposite way: rows sideways
// or columns up and down. A wall of work behind a title, or on the SPLIT panel above the speaker.
export const PhotoMarquee: React.FC<z.infer<typeof photoMarqueeSchema>> = ({ bg, items, direction, lanes, shape, speed, title, top = SPLIT.top, bottom = SPLIT.bottom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const rows = direction === "rows";
  const band = Math.max(100, bottom - top);
  const aspect = SHAPES[shape];
  // Each lane's thickness, and each picture's length along it.
  const across = rows ? band : WIDTH - GAP * 2;
  const lane = (across - GAP * (lanes - 1)) / lanes;
  const len = rows ? lane * aspect : lane / aspect;
  const pitch = len + GAP;
  const span = rows ? WIDTH : band;
  const travel = (frame / fps) * speed;
  const n = items.length;
  const titleIn = ramp(frame, 8, 12, OVERSHOOT);
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit }}>
        <div style={{ position: "absolute", left: 0, top, width: WIDTH, height: band, overflow: "hidden" }}>
          {Array.from({ length: lanes }, (_, li) => {
            const dir = li % 2 === 0 ? 1 : -1;
            // How far along this lane has moved, plus a nudge so the lanes don't line up.
            const base = dir * travel + li * pitch * 0.43;
            const first = Math.floor(base / pitch) - 1;
            const count = Math.ceil(span / pitch) + 3;
            const at = (rows ? 0 : GAP) + li * (lane + GAP);
            // Each lane wipes on from the side its pictures come in from.
            const hide = (1 - ramp(frame, li * 4, 16, EASE_OUT)) * 100;
            const clip = rows
              ? dir > 0
                ? `inset(0 0 0 ${hide}%)`
                : `inset(0 ${hide}% 0 0)`
              : dir > 0
                ? `inset(${hide}% 0 0 0)`
                : `inset(0 0 ${hide}% 0)`;
            return (
              <div key={li} style={{ position: "absolute", left: rows ? 0 : at, top: rows ? at : 0, width: rows ? WIDTH : lane, height: rows ? lane : band, clipPath: clip }}>
                {Array.from({ length: count }, (_, k) => {
                  const g = first + k;
                  const pos = g * pitch - base;
                  const item = mod(g + li * 3, n);
                  const w = rows ? len : lane;
                  const h = rows ? lane : len;
                  return (
                    <div key={g} style={{ position: "absolute", left: rows ? pos : 0, top: rows ? 0 : pos, width: w, height: h, borderRadius: 22, overflow: "hidden", background: C.card }}>
                      <Picture src={items[item].src} w={w} h={h} i={item} />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
        {title ? (
          <div style={{ position: "absolute", left: 60, right: 60, top: top + band / 2, display: "flex", justifyContent: "center", transform: `translateY(-50%) scale(${titleIn})` }}>
            <div style={{ background: C.bg, border: `4px solid ${C.accent}`, borderRadius: 28, padding: "20px 40px", fontFamily, fontSize: 74, fontWeight: 900, lineHeight: 1.05, color: C.text, textAlign: "center" }}>
              {emphasis(title)}
            </div>
          </div>
        ) : null}
      </AbsoluteFill>
    </Stage>
  );
};
