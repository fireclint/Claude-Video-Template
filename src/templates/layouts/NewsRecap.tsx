import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { Layout, PanelSlide, SPLIT, SplitPanel, SplitShift } from "../../shared/layout";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { emphasis } from "../kit";
import { FaceVideo, Hook, Shot, captionWords, faceSchema, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// "This week in…": each story fills the panel above you as a card (its number, headline, a picture or
// clip, and up to three points that tick in as you say them), then a recap lists every headline.

export const newsRecapSchema = z.object({
  sfx: z.boolean(),
  face: faceSchema,
  hook: hookSchema,
  // The small line over every story: "This week in AI", "Monday's news". Empty = none.
  kicker: z.string(),
  // Each story from `at` (seconds) until the next: its headline (*word* = accent), a short `tag`, a picture
  // or clip in public/ (empty = a stand-in; a clip plays from its start), and points on their cues.
  stories: z
    .array(
      z.object({
        at: z.number().min(0),
        title: z.string(),
        tag: z.string(),
        src: z.string(),
        points: z.array(z.object({ at: z.number().min(0), text: z.string() })).max(3),
      }),
    )
    .min(1)
    .max(8),
  // From `at`, every headline in a numbered list under `title` ("In short"). Empty title = no recap.
  recap: z.object({ title: z.string(), at: z.number().min(0) }),
  // How far you slide down under the panel, in pixels.
  shift: z.number().min(0).max(1200),
  look: captionLookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in face.
  captions: z.string(),
  seconds: z.number().min(0),
  measured: z.object({ face: measuredFile.nullable(), pictures: z.array(measuredFile.nullable()), captions: captionWords }).optional(),
});

export type NewsRecapProps = z.infer<typeof newsRecapSchema>;

export const calcNewsRecap: CalculateMetadataFunction<NewsRecapProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, captions, ...pictures] = await Promise.all([
    probe(props.face.src || starterFootage.src),
    loadCaptions(props.captions, standIn),
    ...props.stories.map((s) => probe(s.src)),
  ]);
  const seconds = props.seconds > 0 ? props.seconds : face?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, pictures, captions } } };
};

const LEFT = 50;
const RIGHT = WIDTH - 50;
// Frames a card takes to slide in, and to slide out before the next.
const IN = 10;
const OUT = 8;
// The picture's box, under the headline.
const PIC = { top: SPLIT.top + 196, w: 400 };
const PIC_H = SPLIT.bottom - PIC.top;
// The progress bar across the top, one segment per story.
const BAR_TOP = SAFE_TOP + 22;

type Story = NewsRecapProps["stories"][number];

const Card: React.FC<{ s: Story; n: number; of: number; until: number; kicker: string; pic: React.ReactNode }> = ({ s, n, of, until, kicker, pic }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const from = Math.round(s.at * fps);
  const end = until === Infinity ? Infinity : Math.round(until * fps);
  if (frame < from || frame >= end) return null;
  const a = ramp(frame, from, IN, EASE_OUT);
  const out = end === Infinity ? 0 : ramp(frame, end - OUT, OUT, EASE_IN);
  const len = end === Infinity ? 6 * fps : end - from;
  const push = 1 + 0.06 * interpolate(frame, [from, from + len], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: Math.min(1, a * 2) * (1 - out), transform: `translateX(${(1 - a) * 260 - out * 220}px)` }}>
      {/* Kicker, tag and count */}
      <div style={{ position: "absolute", left: LEFT, right: WIDTH - RIGHT, top: SPLIT.top, height: 44, display: "flex", alignItems: "center", gap: 18, fontFamily: MONO, fontSize: 28, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase" }}>
        {kicker ? <div style={{ color: C.accentLight, whiteSpace: "nowrap" }}>{kicker}</div> : null}
        {s.tag ? (
          <div style={{ padding: "4px 14px", borderRadius: 10, background: C.accent, color: C.text, fontSize: 24, letterSpacing: 2, whiteSpace: "nowrap", transform: `scale(${ramp(frame, from + 4, 8, OVERSHOOT)})` }}>
            {s.tag}
          </div>
        ) : null}
        <div style={{ flex: 1 }} />
        <div style={{ color: C.muted, whiteSpace: "nowrap" }}>
          <span style={{ color: C.text }}>{String(n).padStart(2, "0")}</span>/{String(of).padStart(2, "0")}
        </div>
      </div>
      {/* Headline */}
      <div style={{ position: "absolute", left: LEFT, right: WIDTH - RIGHT, top: SPLIT.top + 58, height: 128, display: "flex", alignItems: "flex-start", fontSize: s.title.length > 40 ? 50 : 58, fontWeight: 800, letterSpacing: -1, lineHeight: 1.08 }}>
        <div>{emphasis(s.title)}</div>
      </div>
      {/* Picture */}
      <div style={{ position: "absolute", left: LEFT, top: PIC.top, width: PIC.w, height: PIC_H, borderRadius: 24, overflow: "hidden", background: C.card }}>
        <div style={{ position: "absolute", inset: 0, transform: `scale(${push})` }}>{pic}</div>
      </div>
      {/* Points */}
      {s.points.map((pt, i) => {
        const f = Math.max(from + IN, Math.round(pt.at * fps));
        if (frame < f) return null;
        const p = ramp(frame, f, 8, EASE_OUT);
        const tick = ramp(frame, f, 8, OVERSHOOT);
        const rowH = PIC_H / 3;
        return (
          <div key={i} style={{ position: "absolute", left: LEFT + PIC.w + 34, right: WIDTH - RIGHT, top: PIC.top + i * rowH, height: rowH, display: "flex", alignItems: "center", gap: 20, opacity: p, transform: `translateX(${(1 - p) * 40}px)` }}>
            <div style={{ width: 20, height: 20, borderRadius: 5, flexShrink: 0, background: C.accent, transform: `scale(${tick}) rotate(${(1 - tick) * 90}deg)` }} />
            <div style={{ fontSize: pt.text.length > 30 ? 34 : 38, fontWeight: 700, lineHeight: 1.15 }}>{emphasis(pt.text)}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const Recap: React.FC<{ title: string; at: number; stories: Story[] }> = ({ title, at, stories }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const from = Math.round(at * fps);
  if (!title || frame < from) return null;
  const head = ramp(frame, from, IN, EASE_OUT);
  const listTop = SPLIT.top + 96;
  const rowH = Math.min(84, (SPLIT.bottom - listTop) / stories.length);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: LEFT, right: WIDTH - RIGHT, top: SPLIT.top, fontSize: 60, fontWeight: 900, letterSpacing: -1, opacity: head, transform: `translateY(${(1 - head) * 30}px)` }}>{emphasis(title)}</div>
      {stories.map((s, i) => {
        const f = from + 6 + i * 4;
        const p = ramp(frame, f, 8, EASE_OUT);
        const badge = ramp(frame, f, 9, OVERSHOOT);
        return (
          <div key={i} style={{ position: "absolute", left: LEFT, right: WIDTH - RIGHT, top: listTop + i * rowH, height: rowH - 12, display: "flex", alignItems: "center", gap: 22, borderBottom: `2px solid ${C.line}`, opacity: p, transform: `translateX(${(1 - p) * 60}px)` }}>
            <div style={{ width: rowH - 30, height: rowH - 30, borderRadius: 12, flexShrink: 0, background: C.accent, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: (rowH - 30) * 0.5, fontWeight: 700, transform: `scale(${badge})` }}>
              {i + 1}
            </div>
            <div style={{ flex: 1, minWidth: 0, fontSize: Math.min(40, rowH * 0.5), fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.title.replace(/\*/g, "")}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// One segment per story along the top, filling while that story is up.
const Progress: React.FC<{ stories: Story[]; recapAt: number; from: number }> = ({ stories, recapAt, from }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const n = stories.length;
  const gap = 10;
  const w = (RIGHT - LEFT - gap * (n - 1)) / n;
  const show = ramp(frame, Math.round(from * fps), IN, EASE_OUT);
  return (
    <div style={{ position: "absolute", left: LEFT, top: BAR_TOP, width: RIGHT - LEFT, height: 8, opacity: show }}>
      {stories.map((s, i) => {
        const a = Math.round(s.at * fps);
        const b = Math.round((stories[i + 1]?.at ?? (recapAt || durationInFrames / fps)) * fps);
        const fill = interpolate(frame, [a, Math.max(a + 1, b)], [0, 1], clamp);
        return (
          <div key={i} style={{ position: "absolute", left: i * (w + gap), top: 0, width: w, height: 8, borderRadius: 4, background: C.line, overflow: "hidden" }}>
            <div style={{ width: "100%", height: "100%", background: C.accent, transform: `scaleX(${fill})`, transformOrigin: "left center" }} />
          </div>
        );
      })}
    </div>
  );
};

export const NewsRecap: React.FC<NewsRecapProps> = (p) => {
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  const firstAt = p.stories[0]?.at ?? 0;
  const layout: Layout = [
    { at: 0, mode: "face" },
    { at: p.hook.text ? Math.min(p.hook.seconds, firstAt) : 0, mode: "split", instant: !p.hook.text },
  ];
  const recapAt = p.recap.title ? p.recap.at : 0;
  // Each story stays up until the next one (or the recap) starts.
  const until = (i: number) => p.stories[i + 1]?.at ?? (recapAt || Infinity);
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <SplitShift layout={layout} shift={p.shift}>
        <FaceVideo src={p.face.src || starterFootage.src} file={m?.face ?? fallback} w={WIDTH} h={HEIGHT} focusY={p.face.focusY} zoom={p.face.zoom} />
      </SplitShift>
      <SplitPanel layout={layout} />
      <PanelSlide layout={layout}>
        <Progress stories={p.stories} recapAt={recapAt} from={firstAt} />
        {p.stories.map((s, i) => (
          <Card
            key={i}
            s={s}
            n={i + 1}
            of={p.stories.length}
            until={until(i)}
            kicker={p.kicker}
            pic={
              <Sequence from={Math.round(s.at * fps)} layout="none">
                <Shot src={s.src} file={m?.pictures[i] ?? null} w={PIC.w} h={PIC_H} i={i} live kind="story" />
              </Sequence>
            }
          />
        ))}
        <Recap title={p.recap.title} at={p.recap.at} stories={p.stories} />
      </PanelSlide>
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []} top={SPLIT.captionTop} /> : null}
      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={1250} scrim={HEIGHT} />
      {p.sfx ? (
        <>
          {p.stories.map((s, i) => (
            <Sequence key={`w${i}`} name="sfx whoosh" from={Math.max(0, Math.round(s.at * fps) - 2)} layout="none">
              <Audio src={staticFile("sfx/whoosh.wav")} volume={0.2} />
            </Sequence>
          ))}
          {p.stories.flatMap((s, i) =>
            s.points.map((pt, j) => (
              <Sequence key={`p${i}-${j}`} name="sfx pop" from={Math.max(Math.round(s.at * fps) + IN, Math.round(pt.at * fps))} layout="none">
                <Audio src={staticFile("sfx/pop.wav")} volume={0.18} />
              </Sequence>
            )),
          )}
          {p.recap.title ? (
            <Sequence name="sfx ding" from={Math.round(p.recap.at * fps)} layout="none">
              <Audio src={staticFile("sfx/ding.wav")} volume={0.22} />
            </Sequence>
          ) : null}
        </>
      ) : null}
    </AbsoluteFill>
  );
};
