import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { SPLIT } from "../../shared/layout";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, fontFamily } from "../../shared/theme";
import { XIcon } from "../../shared/ui";
import { PhotoStandIn } from "../layouts/PhotoStandIn";
import { isVideo } from "../layouts/kit";
import { useExit } from "../kit";

export const swipeDeckSchema = z.object({
  bg: bgSchema,
  // The cards, top of the deck first: a picture or clip in public/ (empty = a stand-in), a short label,
  // when it's swiped (seconds into the clip) and which way: yes (right, a heart) or no (left, a cross).
  cards: z.array(z.object({ src: z.string(), label: z.string(), at: z.number().min(0), verdict: z.enum(["yes", "no"]) })).min(1).max(8),
  // Centre of the deck, in frame pixels down. The default sits at the top of the SPLIT panel.
  y: z.number().optional(),
});

const W = 500;
const H = 490;
const LABEL = 96;
// Frames a swiped card takes to fly off.
const SWIPE = 16;

const Badge: React.FC<{ yes: boolean; size: number }> = ({ yes, size }) => (
  <div style={{ width: size, height: size, borderRadius: size / 2, background: yes ? C.green : C.red, border: `6px solid ${C.text}`, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center" }}>
    {yes ? (
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24">
        <path d="M12 21.2 3.6 13.1A5.2 5.2 0 0 1 11 5.7l1 1 1-1a5.2 5.2 0 0 1 7.4 7.4Z" fill={C.text} />
      </svg>
    ) : (
      <XIcon size={size * 0.56} color={C.text} stroke={4} />
    )}
  </div>
);

const Picture: React.FC<{ src: string; i: number }> = ({ src, i }) => {
  const fill: React.CSSProperties = { position: "absolute", inset: 0, width: W, height: H - LABEL, objectFit: "cover" };
  if (!src) return <PhotoStandIn width={W} height={H - LABEL} variant={i} label={`Stand-in · card ${i + 1}`} />;
  return isVideo(src) ? <OffthreadVideo src={staticFile(src)} muted style={fill} /> : <Img src={staticFile(src)} style={fill} />;
};

// A deck of cards, each a picture and a label. On each cue the top card tilts and flies off right with a
// heart (yes) or left with a cross (no), and the next one rises to the top. For hot takes, "would I buy
// it again?" and rating things fast.
export const SwipeDeck: React.FC<z.infer<typeof swipeDeckSchema>> = ({ bg, cards, y = SPLIT.top + H / 2 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const enter = ramp(frame, 0, 12, OVERSHOOT);
  // How many cards have been swiped (counting one that's mid-swipe), so the rest step up as it goes.
  const gone = cards.reduce((n, c) => n + interpolate(frame, [Math.round(c.at * fps), Math.round(c.at * fps) + SWIPE * 0.6], [0, 1], { ...clamp, easing: EASE_OUT }), 0);
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: Math.min(1, enter * 3) * (1 - exit) }}>
        <div style={{ position: "absolute", left: (1080 - W) / 2, top: y - H / 2, width: W, height: H, transform: `translateY(${(1 - enter) * 80}px) scale(${1 - 0.1 * exit})` }}>
          {cards
            .map((c, i) => {
              const start = Math.round(c.at * fps);
              const f = frame - start;
              // Depth in the deck: 0 = on top.
              const depth = i - gone;
              if (depth > 2.2 || f > SWIPE + 2) return null;
              const yes = c.verdict === "yes";
              const dir = yes ? 1 : -1;
              // A little lean toward the side it's going, then the throw.
              const lean = interpolate(f, [-6, 0], [0, 1], { ...clamp, easing: EASE_OUT });
              const fly = interpolate(f, [0, SWIPE], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
              const stack = Math.max(0, depth);
              const badge = ramp(frame, start - 6, 8, OVERSHOOT);
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    width: W,
                    height: H,
                    borderRadius: 30,
                    overflow: "hidden",
                    background: C.bg,
                    border: `4px solid ${C.line}`,
                    boxSizing: "border-box",
                    transformOrigin: "50% 120%",
                    transform: `translate(${dir * (lean * 24 + fly * 900)}px, ${stack * 18 + fly * 80}px) rotate(${dir * (lean * 5 + fly * 28)}deg) scale(${1 - stack * 0.06})`,
                  }}
                >
                  <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H - LABEL, overflow: "hidden" }}>
                    <Picture src={c.src} i={i} />
                  </div>
                  <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: LABEL, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 24px", fontFamily, fontSize: 48, fontWeight: 800, color: C.text, whiteSpace: "nowrap", overflow: "hidden" }}>
                    {c.label}
                  </div>
                  {badge > 0 ? (
                    <div style={{ position: "absolute", top: 26, left: yes ? 26 : undefined, right: yes ? undefined : 26, transform: `scale(${badge}) rotate(${dir * -12}deg)` }}>
                      <Badge yes={yes} size={130} />
                    </div>
                  ) : null}
                </div>
              );
            })
            .reverse()}
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
