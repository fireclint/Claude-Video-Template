import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, WIDTH, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";
import { Picture, mod } from "../picture";

export const barrelReelSchema = z.object({
  bg: bgSchema,
  // The pictures or clips on the reel (empty = stand-ins), each with the label shown when it lands.
  items: z.array(z.object({ src: z.string(), label: z.string() })).min(2).max(12),
  // Each spin: when it starts (seconds into the clip) and which picture it lands on (0 = first).
  spins: z.array(z.object({ at: z.number().min(0), item: z.number().int().min(0) })).min(1).max(10),
  // Seconds from the start of a spin to the landing.
  seconds: z.number().min(0.6).max(4),
  // Centre of the reel, in frame pixels down. The default fills the SPLIT panel.
  y: z.number().optional(),
});

const W = 620;
const H = 300;
// The window the reel shows through: the landed picture and a curve of its neighbours.
const BAND = 520;
const WINDOW = W + 120;
// Fast through the middle, then a small bump past the picture and back as it lands.
const SPIN = Easing.bezier(0.42, 0, 0.18, 1.06);

const Pointer: React.FC<{ side: "left" | "right"; y: number }> = ({ side, y }) => {
  const x = side === "left" ? WIDTH / 2 - WINDOW / 2 - 50 : WIDTH / 2 + WINDOW / 2 + 10;
  return (
    <svg width={40} height={56} viewBox="0 0 40 56" style={{ position: "absolute", left: x, top: y - 28 }}>
      <path d={side === "left" ? "M0 0 L40 28 L0 56 Z" : "M40 0 L0 28 L40 56 Z"} fill={C.accent} />
    </svg>
  );
};

// A slot-machine reel of the user's pictures on a drum. On each cue it rolls (at least one full turn)
// and lands on the picture named, with a bump, and its label pops up. For "what's for dinner",
// picking a winner or a random challenge.
export const BarrelReel: React.FC<z.infer<typeof barrelReelSchema>> = ({ bg, items, spins, seconds, y = SPLIT.top + BAND / 2 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const n = items.length;
  // At least 12 faces round the drum, so it reads as a curve, each picture repeated evenly.
  const faces = n * Math.ceil(12 / n);
  const step = 360 / faces;
  const radius = H / 2 / Math.tan(Math.PI / faces) + 4;
  const dur = Math.max(6, Math.round(seconds * fps));
  // Where the reel is (in faces), the face it last landed on and when.
  let pos = 0;
  let landed = -1;
  let landedAt = 0;
  let spinStart = -1;
  for (const s of [...spins].sort((a, b) => a.at - b.at)) {
    const start = Math.round(s.at * fps);
    if (frame < start) break;
    let target = Math.ceil(pos - 0.001) + faces;
    while (mod(target, n) !== mod(s.item, n)) target++;
    if (frame < start + dur) {
      pos = interpolate(frame, [start, start + dur], [pos, target], { ...clamp, easing: SPIN });
      spinStart = start;
      break;
    }
    pos = target;
    landed = target;
    landedAt = start + dur;
  }
  const spinning = spinStart >= 0;
  const label = spinning ? 1 - ramp(frame, spinStart, 5, EASE_IN) : landed >= 0 ? ramp(frame, landedAt, 10, OVERSHOOT) : 0;
  const shown = landed >= 0 ? items[mod(landed, n)].label : "";
  const enter = ramp(frame, 0, 12, EASE_OUT);
  const near = Math.round(pos);
  const reach = Math.ceil(faces / 4) + 1;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: Math.min(1, enter * 2) * (1 - exit), transform: `scale(${0.92 + 0.08 * enter - 0.06 * exit})`, transformOrigin: `540px ${y}px` }}>
        <div style={{ position: "absolute", left: (WIDTH - WINDOW) / 2, top: y - BAND / 2, width: WINDOW, height: BAND, borderRadius: 34, overflow: "hidden", background: C.bg, perspective: 1600, perspectiveOrigin: `${WINDOW / 2}px ${BAND / 2}px` }}>
          <div style={{ position: "absolute", left: WINDOW / 2, top: BAND / 2, width: 0, height: 0, transformStyle: "preserve-3d", transform: `translateZ(${-radius}px) rotateX(${-pos * step}deg)` }}>
            {Array.from({ length: reach * 2 + 1 }, (_, k) => {
              const f = near - reach + k;
              const angle = (f - pos) * step;
              if (Math.abs(angle) >= 90) return null;
              const item = mod(f, n);
              const shade = Math.min(0.8, (1 - Math.cos((angle * Math.PI) / 180)) * 2.4);
              return (
                <div
                  key={f}
                  style={{
                    position: "absolute",
                    left: -W / 2,
                    top: -H / 2,
                    width: W,
                    height: H,
                    borderRadius: 18,
                    overflow: "hidden",
                    background: C.card,
                    backfaceVisibility: "hidden",
                    transform: `rotateX(${f * step}deg) translateZ(${radius}px)`,
                  }}
                >
                  <Picture src={items[item].src} w={W} h={H} i={item} liveFrom={f === landed && !spinning ? landedAt : undefined} />
                  <div style={{ position: "absolute", inset: 0, background: C.bg, opacity: shade }} />
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ position: "absolute", left: (WIDTH - WINDOW) / 2, top: y - BAND / 2, width: WINDOW, height: BAND, borderRadius: 34, border: `5px solid ${C.line}`, boxSizing: "border-box" }} />
        {/* The payline: a frame round the landed picture, with pointers either side. */}
        <div style={{ position: "absolute", left: WIDTH / 2 - W / 2 - 14, top: y - H / 2 - 14, width: W + 28, height: H + 28, border: `8px solid ${C.accent}`, borderRadius: 30, boxSizing: "border-box" }} />
        <Pointer side="left" y={y} />
        <Pointer side="right" y={y} />
        {shown ? (
          <div style={{ position: "absolute", left: 0, right: 0, top: y + H / 2 + 14, display: "flex", justifyContent: "center", transform: `translateY(-50%) scale(${label})` }}>
            <div style={{ background: C.bg, border: `4px solid ${C.accent}`, borderRadius: 24, padding: "10px 34px", fontFamily, fontSize: 50, fontWeight: 800, color: C.text, whiteSpace: "nowrap" }}>{shown}</div>
          </div>
        ) : null}
      </AbsoluteFill>
    </Stage>
  );
};
