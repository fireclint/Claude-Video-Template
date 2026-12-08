import React from "react";
import { Easing, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { C, MONO, fontFamily } from "../../shared/theme";
import { CheckIcon, XIcon } from "../../shared/ui";
import { Scene, ZONE, useExit } from "../kit";

export const mythFactSchema = z.object({
  // What people get wrong, and what's true. Keep each to a sentence.
  myth: z.string(),
  fact: z.string(),
  // When the card flips, in seconds.
  flipAt: z.number(),
  // Where the fact comes from, if it's a claim.
  source: z.string().optional(),
});

const CARD_W = 900;
const CARD_H = 760;
const FLIP = Easing.inOut(Easing.cubic);

const Face: React.FC<{ kind: "myth" | "fact"; text: string; back?: boolean }> = ({ kind, text, back }) => {
  const myth = kind === "myth";
  const size = text.length > 90 ? 54 : text.length > 60 ? 60 : 68;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: 40,
        background: C.card,
        border: `3px solid ${myth ? C.line : C.green}`,
        boxSizing: "border-box",
        padding: "60px 64px",
        display: "flex",
        flexDirection: "column",
        backfaceVisibility: "hidden",
        transform: back ? "rotateY(180deg)" : undefined,
      }}
    >
      <div
        style={{
          alignSelf: "flex-start",
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "12px 26px 12px 18px",
          borderRadius: 18,
          background: myth ? C.red : C.green,
          color: myth ? C.text : C.bg,
          fontFamily: MONO,
          fontSize: 42,
          fontWeight: 800,
          letterSpacing: 4,
        }}
      >
        {myth ? <XIcon size={44} /> : <CheckIcon size={44} color={C.bg} />}
        {myth ? "MYTH" : "FACT"}
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", fontFamily, fontSize: size, fontWeight: 800, lineHeight: 1.14, letterSpacing: -1, color: myth ? C.muted : C.text }}>{text}</div>
    </div>
  );
};

// A card that states the myth, then flips over to the fact.
export const MythFact: React.FC<z.infer<typeof mythFactSchema>> = ({ myth, fact, flipAt, source }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const enter = ramp(frame, 0, 10, EASE_OUT);
  const flipFrom = Math.round(flipAt * fps);
  const p = ramp(frame, flipFrom, 16, FLIP);
  const lift = 1 - 0.07 * Math.sin(Math.PI * p);
  const top = ZONE.top + (ZONE.bottom - ZONE.top - CARD_H) / 2 - 20;
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, opacity: enter * (1 - exit), transform: `translateY(${(1 - enter) * 40 - exit * 20}px)` }}>
        <div style={{ position: "absolute", left: (1080 - CARD_W) / 2, top, width: CARD_W, height: CARD_H, perspective: 2600 }}>
          <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: `scale(${lift}) rotateY(${180 * p}deg)` }}>
            <Face kind="myth" text={myth} />
            <Face kind="fact" text={fact} back />
          </div>
        </div>
        {source ? (
          <div style={{ position: "absolute", left: ZONE.left, top: top + CARD_H + 40, fontFamily: MONO, fontSize: 28, fontWeight: 500, color: C.accentLight, opacity: ramp(frame, flipFrom + 16, 8) }}>{source}</div>
        ) : null}
      </div>
    </Scene>
  );
};
