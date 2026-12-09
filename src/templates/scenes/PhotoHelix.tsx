import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { C, HEIGHT, WIDTH, fontFamily } from "../../shared/theme";
import { Scene, emphasis, useExit } from "../kit";
import { Picture, SHAPES, mod, shapeSchema } from "../picture";

export const photoHelixSchema = z.object({
  // Your pictures or clips in public/ (empty = stand-ins). Clips show a still.
  items: z.array(z.object({ src: z.string() })).min(2).max(24),
  // Pictures in each full turn of the spiral.
  perTurn: z.number().int().min(5).max(14),
  // How fast the pictures climb the spiral, in pictures a second.
  speed: z.number().min(0.2).max(6),
  shape: shapeSchema,
  // An optional line in front (*word* = light accent). Empty for none.
  title: z.string(),
});

const RADIUS = 370;
const CARD = { portrait: 220, square: 240, landscape: 290 } as const;

// The user's pictures spiralling up a turning helix that climbs the whole frame, endlessly: a montage
// for intros and recaps. It spins up fast and settles to its speed.
export const PhotoHelix: React.FC<z.infer<typeof photoHelixSchema>> = ({ items, perTurn, speed, shape, title }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const t = frame / fps;
  const cw = CARD[shape];
  const ch = cw / SHAPES[shape];
  // How far it climbs in one turn (with a wide gap between turns, so it reads as a spiral), and per picture.
  const rise = (ch * 2.3) / perTurn;
  // Pictures travelled along the spiral: a burst at the start that eases into the steady speed.
  const s = speed * (t + 2.2 * 0.45 * (1 - Math.exp(-t / 0.45)));
  const n = items.length;
  const centre = HEIGHT / 2;
  const first = Math.floor((centre - HEIGHT - ch) / rise - s) - 1;
  const last = Math.ceil((centre + ch) / rise - s) + 1;
  const enter = ramp(frame, 0, 16, EASE_OUT);
  const titleIn = ramp(frame, 8, 12, OVERSHOOT);
  return (
    <Scene>
      <AbsoluteFill style={{ opacity: Math.min(1, enter * 1.5) * (1 - exit), transform: `rotate(-6deg) scale(${0.8 + 0.2 * enter + 0.04 * exit})` }}>
        <AbsoluteFill style={{ perspective: 1700, perspectiveOrigin: `${WIDTH / 2}px ${centre}px` }}>
          <div style={{ position: "absolute", left: WIDTH / 2, top: 0, width: 0, height: 0, transformStyle: "preserve-3d" }}>
            {Array.from({ length: last - first + 1 }, (_, i) => {
              const k = first + i;
              const u = k + s;
              const angle = (u * 360) / perTurn;
              const y = centre - u * rise;
              const facing = Math.cos((angle * Math.PI) / 180);
              const item = mod(k, n);
              return (
                <div
                  key={k}
                  style={{
                    position: "absolute",
                    left: -cw / 2,
                    top: y - ch / 2,
                    width: cw,
                    height: ch,
                    borderRadius: 18,
                    overflow: "hidden",
                    boxSizing: "border-box",
                    background: facing > 0 ? C.card : C.cardRaised,
                    border: facing > 0 ? undefined : `3px solid ${C.line}`,
                    transform: `rotateY(${angle}deg) translateZ(${RADIUS}px)`,
                  }}
                >
                  {facing > 0 ? (
                    <>
                      <Picture src={items[item].src} w={cw} h={ch} i={item} />
                      <div style={{ position: "absolute", inset: 0, background: C.bg, opacity: 0.6 * (1 - facing) }} />
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      {title ? (
        <div style={{ position: "absolute", left: 70, right: 70, top: centre, display: "flex", justifyContent: "center", opacity: 1 - exit, transform: `translateY(-50%) scale(${titleIn})` }}>
          <div style={{ background: C.bg, border: `4px solid ${C.accent}`, borderRadius: 30, padding: "24px 44px", fontFamily, fontSize: 84, fontWeight: 900, lineHeight: 1.05, color: C.text, textAlign: "center" }}>
            {emphasis(title)}
          </div>
        </div>
      ) : null}
    </Scene>
  );
};
