import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Html5Audio, Sequence, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, ramp } from "../../shared/anim";
import { MARKER } from "../../shared/ink";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import { PhotoStandIn } from "./PhotoStandIn";
import { FileShape, Hook, Media, cover, hookSchema, measuredFile, probe, pushStyle } from "./kit";

// A photo dump or recap: your pictures (and short clips) cut to the beat, either landing on a pile
// as prints with a handwritten caption, or filling the frame one after another.

export const photoDumpSchema = z.object({
  sfx: z.boolean(),
  // Pictures or short clips in public/, in order, each with an optional caption. Empty src = a stand-in.
  photos: z.array(z.object({ src: z.string(), caption: z.string() })),
  // stack: prints land on a pile. full: each one fills the frame.
  style: z.enum(["stack", "full"]),
  // When each photo comes in, in seconds: the song's beats. Empty = one every `every` seconds.
  beats: z.array(z.number().min(0)),
  every: z.number().min(0.15).max(5),
  // On screen from frame 0, over the first photos: "March in 30 seconds". *word* = accent box. Empty = none.
  hook: hookSchema,
  // "3 / 12" in the corner.
  counter: z.boolean(),
  // A song or voiceover in public/. Empty = none. Check you have the rights to any song.
  music: z.string(),
  // Length in seconds. 0 = the song's length, or until a moment after the last photo.
  seconds: z.number().min(0),
  measured: z.object({ music: measuredFile.nullable(), photos: z.array(measuredFile.nullable()) }).optional(),
});

export type PhotoDumpProps = z.infer<typeof photoDumpSchema>;

// When photo i comes in: on its beat, or carrying on at `every` after the beats run out.
const startOf = (p: Pick<PhotoDumpProps, "beats" | "every">, i: number) => {
  if (i < p.beats.length) return p.beats[i];
  const last = p.beats.length ? p.beats[p.beats.length - 1] : -p.every;
  return last + (i - p.beats.length + 1) * p.every;
};

export const calcPhotoDump: CalculateMetadataFunction<PhotoDumpProps> = async ({ props }) => {
  const [music, ...photos] = await Promise.all([probe(props.music), ...props.photos.map((ph) => probe(ph.src))]);
  const lastIn = props.photos.length ? startOf(props, props.photos.length - 1) : 0;
  const seconds = props.seconds > 0 ? props.seconds : music?.seconds || lastIn + Math.max(1.5, props.every);
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { music, photos } } };
};

const PRINT = { w: 740, border: 24, foot: 104 };
const PHOTO = { w: PRINT.w - PRINT.border * 2, h: Math.round((PRINT.w - PRINT.border * 2) * 1.25) };
const PRINT_H = PRINT.border + PHOTO.h + PRINT.foot;
const PRINT_TOP = SAFE_TOP + 10;

// A picture or clip covering w×h, or its stand-in.
const Shot: React.FC<{ src: string; file: FileShape | null; w: number; h: number; i: number }> = ({ src, file, w, h, i }) => {
  if (!src || !file) return <PhotoStandIn width={w} height={h} variant={i} label={`Stand-in · photo ${i + 1}`} />;
  const box = cover(file.width, file.height, w, h, 0.5, 0.5);
  return (
    <div style={{ position: "absolute", ...box }}>
      <Media src={src} w={box.width} h={box.height} seconds={file.seconds} />
    </div>
  );
};

// One print on the pile. Rendered inside its own Sequence, so frame 0 is when it lands.
const Print: React.FC<{ p: PhotoDumpProps; i: number; covered: number }> = ({ p, i, covered }) => {
  const frame = useCurrentFrame();
  // The first print is already down on frame 0.
  const drop = i === 0 && startOf(p, 0) <= 0 ? 1 : ramp(frame, 0, 7, EASE_OUT);
  const tilt = (random(`tilt${i}`) - 0.5) * 14;
  const dx = (random(`dx${i}`) - 0.5) * 70;
  const dy = (random(`dy${i}`) - 0.5) * 40;
  const ph = p.photos[i];
  return (
    <div
      style={{
        position: "absolute",
        left: (WIDTH - PRINT.w) / 2 + dx,
        top: PRINT_TOP + dy,
        width: PRINT.w,
        height: PRINT_H,
        boxSizing: "border-box",
        padding: PRINT.border,
        paddingBottom: 0,
        background: C.text,
        borderRadius: 6,
        boxShadow: `0 18px 40px color-mix(in srgb, #000 ${35 + 15 * (1 - covered)}%, transparent)`,
        opacity: Math.min(1, drop * 2),
        transform: `rotate(${tilt + (1 - drop) * 8}deg) scale(${1.3 - 0.3 * drop})`,
        // Older prints sink into the pile.
        filter: covered > 0 ? `brightness(${1 - 0.25 * covered})` : undefined,
      }}
    >
      <div style={{ position: "relative", width: PHOTO.w, height: PHOTO.h, overflow: "hidden", background: C.card }}>
        <Shot src={ph.src} file={p.measured?.photos[i] ?? null} w={PHOTO.w} h={PHOTO.h} i={i} />
      </div>
      {ph.caption ? (
        <div style={{ height: PRINT.foot, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MARKER, fontSize: ph.caption.length > 22 ? 40 : 50, color: C.bg, whiteSpace: "nowrap", overflow: "hidden" }}>
          {ph.caption}
        </div>
      ) : null}
    </div>
  );
};

// One photo filling the frame, pushing in slowly. Frame 0 is when it cuts in.
const Full: React.FC<{ p: PhotoDumpProps; i: number; dur: number }> = ({ p, i, dur }) => {
  const frame = useCurrentFrame();
  const ph = p.photos[i];
  const flash = 1 - ramp(frame, 0, 5, EASE_IN);
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.bg }}>
      <AbsoluteFill style={pushStyle(i % 2 ? "out" : "in", Math.min(1, frame / Math.max(1, dur)))}>
        <Shot src={ph.src} file={p.measured?.photos[i] ?? null} w={WIDTH} h={HEIGHT} i={i} />
      </AbsoluteFill>
      {ph.caption ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1110, display: "flex", justifyContent: "center" }}>
          <div style={{ padding: "12px 28px", borderRadius: 18, background: C.bg, fontSize: 44, fontWeight: 800, letterSpacing: -0.5 }}>{ph.caption}</div>
        </div>
      ) : null}
      <AbsoluteFill style={{ background: C.text, opacity: i === 0 ? 0 : flash * 0.45 }} />
    </AbsoluteFill>
  );
};

export const PhotoDump: React.FC<PhotoDumpProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const starts = p.photos.map((_, i) => Math.round(startOf(p, i) * fps));
  const current = starts.filter((s) => frame >= s).length - 1;
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      {p.photos.map((_, i) => {
        // Only the top few prints of the pile are drawn.
        if (p.style === "stack" && current - i > 3) return null;
        const end = p.style === "full" ? (starts[i + 1] ?? durationInFrames) : durationInFrames;
        if (p.style === "full" && (frame < starts[i] || frame >= end)) return null;
        return (
          <Sequence key={i} name={`photo ${i + 1}`} from={starts[i]} durationInFrames={Math.max(1, end - starts[i])} layout="none">
            {p.style === "stack" ? <Print p={p} i={i} covered={Math.min(1, Math.max(0, current - i) / 3)} /> : <Full p={p} i={i} dur={end - starts[i]} />}
          </Sequence>
        );
      })}

      {p.counter && current >= 0 ? (
        <div style={{ position: "absolute", right: 40, top: SAFE_TOP + 20, padding: "10px 22px", borderRadius: 16, background: C.bg, border: `2px solid ${C.line}`, fontFamily: MONO, fontSize: 32, fontWeight: 700 }}>
          {String(current + 1).padStart(2, "0")} / {String(p.photos.length).padStart(2, "0")}
        </div>
      ) : null}

      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={1250} scrim={HEIGHT} />

      {p.music ? <Html5Audio src={staticFile(p.music)} /> : null}
      {p.sfx
        ? starts.map((s, i) => (
            <Sequence key={i} name="sfx shutter" from={s} layout="none">
              <Audio src={staticFile("sfx/shutter.wav")} volume={0.3} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};
