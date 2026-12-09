import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { emphasis, useExit } from "../kit";

export const opinionSliderSchema = z.object({
  bg: bgSchema,
  // What you're rating: "Pineapple on pizza". *word* = light accent. Empty = none.
  question: z.string(),
  // The two ends of the slider. The face frowns at the left end and grins at the right, so put the
  // bad end on the left: "Overrated" ↔ "Underrated", "Skip" ↔ "Buy".
  left: z.string(),
  right: z.string(),
  // Where the knob starts, 0 (left) to 1 (right).
  from: z.number().min(0).max(1),
  // Where it glides to and when (seconds into the clip), with an optional word over it once it lands:
  // "Kinda mid", "Underrated!". Several stops = changing your mind.
  stops: z.array(z.object({ at: z.number().min(0), value: z.number().min(0).max(1), say: z.string() })).min(1).max(5),
  // Centre of the card, in frame pixels down. The default sits on the chest.
  y: z.number().optional(),
});

const TRACK = 760;
const KNOB = 128;
// Frames the knob takes to glide to a stop.
const GLIDE = 18;
const GLIDE_EASE = Easing.bezier(0.45, 0, 0.2, 1.12);

const mix = (a: string, b: string, t: number) => `color-mix(in srgb, ${b} ${Math.round(Math.min(1, Math.max(0, t)) * 100)}%, ${a})`;

// A slider between two verdicts. On each cue the knob glides to your answer, its face turning from a
// frown (left) to a grin (right), and a word pops up over it.
export const OpinionSlider: React.FC<z.infer<typeof opinionSliderSchema>> = ({ bg, question, left, right, from, stops, y = 1040 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  let value = from;
  let prev = from;
  let current = -1;
  let start = -Infinity;
  stops.forEach((s, k) => {
    const f = Math.round(s.at * fps);
    if (frame >= f) {
      prev = k === 0 ? from : stops[k - 1].value;
      value = interpolate(frame, [f, f + GLIDE], [prev, s.value], { ...clamp, easing: GLIDE_EASE });
      current = k;
      start = f;
    }
  });
  // How fast the knob is moving now, for its lean.
  const moving = current >= 0 && frame < start + GLIDE ? Math.sin(((frame - start) / GLIDE) * Math.PI) * Math.sign(stops[current].value - prev) : 0;
  const v = Math.min(1, Math.max(0, value));
  const knobX = v * TRACK;
  const say = current >= 0 ? stops[current].say : "";
  const pop = current >= 0 ? ramp(frame, start + GLIDE - 4, 10, OVERSHOOT) : 0;
  const enter = ramp(frame, 0, 10, OVERSHOOT);
  // The mouth: -1 = frown, 1 = grin.
  const curve = v * 2 - 1;
  // Red at the left end, amber in the middle, green at the right.
  const face = v < 0.5 ? mix(C.red, C.amber, v * 2) : mix(C.amber, C.green, v * 2 - 1);
  // The word bubble stays inside the card, while its tail points at the knob.
  const half = (say.length * 46 * 0.62 + 52) / 2;
  const bubbleX = Math.min(TRACK + 50 - half, Math.max(half - 50, knobX));
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: Math.min(1, enter * 3) * (1 - exit) }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", transform: `translateY(-50%) translateY(${(1 - enter) * 60}px) scale(${1 - 0.1 * exit})` }}>
          <div style={{ width: TRACK + 160, padding: "34px 0 34px", borderRadius: 36, background: C.bg, display: "flex", flexDirection: "column", alignItems: "center" }}>
            {question ? (
              <div style={{ maxWidth: TRACK + 60, textAlign: "center", fontFamily, fontSize: 60, fontWeight: 800, lineHeight: 1.1, color: C.text, marginBottom: 26 }}>{emphasis(question)}</div>
            ) : null}
            {/* Room above the track for the word bubble */}
            <div style={{ position: "relative", width: TRACK, height: 132 + KNOB + 8 }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 132 + KNOB / 2 - 13, height: 26, borderRadius: 13, background: C.line }} />
              <div style={{ position: "absolute", left: 0, width: knobX, top: 132 + KNOB / 2 - 13, height: 26, borderRadius: 13, background: C.accent }} />
              {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                <div key={t} style={{ position: "absolute", left: t * TRACK - 3, top: 132 + KNOB / 2 + 22, width: 6, height: 16, borderRadius: 3, background: C.line }} />
              ))}
              {say ? (
                <div style={{ position: "absolute", left: knobX, top: 0, width: 0, height: 116, transform: `scale(${pop})`, transformOrigin: "50% 100%" }}>
                  <div style={{ position: "absolute", left: bubbleX - knobX, top: 0, transform: "translateX(-50%)", padding: "12px 26px", borderRadius: 22, background: C.accent, fontFamily, fontSize: 46, fontWeight: 900, color: C.text, whiteSpace: "nowrap" }}>{say}</div>
                  <div style={{ position: "absolute", left: -16, top: 79, width: 0, height: 0, borderLeft: "16px solid transparent", borderRight: "16px solid transparent", borderTop: `16px solid ${C.accent}` }} />
                </div>
              ) : null}
              <div style={{ position: "absolute", left: knobX - KNOB / 2, top: 132, width: KNOB, height: KNOB, transform: `rotate(${moving * 14}deg)` }}>
                <svg width={KNOB} height={KNOB} viewBox="-50 -50 100 100">
                  <circle r={46} fill={face} stroke={C.text} strokeWidth={6} />
                  <circle cx={-15} cy={-10} r={6} fill={C.bg} />
                  <circle cx={15} cy={-10} r={6} fill={C.bg} />
                  <path d={`M -20 ${16 - curve * 4} Q 0 ${16 + curve * 18} 20 ${16 - curve * 4}`} stroke={C.bg} strokeWidth={7} strokeLinecap="round" fill="none" />
                </svg>
              </div>
            </div>
            <div style={{ width: TRACK + 40, display: "flex", justifyContent: "space-between", marginTop: 6, fontFamily: MONO, fontSize: 32, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" }}>
              <span style={{ color: mix(C.muted, C.text, 1 - v * 2) }}>{left}</span>
              <span style={{ color: mix(C.muted, C.text, v * 2 - 1) }}>{right}</span>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
