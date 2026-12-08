import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import { CheckIcon } from "../../shared/ui";
import starterFootage from "../../starter/data/footage.json";
import { FaceVideo, Hook, captionWords, faceSchema, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// A workout over your footage: the exercise's name, a ring timer counting down each interval (work in
// the accent, rest in green), what's next as the end nears, and a bar of the whole workout across the top.

export const workoutSchema = z.object({
  sfx: z.boolean(),
  footage: faceSchema,
  hook: hookSchema,
  // When the first interval starts, in seconds. The rest follow on one after another.
  start: z.number().min(0),
  intervals: z.array(z.object({ name: z.string(), seconds: z.number().min(0.5), kind: z.enum(["work", "rest"]) })),
  // Above the name: "Round 1 of 3", "Day 4". Empty = none.
  label: z.string(),
  look: captionLookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in footage.
  captions: z.string(),
  captionTop: z.number().min(SAFE_TOP).max(1500),
  seconds: z.number().min(0),
  measured: z.object({ footage: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type WorkoutProps = z.infer<typeof workoutSchema>;

export const calcWorkout: CalculateMetadataFunction<WorkoutProps> = async ({ props }) => {
  const standIn = props.footage.src === "";
  const [footage, captions] = await Promise.all([probe(props.footage.src || starterFootage.src), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : footage?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { footage, captions } } };
};

const R = 96;
const BAR_TOP = SAFE_TOP + 8;

// Where each interval starts and ends, in frames.
const spans = (p: WorkoutProps, fps: number) => {
  let at = p.start;
  return p.intervals.map((iv) => {
    const from = Math.round(at * fps);
    at += iv.seconds;
    return { ...iv, from, to: Math.round(at * fps) };
  });
};

const Board: React.FC<{ p: WorkoutProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spans(p, fps);
  if (!s.length || frame < s[0].from) return null;
  const i = s.findIndex((iv) => frame < iv.to);
  const finished = i < 0;
  const cur = finished ? s[s.length - 1] : s[i];
  const left = finished ? 0 : (cur.to - frame) / fps;
  const shownSecs = Math.ceil(left - 1e-6);
  const rest = cur.kind === "rest";
  const tone = finished ? C.highlight : rest ? C.green : C.accent;
  const enter = ramp(frame, cur.from, 9, OVERSHOOT);
  const next = finished ? null : s[i + 1];
  // "Next" shows during a rest, or in the last 3 seconds of work.
  const showNext = next && (rest || left <= 3);
  const nextIn = next ? ramp(frame, rest ? cur.from + 4 : cur.to - 3 * fps, 8, EASE_OUT) : 0;
  const final3 = !finished && !rest && left <= 3;
  const beat = final3 ? 1 + 0.08 * Math.max(0, 1 - ((frame - (cur.to - shownSecs * fps)) / 6)) : 1;
  const circ = 2 * Math.PI * R;
  const frac = finished ? 0 : (cur.to - frame) / (cur.to - cur.from);
  const totalFrames = s[s.length - 1].to - s[0].from;
  return (
    <>
      {/* The whole workout, interval by interval */}
      <div style={{ position: "absolute", left: 40, right: 40, top: BAR_TOP, height: 12, display: "flex", gap: 6 }}>
        {s.map((iv, k) => {
          const fill = Math.max(0, Math.min(1, (frame - iv.from) / (iv.to - iv.from)));
          return (
            <div key={k} style={{ flex: (iv.to - iv.from) / totalFrames, height: "100%", borderRadius: 6, background: `color-mix(in srgb, ${C.bg} 70%, transparent)`, overflow: "hidden" }}>
              <div style={{ width: `${fill * 100}%`, height: "100%", background: iv.kind === "rest" ? C.green : C.accent }} />
            </div>
          );
        })}
      </div>

      {/* What you're doing */}
      <div style={{ position: "absolute", left: 40, top: BAR_TOP + 44, maxWidth: 680 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ padding: "4px 14px", borderRadius: 10, background: tone, color: rest || finished ? C.bg : C.text, fontFamily: MONO, fontSize: 28, fontWeight: 700, letterSpacing: 2 }}>{finished ? "DONE" : rest ? "REST" : "WORK"}</div>
          {p.label ? <div style={{ padding: "4px 14px", borderRadius: 10, background: C.bg, fontFamily: MONO, fontSize: 28, fontWeight: 700, color: C.text }}>{p.label}</div> : null}
        </div>
        <div
          style={{
            marginTop: 10,
            display: "inline-block",
            padding: "6px 22px 10px",
            borderRadius: 20,
            background: C.bg,
            fontSize: cur.name.length > 12 ? 60 : 76,
            fontWeight: 900,
            letterSpacing: -1.5,
            lineHeight: 1.05,
            opacity: Math.min(1, enter * 2),
            transform: `translateX(${(1 - enter) * -40}px)`,
          }}
        >
          {finished ? "Workout done" : cur.name}
        </div>
        {showNext ? (
          <div style={{ marginTop: 14, display: "flex", opacity: nextIn, transform: `translateY(${(1 - nextIn) * 16}px)` }}>
            <div style={{ padding: "8px 20px", borderRadius: 14, background: C.bg, border: `2px solid ${C.line}`, fontSize: 36, fontWeight: 700 }}>
              <span style={{ fontFamily: MONO, fontSize: 28, color: C.accentLight, marginRight: 12 }}>NEXT</span>
              {next.name}
            </div>
          </div>
        ) : null}
      </div>

      {/* The countdown */}
      <div style={{ position: "absolute", right: 40, top: BAR_TOP + 44, width: R * 2 + 40, height: R * 2 + 40, borderRadius: "50%", background: C.bg, transform: `scale(${beat})` }}>
        <svg width={R * 2 + 40} height={R * 2 + 40} style={{ position: "absolute", inset: 0 }}>
          <circle cx={R + 20} cy={R + 20} r={R} fill="none" stroke={C.line} strokeWidth={16} />
          <circle cx={R + 20} cy={R + 20} r={R} fill="none" stroke={final3 ? C.highlight : tone} strokeWidth={16} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - frac)} transform={`rotate(-90 ${R + 20} ${R + 20})`} />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: finished ? 44 : shownSecs >= 100 ? 64 : 88, fontWeight: 700, fontVariantNumeric: "tabular-nums", color: final3 ? C.highlight : C.text }}>
          {finished ? <CheckIcon size={100} color={C.highlight} stroke={3.4} /> : shownSecs}
        </div>
      </div>
    </>
  );
};

export const Workout: React.FC<WorkoutProps> = (p) => {
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  const s = spans(p, fps);
  // A tick for each of the last three seconds of work.
  const ticks = s.flatMap((iv) => (iv.kind === "work" ? [3, 2, 1].map((k) => iv.to - k * fps).filter((f) => f > iv.from) : []));
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <FaceVideo src={p.footage.src || starterFootage.src} file={m?.footage ?? fallback} w={WIDTH} h={HEIGHT} focusY={p.footage.focusY} zoom={p.footage.zoom} />
      <Board p={p} />
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []} top={p.captionTop} /> : null}
      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={p.captionTop - 30} scrim={HEIGHT} />
      {p.sfx ? (
        <>
          {s.map((iv, i) => (
            <Sequence key={`i${i}`} name={`sfx ${iv.kind}`} from={iv.from} layout="none">
              <Audio src={staticFile(iv.kind === "work" ? "sfx/ding.wav" : "sfx/whoosh.wav")} volume={iv.kind === "work" ? 0.22 : 0.2} />
            </Sequence>
          ))}
          {ticks.map((f, i) => (
            <Sequence key={`t${i}`} name="sfx tick" from={f} layout="none">
              <Audio src={staticFile("sfx/tick.wav")} volume={0.35} />
            </Sequence>
          ))}
        </>
      ) : null}
    </AbsoluteFill>
  );
};
