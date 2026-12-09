import React from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, HEIGHT } from "../../shared/theme";
import { useExit } from "../kit";

export const celebrateSchema = z.object({
  bg: bgSchema,
  // confetti: pieces burst up and out, then flutter down. hearts: hearts rise and sway, like the likes on
  // a live stream.
  kind: z.enum(["confetti", "hearts"]),
  // Each burst: when (seconds into the clip) and where it comes from, in frame pixels.
  bursts: z.array(z.object({ at: z.number().min(0), x: z.number(), y: z.number() })).min(1).max(6),
  // Pieces per burst.
  count: z.number().int().min(10).max(150),
});

const GRAVITY = 1.15;
const DRAG = 0.965;
// Frames one piece lives, at most.
const LIFE = 95;

// Where a confetti piece is `t` frames after its burst, from its launch speed: thrown up and out, slowed by
// the air, pulled down, and fluttering side to side as it falls.
const confettiAt = (t: number, vx: number, vy: number, wob: number) => {
  // Closed form of v *= DRAG each frame plus gravity, summed: no per-frame loop.
  const k = (1 - Math.pow(DRAG, t)) / (1 - DRAG);
  const fall = (GRAVITY / (1 - DRAG)) * (t - k);
  return { x: vx * k + Math.sin(t * 0.18 + wob * 6) * Math.min(1, t / 20) * 34, y: vy * k + fall * 0.55 };
};

const Heart: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: "block" }}>
    <path d="M12 21.2 3.6 13.1A5.2 5.2 0 0 1 11 5.7l1 1 1-1a5.2 5.2 0 0 1 7.4 7.4Z" fill={color} stroke={C.bg} strokeWidth={1.4} strokeLinejoin="round" />
  </svg>
);

// A celebration on cue: confetti bursting from a point and fluttering down, or a stream of hearts
// rising and swaying. For "it worked" moments, milestones and thank-yous.
export const Celebrate: React.FC<z.infer<typeof celebrateSchema>> = ({ bg, kind, bursts, count }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const confettiColors = [C.accent, C.accentLight, C.highlight, C.text, C.green];
  const heartColors = [C.red, C.red, C.red, C.accent, C.accentLight, C.highlight];
  const pieces: React.ReactNode[] = [];
  bursts.forEach((b, bi) => {
    const start = Math.round(b.at * fps);
    for (let i = 0; i < count; i++) {
      const r = (name: string) => random(`${kind}${bi}-${i}-${name}`);
      if (kind === "confetti") {
        const t = frame - start;
        if (t < 0 || t > LIFE) continue;
        // Thrown mostly upward, in a fan.
        const angle = -Math.PI / 2 + (r("a") - 0.5) * 2.2;
        const speed = 34 + r("s") * 38;
        const p = confettiAt(t, Math.cos(angle) * speed, Math.sin(angle) * speed, r("w"));
        const y = b.y + p.y;
        if (y > HEIGHT + 60) continue;
        const w = 24 + r("sz") * 20;
        const strip = r("shape") < 0.3;
        const flip = Math.cos(t * (0.25 + r("f") * 0.35) + r("p") * 6);
        // Pieces pop out at full size and shrink away at the end of their life, rather than fading.
        const life = Math.min(1, (LIFE - t) / 12);
        pieces.push(
          <div
            key={`${bi}-${i}`}
            style={{
              position: "absolute",
              left: b.x + p.x,
              top: y,
              width: strip ? w * 0.5 : w,
              height: strip ? w * 2.2 : w * 1.5,
              borderRadius: r("round") < 0.25 ? "50%" : 3,
              background: confettiColors[Math.floor(r("c") * confettiColors.length)],
              transform: `translate(-50%, -50%) rotate(${r("rot") * 360 + t * (r("spin") - 0.5) * 24}deg) scaleY(${flip}) scale(${life})`,
            }}
          />,
        );
      } else {
        // Hearts leave one after another over about a second and a half.
        const t = frame - start - Math.floor(r("d") * 45);
        if (t < 0 || t > LIFE) continue;
        const rise = (380 + r("h") * 900) * (1 - Math.pow(1 - Math.min(1, t / LIFE), 2));
        const sway = Math.sin(t * 0.09 + r("p") * 6) * (30 + r("sw") * 50) * Math.min(1, t / 15);
        const pop = Math.min(1, t / 6) * (t < 6 ? 1.25 - 0.25 * (t / 6) : 1);
        const life = Math.min(1, (LIFE - t) / 14);
        const size = 56 + r("sz") * 52;
        pieces.push(
          <div
            key={`${bi}-${i}`}
            style={{
              position: "absolute",
              // Each drifts a little to one side as it rises, so the stream fans out.
              left: b.x + (r("x") - 0.5) * 60 + (r("dx") - 0.5) * rise * 0.45 + sway,
              top: b.y - rise,
              transform: `translate(-50%, -50%) rotate(${(r("rot") - 0.5) * 30}deg) scale(${pop * life})`,
            }}
          >
            <Heart size={size} color={heartColors[Math.floor(r("c") * heartColors.length)]} />
          </div>,
        );
      }
    }
  });
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit }}>{pieces}</AbsoluteFill>
    </Stage>
  );
};
