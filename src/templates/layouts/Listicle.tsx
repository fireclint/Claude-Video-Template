import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Kinetic, parseMarkup } from "../../shared/Kinetic";
import { MarkerCaptions } from "../../shared/MarkerCaptions";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { FaceVideo, HookScrim, captionWords, faceSchema, loadCaptions, measuredFile, probe } from "./kit";

// The "top 5" Short: the list's title is big on screen at frame 0, then shrinks into a header that
// stays up, with a progress bar under it, and each item slams in with its number as you get to it.

export const listicleSchema = z.object({
  sfx: z.boolean(),
  face: faceSchema,
  // The list's title. *word* = accent box.
  title: z.string(),
  // When the title shrinks from the middle into the header, in seconds.
  titleSeconds: z.number().min(0.5),
  // Each item, from when you start on it (seconds).
  items: z.array(z.object({ at: z.number().min(0), text: z.string() })),
  // Count down (5, 4 … 1) instead of up.
  countdown: z.boolean(),
  // Where the item card sits, in pixels down the frame.
  itemTop: z.number().min(SAFE_TOP).max(1300),
  captions: z.string(),
  captionTop: z.number().min(SAFE_TOP).max(1500),
  seconds: z.number().min(0),
  measured: z.object({ face: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type ListicleProps = z.infer<typeof listicleSchema>;

export const calcListicle: CalculateMetadataFunction<ListicleProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, captions] = await Promise.all([probe(props.face.src || starterFootage.src), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : face?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, captions } } };
};

const HEADER_TOP = SAFE_TOP + 6;
const MOVE = 12;

const Header: React.FC<{ p: ListicleProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const shrinkAt = Math.round(p.titleSeconds * fps);
  const a = ramp(frame, shrinkAt, MOVE, EASE_OUT);
  const tokens = parseMarkup(p.title);
  const chars = tokens.map((t) => t.text).join(" ").length;
  const big = chars <= 20 ? 116 : chars <= 32 ? 98 : 82;
  const reached = p.items.filter((it) => frame >= it.at * fps).length;
  return (
    <>
      {/* Big, in the middle: landed by frame 0 */}
      {a < 1 ? (
        <div
          style={{
            position: "absolute",
            left: 60,
            right: 60,
            top: SAFE_TOP + 120,
            height: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: 1 - a,
            transform: `translateY(${-300 * a}px) scale(${1 - 0.5 * a})`,
          }}
        >
          <Kinetic text={p.title} fontSize={big} delay={-(tokens.length * 3 + 8)} />
        </div>
      ) : null}
      {/* The header it shrinks into */}
      {a > 0 ? (
        <div
          style={{
            position: "absolute",
            left: 40,
            right: 40,
            top: HEADER_TOP,
            padding: "16px 24px 22px",
            borderRadius: 26,
            background: C.bg,
            border: `2px solid ${C.line}`,
            opacity: a,
            transform: `translateY(${(1 - a) * 80}px) scale(${0.9 + 0.1 * a})`,
          }}
        >
          <Kinetic text={p.title} fontSize={52} delay={-40} />
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            {p.items.map((it, i) => {
              const fill = ramp(frame, it.at * fps, 10, EASE_OUT);
              return (
                <div key={i} style={{ flex: 1, height: 10, borderRadius: 5, background: C.line, overflow: "hidden" }}>
                  <div style={{ width: `${(i < reached ? fill : 0) * 100}%`, height: "100%", background: C.accent }} />
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </>
  );
};

const Item: React.FC<{ p: ListicleProps; i: number }> = ({ p, i }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const it = p.items[i];
  const from = Math.round(it.at * fps);
  // The last item stays up to the end.
  const next = p.items[i + 1] ? Math.round(p.items[i + 1].at * fps) : durationInFrames + 8;
  if (frame < from || frame >= next + 8) return null;
  const pop = ramp(frame, from, 10, OVERSHOOT);
  const out = ramp(frame, next, 8, EASE_IN);
  const n = p.countdown ? p.items.length - i : i + 1;
  return (
    <div
      style={{
        position: "absolute",
        left: 50,
        right: 50,
        top: p.itemTop,
        display: "flex",
        alignItems: "center",
        gap: 26,
        padding: "18px 34px 18px 18px",
        borderRadius: 30,
        background: C.bg,
        border: `3px solid ${C.accent}`,
        opacity: Math.min(1, pop * 2) * (1 - out),
        transform: `translateX(${(1 - pop) * -140 + out * 160}px) rotate(${(1 - pop) * -4}deg)`,
      }}
    >
      <div
        style={{
          width: 120,
          height: 120,
          flexShrink: 0,
          borderRadius: 24,
          background: C.accent,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: MONO,
          fontSize: 72,
          fontWeight: 800,
          transform: `scale(${0.7 + 0.3 * ramp(frame, from + 3, 8, OVERSHOOT)})`,
        }}
      >
        {n}
      </div>
      <div style={{ fontSize: it.text.length > 22 ? 50 : 60, fontWeight: 800, letterSpacing: -0.8, lineHeight: 1.08 }}>{it.text}</div>
    </div>
  );
};

export const Listicle: React.FC<ListicleProps> = (p) => {
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <FaceVideo src={p.face.src || starterFootage.src} file={m?.face ?? fallback} w={WIDTH} h={HEIGHT} focusY={p.face.focusY} zoom={p.face.zoom} />
      <HookScrim seconds={p.titleSeconds + MOVE / fps} bottom={HEIGHT} />
      <Header p={p} />
      {p.items.map((_, i) => (
        <Item key={i} p={p} i={i} />
      ))}
      {captions.length ? <MarkerCaptions captions={captions} off={[{ from: 0, to: p.titleSeconds }]} top={p.captionTop} /> : null}
      {p.sfx
        ? p.items.map((it, i) => (
            <Sequence key={i} name="sfx whip" from={Math.max(0, Math.round(it.at * fps) - 1)} layout="none">
              <Audio src={staticFile("sfx/whip.wav")} volume={0.25} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};
