import { Audio } from "@remotion/media";
import React, { useMemo } from "react";
import { AbsoluteFill, CalculateMetadataFunction, Freeze, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, EXIT, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { Sheet, Stroke, sketchRing } from "../../shared/ink";
import { Kinetic } from "../../shared/Kinetic";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import { joinShadows } from "../../shared/Stage";
import { outline } from "../../shared/ui";
import starterFootage from "../../starter/data/footage.json";
import { Hook, captionWords, cover, faceSchema, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// The freeze frame, for comedy beats: the video stops on a moment, drains of color and punches in,
// with a hand-drawn ring and a label ("Yep. That's me."), then carries on from where it stopped.

export const freezeFrameSchema = z.object({
  sfx: z.boolean(),
  face: faceSchema,
  hook: hookSchema,
  // Each freeze: at `at` seconds into your footage, hold for `seconds`. x and y (0-1 across the frame) are
  // what it zooms into and rings; zoom 1 = no zoom.
  freezes: z.array(
    z.object({
      at: z.number().min(0),
      seconds: z.number().min(0.3),
      label: z.string(),
      sub: z.string(),
      x: z.number().min(0).max(1),
      y: z.number().min(0).max(1),
      zoom: z.number().min(1).max(2.5),
      ring: z.boolean(),
    }),
  ),
  look: captionLookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in face.
  captions: z.string(),
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Where the label sits, in pixels down the frame.
  labelTop: z.number().min(SAFE_TOP).max(1500),
  measured: z.object({ face: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type FreezeFrameProps = z.infer<typeof freezeFrameSchema>;

const sorted = (p: FreezeFrameProps) => [...p.freezes].sort((a, b) => a.at - b.at);

// The transcript moved later by every freeze that comes before each word.
export const shiftByFreezes = <W extends { startMs: number; endMs: number }>(words: W[], freezes: FreezeFrameProps["freezes"]) => {
  const zs = [...freezes].sort((a, b) => a.at - b.at);
  const shiftMs = (ms: number) => ms + zs.filter((z) => z.at * 1000 <= ms).reduce((a, z) => a + z.seconds * 1000, 0);
  return words.map((w) => ({ ...w, startMs: shiftMs(w.startMs), endMs: shiftMs(w.endMs) }));
};

// The video runs as long as the footage plus every freeze.
export const calcFreezeFrame: CalculateMetadataFunction<FreezeFrameProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, captions] = await Promise.all([probe(props.face.src || starterFootage.src), loadCaptions(props.captions, standIn)]);
  const seconds = (face?.seconds || 10) + props.freezes.reduce((a, z) => a + z.seconds, 0);
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, captions } } };
};

// Where each stretch of footage and each freeze lands in the finished video, in frames.
const timeline = (p: FreezeFrameProps, fps: number) => {
  const parts: { kind: "play" | "freeze"; from: number; dur: number; src: number; i: number }[] = [];
  let out = 0;
  let src = 0;
  sorted(p).forEach((z, i) => {
    const at = Math.round(z.at * fps);
    if (at > src) parts.push({ kind: "play", from: out, dur: at - src, src, i });
    out += Math.max(0, at - src);
    src = Math.max(src, at);
    const dur = Math.round(z.seconds * fps);
    parts.push({ kind: "freeze", from: out, dur, src, i });
    out += dur;
  });
  parts.push({ kind: "play", from: out, dur: Infinity, src, i: -1 });
  return parts;
};

// The frozen moment: grey, punched in on the point, flashing white as it stops.
const Frozen: React.FC<{ z: FreezeFrameProps["freezes"][number]; src: string; box: { left: number; top: number; width: number; height: number }; at: number }> = ({ z, src, box, at }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const punch = ramp(frame, 0, 6, EASE_OUT);
  const out = ramp(frame, durationInFrames - 4, 4, EASE_IN);
  const s = 1 + (z.zoom - 1) * punch * (1 - out);
  const grey = punch * (1 - out);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${s})`, transformOrigin: `${z.x * WIDTH}px ${z.y * HEIGHT}px`, filter: `grayscale(${grey}) contrast(${1 + 0.15 * grey}) brightness(${1 - 0.12 * grey})` }}>
        <div style={{ position: "absolute", ...box }}>
          <Freeze frame={0}>
            <OffthreadVideo src={staticFile(src)} trimBefore={at} muted style={{ width: "100%", height: "100%", display: "block" }} />
          </Freeze>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: C.text, opacity: 0.6 * (1 - ramp(frame, 0, 5)) }} />
    </AbsoluteFill>
  );
};

const Label: React.FC<{ z: FreezeFrameProps["freezes"][number]; top: number }> = ({ z, top }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const out = ramp(frame, durationInFrames - EXIT, EXIT, EASE_IN);
  const t = frame / fps;
  const cx = z.x * WIDTH;
  const cy = z.y * HEIGHT;
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      {z.ring ? (
        <Sheet band={[Math.max(0, cy - 420), Math.min(HEIGHT, cy + 420)]}>
          <Stroke d={sketchRing(cx, cy, 260 * z.zoom * 0.8, 300 * z.zoom * 0.8, "freeze")} p={Math.min(1, Math.max(0, (t - 0.15) / 0.35))} color={C.highlight} width={14} />
        </Sheet>
      ) : null}
      <div style={{ position: "absolute", left: 60, right: 60, top, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        {z.label ? <Kinetic text={z.label} fontSize={z.label.length > 22 ? 84 : 104} delay={6} stroke={6} /> : null}
        {z.sub ? (
          <div style={{ fontFamily: MONO, fontSize: 38, fontWeight: 700, color: C.text, textShadow: joinShadows(outline(4)), opacity: ramp(frame, 16, 6), textAlign: "center" }}>{z.sub}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

export const FreezeFrame: React.FC<FreezeFrameProps> = (p) => {
  const { fps } = useVideoConfig();
  const m = p.measured;
  const src = p.face.src || starterFootage.src;
  const file = m?.face ?? { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  const box = cover(file.width, file.height, WIDTH, HEIGHT, p.face.focusY, 0.36, p.face.zoom);
  const parts = timeline(p, fps);
  const zs = sorted(p);
  // The transcript, moved later by every freeze before each word, and off while frozen.
  const { captions, off } = useMemo(() => {
    let before = 0;
    const offs = zs.map((z) => {
      const from = z.at + before;
      before += z.seconds;
      return { from, to: from + z.seconds };
    });
    if (p.hook.text) offs.push({ from: 0, to: p.hook.seconds });
    return { captions: shiftByFreezes(m?.captions ?? [], zs), off: offs };
  }, [m?.captions, zs, p.hook.text, p.hook.seconds]);

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      {parts.map((part, k) =>
        part.kind === "play" ? (
          <Sequence key={k} name="footage" from={part.from} durationInFrames={Number.isFinite(part.dur) ? part.dur : undefined} layout="none">
            <AbsoluteFill>
              <div style={{ position: "absolute", ...box }}>
                <OffthreadVideo src={staticFile(src)} trimBefore={part.src} style={{ width: "100%", height: "100%", display: "block" }} />
              </div>
            </AbsoluteFill>
          </Sequence>
        ) : (
          <Sequence key={k} name={`freeze ${part.i + 1}`} from={part.from} durationInFrames={part.dur} layout="none">
            <Frozen z={zs[part.i]} src={src} box={box} at={part.src} />
            <Label z={zs[part.i]} top={p.labelTop} />
            {p.sfx ? <Audio src={staticFile("sfx/shutter.wav")} volume={0.4} /> : null}
          </Sequence>
        ),
      )}
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={off} top={p.captionTop} /> : null}
      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={p.captionTop - 30} scrim={HEIGHT} />
    </AbsoluteFill>
  );
};
