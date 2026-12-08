import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, EXIT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { SPLIT } from "../../shared/layout";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import { CheckIcon } from "../../shared/ui";
import starterFootage from "../../starter/data/footage.json";
import { FaceVideo, Hook, captionWords, faceSchema, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// Recipes and how-tos over your own footage: a "you'll need" card that ticks each thing off as you name
// it, "Step 2 of 4" at the top as you go, and a timer that runs down fast for anything that takes a while.

export const howToSchema = z.object({
  sfx: z.boolean(),
  // Your footage (hands, kitchen, desk, or you talking). Empty = the stand-in.
  footage: faceSchema,
  hook: hookSchema,
  // The list of what's needed, up from `from` for `seconds`. Each item ticks at `at`, as you name it.
  needs: z.object({
    title: z.string(),
    from: z.number().min(0),
    seconds: z.number().min(0),
    items: z.array(z.object({ text: z.string(), at: z.number().min(0) })),
  }),
  // Each step from its time, in seconds.
  steps: z.array(z.object({ at: z.number().min(0), text: z.string() })),
  // A timer that runs from `minutes` down to zero over `seconds` on screen, then ticks. "Bake", "Rest".
  timers: z.array(z.object({ at: z.number().min(0), label: z.string(), minutes: z.number().min(0), seconds: z.number().min(0.5) })),
  look: captionLookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in footage.
  captions: z.string(),
  captionTop: z.number().min(SAFE_TOP).max(1500),
  seconds: z.number().min(0),
  measured: z.object({ footage: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type HowToProps = z.infer<typeof howToSchema>;

export const calcHowTo: CalculateMetadataFunction<HowToProps> = async ({ props }) => {
  const standIn = props.footage.src === "";
  const [footage, captions] = await Promise.all([probe(props.footage.src || starterFootage.src), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : footage?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { footage, captions } } };
};

const Needs: React.FC<{ needs: HowToProps["needs"] }> = ({ needs }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const from = Math.round(needs.from * fps);
  const end = Math.round((needs.from + needs.seconds) * fps);
  if (!needs.items.length || frame < from || frame >= end) return null;
  const a = ramp(frame, from, 9, EASE_OUT) * (1 - ramp(frame, end - EXIT, EXIT, EASE_IN));
  return (
    <div
      style={{
        position: "absolute",
        // Hugs its words at the top left, so it covers as little of the picture as it can.
        left: 40,
        maxWidth: 640,
        top: SPLIT.top,
        boxSizing: "border-box",
        padding: "30px 40px 34px",
        borderRadius: 28,
        background: C.bg,
        border: `2px solid ${C.line}`,
        opacity: a,
        transform: `translateY(${(1 - a) * -40}px)`,
      }}
    >
      <div style={{ fontFamily: MONO, fontSize: 30, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase", color: C.accentLight, marginBottom: 14 }}>{needs.title}</div>
      {needs.items.map((it, i) => {
        const show = ramp(frame, from + 4 + i * 3, 7, EASE_OUT);
        const tick = ramp(frame, it.at * fps, 7, OVERSHOOT);
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 22, padding: "10px 0", opacity: show, transform: `translateX(${(1 - show) * 30}px)` }}>
            <div style={{ width: 54, height: 54, borderRadius: 14, flexShrink: 0, boxSizing: "border-box", border: `3px solid ${tick > 0 ? C.green : C.line}`, background: tick > 0 ? C.green : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ transform: `scale(${tick})` }}>
                <CheckIcon size={38} color={C.bg} stroke={3.6} />
              </div>
            </div>
            <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: -0.5, color: tick >= 1 ? C.text : `color-mix(in srgb, ${C.text} 80%, ${C.bg})` }}>{it.text}</div>
          </div>
        );
      })}
    </div>
  );
};

const StepBanner: React.FC<{ steps: HowToProps["steps"] }> = ({ steps }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const i = steps.filter((s) => frame >= s.at * fps).length - 1;
  if (i < 0) return null;
  const a = ramp(frame, steps[i].at * fps, 9, EASE_OUT);
  return (
    <div style={{ position: "absolute", left: 40, top: SAFE_TOP + 20, maxWidth: 680, padding: "18px 28px 22px", borderRadius: 24, background: C.bg, border: `2px solid ${C.line}`, opacity: Math.min(1, a * 2), transform: `translateX(${(1 - a) * -60}px)` }}>
      <div style={{ display: "inline-block", padding: "4px 14px", borderRadius: 10, background: C.accent, fontFamily: MONO, fontSize: 28, fontWeight: 700, letterSpacing: 2 }}>
        STEP {i + 1}/{steps.length}
      </div>
      <div style={{ marginTop: 10, fontSize: steps[i].text.length > 26 ? 44 : 52, fontWeight: 800, letterSpacing: -0.8, lineHeight: 1.1 }}>{steps[i].text}</div>
    </div>
  );
};

const R = 104;
const Timer: React.FC<{ timer: HowToProps["timers"][number] }> = ({ timer }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const run = timer.seconds * fps;
  const hold = 1.2 * fps;
  if (frame < 0 || frame >= run + hold) return null;
  const a = ramp(frame, 0, 8, OVERSHOOT) * (1 - ramp(frame, run + hold - EXIT, EXIT, EASE_IN));
  const left = interpolate(frame, [6, run], [1, 0], clamp);
  const total = timer.minutes * 60 * left;
  const done = frame >= run;
  const circ = 2 * Math.PI * R;
  return (
    <div style={{ position: "absolute", right: 40, top: SAFE_TOP + 20, width: 280, display: "flex", flexDirection: "column", alignItems: "center", opacity: Math.min(1, a * 2), transform: `scale(${0.7 + 0.3 * a})` }}>
      <div style={{ position: "relative", width: R * 2 + 36, height: R * 2 + 36, borderRadius: "50%", background: C.bg, border: `2px solid ${C.line}`, boxSizing: "border-box" }}>
        <svg width={R * 2 + 36} height={R * 2 + 36} style={{ position: "absolute", left: -2, top: -2 }}>
          <circle cx={R + 18} cy={R + 18} r={R} fill="none" stroke={C.line} strokeWidth={14} />
          <circle cx={R + 18} cy={R + 18} r={R} fill="none" stroke={done ? C.green : C.accent} strokeWidth={14} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - left)} transform={`rotate(-90 ${R + 18} ${R + 18})`} />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 52, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
          {done ? <CheckIcon size={90} color={C.green} stroke={3.4} /> : `${Math.floor(total / 60)}:${String(Math.floor(total % 60)).padStart(2, "0")}`}
        </div>
      </div>
      <div style={{ marginTop: 12, padding: "6px 20px", borderRadius: 14, background: C.bg, fontSize: 38, fontWeight: 800 }}>{timer.label}</div>
    </div>
  );
};

export const HowTo: React.FC<HowToProps> = (p) => {
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <FaceVideo src={p.footage.src || starterFootage.src} file={m?.footage ?? fallback} w={WIDTH} h={HEIGHT} focusY={p.footage.focusY} zoom={p.footage.zoom} />
      <StepBanner steps={p.steps} />
      <Needs needs={p.needs} />
      {p.timers.map((t, i) => (
        <Sequence key={i} name={`timer ${t.label}`} from={Math.round(t.at * fps)} layout="none">
          <Timer timer={t} />
        </Sequence>
      ))}
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []} top={p.captionTop} /> : null}
      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={p.captionTop - 30} scrim={HEIGHT} />
      {p.sfx ? (
        <>
          {p.needs.items.map((it, i) => (
            <Sequence key={`n${i}`} name="sfx pop" from={Math.round(it.at * fps)} layout="none">
              <Audio src={staticFile("sfx/pop.wav")} volume={0.3} />
            </Sequence>
          ))}
          {p.steps.map((s, i) => (
            <Sequence key={`s${i}`} name="sfx whip" from={Math.max(0, Math.round(s.at * fps) - 1)} layout="none">
              <Audio src={staticFile("sfx/whip.wav")} volume={0.22} />
            </Sequence>
          ))}
          {p.timers.map((t, i) => (
            <Sequence key={`t${i}`} name="sfx ding" from={Math.round((t.at + t.seconds) * fps)} layout="none">
              <Audio src={staticFile("sfx/ding.wav")} volume={0.25} />
            </Sequence>
          ))}
        </>
      ) : null}
    </AbsoluteFill>
  );
};
