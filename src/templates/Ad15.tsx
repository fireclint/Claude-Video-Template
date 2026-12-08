import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Easing, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../shared/anim";
import { C, CHANNEL_NAME, FPS, fontFamily } from "../shared/theme";
import { NoExit, Scene, ZONE } from "./kit";
import { CtaButton } from "./overlays/CtaButton";
import { StatReveal, statRevealSchema } from "./overlays/StatReveal";
import { Comparison, comparisonSchema } from "./scenes/Comparison";
import { Headline, headlineSchema } from "./scenes/Headline";
import { Offer, offerSchema } from "./scenes/Offer";

const seconds = z.number();

export const ad15Schema = z.object({
  sfx: z.boolean(),
  // 1. The hook, on screen from frame 0: the problem or the payoff.
  hook: headlineSchema.extend({ seconds }),
  // 2. The problem next to the fix.
  compare: comparisonSchema.extend({ seconds }),
  // 3. Proof: a number you can stand behind, with its source.
  proof: statRevealSchema.omit({ bg: true, y: true }).extend({ seconds }),
  // 4. The offer.
  offer: offerSchema.extend({ seconds }),
  // 5. The ask: your name (theme.ts) and the button.
  end: z.object({ seconds, cta: z.string(), sub: z.string().optional() }),
});

export type Ad15Props = z.infer<typeof ad15Schema>;

// Frames each swipe to the next scene takes.
const SLIDE = 10;
const SWIPE = Easing.inOut(Easing.cubic);

const totalSeconds = (p: Ad15Props) => p.hook.seconds + p.compare.seconds + p.proof.seconds + p.offer.seconds + p.end.seconds;

// The ad is as long as its scenes add up to, so changing a scene's seconds in Studio changes the length.
export const calcAd15: CalculateMetadataFunction<Ad15Props> = ({ props }) => ({
  durationInFrames: Math.round(totalSeconds(props) * FPS),
});

// A swipe up to the next scene, the way the next Short scrolls in: the old scene leaves the top as the
// new one rises in under it, with an accent seam between them. The scenes skip their own fade-outs here,
// so the last one holds solid to the final frame.
const Swipe: React.FC<{ enter: boolean; leave: boolean; children: React.ReactNode }> = ({ enter, leave, children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const pin = enter ? ramp(frame, 0, SLIDE, SWIPE) : 1;
  const pout = leave ? ramp(frame, durationInFrames - SLIDE, SLIDE, SWIPE) : 0;
  const y = (1 - pin) * 1920 - pout * 1920;
  return (
    <AbsoluteFill style={{ transform: y ? `translateY(${y}px)` : undefined }}>
      <NoExit>{children}</NoExit>
      {pin < 1 ? <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 14, background: C.accent }} /> : null}
    </AbsoluteFill>
  );
};

const EndScene: React.FC<{ cta: string; sub?: string }> = ({ cta, sub }) => {
  const frame = useCurrentFrame();
  const name = ramp(frame, 2, 9, EASE_OUT);
  const rule = ramp(frame, 8, 8, EASE_OUT);
  return (
    <Scene>
      <div
        style={{
          position: "absolute",
          left: ZONE.left,
          width: ZONE.width,
          top: ZONE.top + 170,
          textAlign: "center",
          fontFamily,
          fontSize: 124,
          fontWeight: 900,
          letterSpacing: -4,
          lineHeight: 1,
          opacity: name,
          transform: `translateY(${(1 - name) * 30}px)`,
        }}
      >
        {CHANNEL_NAME}
      </div>
      <div style={{ position: "absolute", left: 540 - 90, top: ZONE.top + 320, width: 180 * rule, height: 12, borderRadius: 6, background: C.accent }} />
      <CtaButton bg="transparent" label={cta} sub={sub} y={ZONE.top + 690} pressAt={1.1} />
    </Scene>
  );
};

// A complete 15-second ad with no footage: hook → old way vs new way → proof → offer → call to action,
// each scene swiping up into the next.
// Every word and number is a prop (edit them in Studio's right-hand panel), and each scene's `seconds`
// sets its length. Built from the same templates you can use one at a time.
export const Ad15: React.FC<Ad15Props> = ({ sfx, hook, compare, proof, offer, end }) => {
  const { fps } = useVideoConfig();
  const { seconds: hookS, ...hookProps } = hook;
  const { seconds: compareS, ...compareProps } = compare;
  const { seconds: proofS, ...proofProps } = proof;
  const { seconds: offerS, ...offerProps } = offer;
  const { seconds: endS, ...endProps } = end;

  const scenes = [
    { name: "1 Hook", seconds: hookS, el: <Headline {...hookProps} /> },
    { name: "2 Compare", seconds: compareS, el: <Comparison {...compareProps} /> },
    {
      name: "3 Proof",
      seconds: proofS,
      el: (
        <Scene>
          <StatReveal bg="transparent" {...proofProps} y={ZONE.top + 420} />
        </Scene>
      ),
    },
    { name: "4 Offer", seconds: offerS, el: <Offer {...offerProps} /> },
    { name: "5 Ask", seconds: endS, el: <EndScene {...endProps} /> },
  ];

  let t = 0;
  const placed = scenes.map((s) => {
    const from = Math.round(t * fps);
    t += s.seconds;
    return { ...s, from, to: Math.round(t * fps) };
  });
  const offerFrom = placed[3].from;

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      {placed.map((s, i) => (
        <Sequence key={s.name} name={s.name} from={s.from} durationInFrames={s.to - s.from + (i < placed.length - 1 ? SLIDE : 0)}>
          <Swipe enter={i > 0} leave={i < placed.length - 1}>
            {s.el}
          </Swipe>
        </Sequence>
      ))}
      {sfx ? (
        <>
          {placed.slice(1).map((s) => (
            <Sequence key={`whoosh ${s.name}`} name="sfx whoosh" from={Math.max(0, s.from - 2)} layout="none">
              <Audio src={staticFile("sfx/whoosh.wav")} volume={0.3} />
            </Sequence>
          ))}
          <Sequence name="sfx ding" from={offerFrom + Math.round(0.7 * fps) + 3} layout="none">
            <Audio src={staticFile("sfx/ding.wav")} volume={0.28} />
          </Sequence>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
