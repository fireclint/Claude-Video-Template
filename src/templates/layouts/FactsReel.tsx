import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, clamp, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { Kinetic, parseMarkup } from "../../shared/Kinetic";
import { C, FPS, HEIGHT, MONO, SAFE_BOTTOM, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import { emphasis } from "../kit";
import { Shot, captionWords, loadCaptions, measuredFile, probe } from "./kit";

// The facts format ("In one second…", "Every day…"): each fact's number rolls up huge over your picture
// or clip, with a line under it and its source, and a pulse line sweeps across to bring in the next one.
// Only real facts, each with the source it came from.

export const factsReelSchema = z.object({
  sfx: z.boolean(),
  // On screen big from frame 0, then a header over every fact. *word* = accent box.
  title: z.string(),
  // When the title shrinks into the header, in seconds.
  titleSeconds: z.number().min(0.5),
  // Each fact from `at` (seconds): the number it rolls up to (with `decimals`, and a `prefix`/`suffix`
  // such as "$" or " km"), the line under it (*word* = accent), where it's from, and a picture or clip
  // in public/ behind it (empty = a stand-in; a clip plays from its start).
  facts: z
    .array(
      z.object({
        at: z.number().min(0),
        value: z.number(),
        decimals: z.number().int().min(0).max(2),
        prefix: z.string(),
        suffix: z.string(),
        line: z.string(),
        source: z.string(),
        src: z.string(),
      }),
    )
    .min(1)
    .max(12),
  // How much the pictures are darkened under the type: 0 = not at all.
  dim: z.number().min(0).max(0.9),
  // A voiceover in public/ (audio or video). Empty = none. It also sets the length.
  voice: z.string(),
  // A word-timed transcript (.json) of the voiceover in public/. Empty = no captions.
  captions: z.string(),
  look: captionLookSchema,
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = the voiceover's length, or a few seconds after the last fact.
  seconds: z.number().min(0),
  measured: z.object({ voice: measuredFile.nullable(), pictures: z.array(measuredFile.nullable()), captions: captionWords }).optional(),
});

export type FactsReelProps = z.infer<typeof factsReelSchema>;

export const calcFactsReel: CalculateMetadataFunction<FactsReelProps> = async ({ props }) => {
  const [voice, captions, ...pictures] = await Promise.all([probe(props.voice), loadCaptions(props.captions, false), ...props.facts.map((f) => probe(f.src))]);
  const last = Math.max(0, ...props.facts.map((f) => f.at));
  const seconds = props.seconds > 0 ? props.seconds : voice?.seconds || Math.max(5, last + 3.2);
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { voice, pictures, captions } } };
};

type Fact = FactsReelProps["facts"][number];

// Frames the pulse takes to sweep across, and the number takes to roll up.
const SWEEP = 12;
const COUNT = 32;
const MOVE = 12;
const HEADER_TOP = SAFE_TOP + 6;
const PULSE_Y = 1420;
const NUMBER_Y = 900;

const format = (v: number, decimals: number) => {
  const [whole, frac] = Math.abs(v).toFixed(decimals).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (v < 0 ? "-" : "") + (frac ? `${grouped}.${frac}` : grouped);
};

// The heartbeat drawn by the pulse: flat, a small bump, a sharp spike and a slow wave, centred on the frame.
const BEAT: [number, number][] = [
  [0, 0], [400, 0], [430, -22], [460, 0], [490, 18], [520, -170], [552, 96], [578, 0], [640, -34], [700, 0], [WIDTH, 0],
];
const traceTo = (x: number) => {
  const pts: string[] = [];
  for (let i = 0; i < BEAT.length; i++) {
    const [px, py] = BEAT[i];
    if (px <= x) {
      pts.push(`${px},${PULSE_Y + py}`);
      continue;
    }
    const [qx, qy] = BEAT[i - 1];
    const t = (x - qx) / (px - qx);
    pts.push(`${x},${PULSE_Y + qy + (py - qy) * t}`);
    break;
  }
  return pts.join(" ");
};

// One fact: its picture, darkened, and its number, line and source. Revealed by the sweep that brings it in.
const FactLayer: React.FC<{ fact: Fact; i: number; pic: React.ReactNode; dim: number }> = ({ fact, i, pic, dim }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const from = Math.round(fact.at * fps);
  // The first fact is already there, behind the title; each one after it is swept in.
  const head = i === 0 ? 1 : ramp(frame, from, SWEEP, EASE_OUT);
  const push = 1 + 0.08 * interpolate(frame, [from, from + 6 * fps], [0, 1], clamp);
  const roll = ramp(frame, from + 4, COUNT, EASE_OUT);
  const text = format(fact.value * roll, fact.decimals);
  const chars = [...format(fact.value, fact.decimals)].length + [...fact.prefix, ...fact.suffix].length * 0.55;
  const size = Math.min(250, 960 / Math.max(1, chars * 0.64));
  const line = ramp(frame, from + 10, 10, EASE_OUT);
  const src = ramp(frame, from + 16, 8, EASE_OUT);
  // Before its own cue, the first fact's picture sits behind the title, darker.
  const shown = frame >= from;
  return (
    <AbsoluteFill style={{ clipPath: head < 1 ? `inset(0 ${(1 - head) * 100}% 0 0)` : undefined }}>
      <AbsoluteFill style={{ transform: `scale(${push})` }}>{pic}</AbsoluteFill>
      <AbsoluteFill style={{ background: C.bg, opacity: shown ? dim : Math.max(dim, 0.72) }} />
      {shown ? (
        <>
          <div style={{ position: "absolute", left: 40, right: 40, top: NUMBER_Y - size * 0.6, height: size * 1.2, display: "flex", alignItems: "baseline", justifyContent: "center", gap: size * 0.06, whiteSpace: "nowrap" }}>
            {fact.prefix ? <span style={{ fontSize: size * 0.5, fontWeight: 800, color: C.accentLight }}>{fact.prefix}</span> : null}
            <span style={{ fontSize: size, fontWeight: 900, letterSpacing: -size * 0.035, fontVariantNumeric: "tabular-nums", lineHeight: 1.2 }}>{text}</span>
            {fact.suffix ? <span style={{ fontSize: size * 0.42, fontWeight: 800, color: C.accentLight }}>{fact.suffix}</span> : null}
          </div>
          <div style={{ position: "absolute", left: 80, right: 80, top: NUMBER_Y + size * 0.62, textAlign: "center", fontSize: fact.line.length > 34 ? 46 : 54, fontWeight: 700, lineHeight: 1.18, opacity: line, transform: `translateY(${(1 - line) * 24}px)` }}>
            {emphasis(fact.line)}
          </div>
          {fact.source ? (
            <div style={{ position: "absolute", left: 54, top: SAFE_BOTTOM - 70, height: 52, display: "flex", alignItems: "center", padding: "0 18px", borderRadius: 8, background: C.bg, fontFamily: MONO, fontSize: 28, fontWeight: 500, color: C.accentLight, opacity: src }}>
              Source: {fact.source}
            </div>
          ) : null}
        </>
      ) : null}
    </AbsoluteFill>
  );
};

// The sweep between facts: an accent bar crossing the frame, drawing a heartbeat behind it.
const Pulse: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const from = Math.round(at * fps);
  const f = frame - from;
  if (f < 0 || f > SWEEP + 12) return null;
  const head = ramp(frame, from, SWEEP, EASE_OUT);
  const x = head * WIDTH;
  const fade = 1 - ramp(frame, from + SWEEP, 12, EASE_IN);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <polyline points={traceTo(Math.max(1, x))} fill="none" stroke={C.accent} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      {head < 1 ? <div style={{ position: "absolute", left: x - 5, top: 0, width: 10, height: HEIGHT, background: C.accent }} /> : null}
    </AbsoluteFill>
  );
};

const Header: React.FC<{ title: string; titleSeconds: number; facts: Fact[] }> = ({ title, titleSeconds, facts }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!title) return null;
  const shrinkAt = Math.round(titleSeconds * fps);
  const a = ramp(frame, shrinkAt, MOVE, EASE_OUT);
  const tokens = parseMarkup(title);
  const chars = tokens.map((t) => t.text).join(" ").length;
  const big = chars <= 20 ? 116 : chars <= 32 ? 98 : 82;
  const reached = facts.filter((f) => frame >= f.at * fps).length;
  return (
    <>
      {a < 1 ? (
        <div style={{ position: "absolute", left: 60, right: 60, top: SAFE_TOP + 200, height: 700, display: "flex", alignItems: "center", justifyContent: "center", opacity: 1 - a, transform: `translateY(${-360 * a}px) scale(${1 - 0.5 * a})` }}>
          <Kinetic text={title} fontSize={big} delay={-(tokens.length * 3 + 8)} />
        </div>
      ) : null}
      {a > 0 ? (
        <div style={{ position: "absolute", left: 40, right: 40, top: HEADER_TOP, display: "flex", alignItems: "center", gap: 20, padding: "16px 24px", borderRadius: 26, background: C.bg, opacity: a, transform: `translateY(${(1 - a) * 80}px) scale(${0.9 + 0.1 * a})` }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Kinetic text={title} fontSize={46} delay={-40} />
          </div>
          <div style={{ fontFamily: MONO, fontSize: 30, fontWeight: 700, color: C.muted, whiteSpace: "nowrap" }}>
            <span style={{ color: C.text }}>{String(Math.max(1, reached)).padStart(2, "0")}</span>/{String(facts.length).padStart(2, "0")}
          </div>
        </div>
      ) : null}
    </>
  );
};

export const FactsReel: React.FC<FactsReelProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  // Draw the current fact and the one it is sweeping in over, no more.
  let current = 0;
  p.facts.forEach((f, i) => {
    if (frame >= Math.round(f.at * fps)) current = i;
  });
  const sweeping = frame < Math.round(p.facts[current].at * fps) + SWEEP;
  const visible = new Set([current, ...(sweeping && current > 0 ? [current - 1] : [])]);
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text, overflow: "hidden" }}>
      {p.facts.map((f, i) =>
        visible.has(i) ? (
          <FactLayer
            key={i}
            fact={f}
            i={i}
            dim={p.dim}
            pic={
              // The first one shows from frame 0, under the title.
              <Sequence from={i === 0 ? 0 : Math.round(f.at * fps)} layout="none">
                <Shot src={f.src} file={m?.pictures[i] ?? null} w={WIDTH} h={HEIGHT} i={i} live kind="fact" />
              </Sequence>
            }
          />
        ) : null,
      )}
      {p.facts.map((f, i) => (i === 0 ? null : <Pulse key={i} at={f.at} />))}
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={p.title ? [{ from: 0, to: p.titleSeconds }] : []} top={p.captionTop} /> : null}
      <Header title={p.title} titleSeconds={p.titleSeconds} facts={p.facts} />
      {p.voice ? <Html5Audio src={staticFile(p.voice)} /> : null}
      {p.sfx ? (
        <>
          {p.facts.map((f, i) => (
            <Sequence key={`w${i}`} name="sfx whoosh" from={Math.max(0, Math.round(f.at * fps) - 2)} layout="none">
              <Audio src={staticFile("sfx/whoosh.wav")} volume={0.2} />
            </Sequence>
          ))}
          {p.facts.map((f, i) => (
            <Sequence key={`t${i}`} name="sfx tick" from={Math.round(f.at * fps) + 4 + COUNT - 6} layout="none">
              <Audio src={staticFile("sfx/tick.wav")} volume={0.28} />
            </Sequence>
          ))}
        </>
      ) : null}
    </AbsoluteFill>
  );
};
