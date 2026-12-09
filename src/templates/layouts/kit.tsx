import type { Caption } from "@remotion/captions";
import { Audio } from "@remotion/media";
import React from "react";
import { Freeze, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, EXIT, OVERSHOOT, ramp } from "../../shared/anim";
import { Kinetic, parseMarkup } from "../../shared/Kinetic";
import { C, MONO, SAFE_TOP, WIDTH } from "../../shared/theme";
import starterCaptions from "../../starter/data/captions.json";
import { PhotoStandIn } from "./PhotoStandIn";

// Shared pieces for the layouts: the templates that frame the user's own footage. Each layout is a
// finished video that sizes itself to the files it's given (calculateMetadata reads their length and
// shape), with the same hook, steps, zooms, taps and captions.

// ---- Schema pieces

export const point = { x: z.number().min(0).max(1), y: z.number().min(0).max(1) };

export const measuredFile = z.object({ seconds: z.number(), width: z.number(), height: z.number() });
export type Measured = z.infer<typeof measuredFile>;

export const captionWords = z.array(
  z.object({ text: z.string(), startMs: z.number(), endMs: z.number(), timestampMs: z.number().nullable(), confidence: z.number().nullable() }),
);

// You, talking: a video in public/, e.g. "my-video/aroll.mp4". Empty = the starter's stand-in (and its captions).
export const faceSchema = z.object({
  src: z.string(),
  // How far down your footage your face is: 0 = top, 1 = bottom. `node scripts/track-face.mjs` tells you.
  focusY: z.number().min(0).max(1),
  // 1 = as filmed. Higher crops in closer.
  zoom: z.number().min(1).max(3),
});

// On screen from frame 0. *word* = accent box. Empty = no hook.
export const hookSchema = z.object({ text: z.string(), seconds: z.number().min(0) });

// Numbered labels, each from its time in seconds.
export const stepsSchema = z.array(z.object({ at: z.number().min(0), text: z.string() }));
export type Steps = z.infer<typeof stepsSchema>;

// Zoom into part of the picture. x and y run 0-1 across it, so they hold however it's cropped.
export const zoomsSchema = z.array(z.object({ at: z.number().min(0), seconds: z.number().min(0.3), ...point, scale: z.number().min(1).max(3) }));
export type Zooms = z.infer<typeof zoomsSchema>;

// A tap ripple at x and y (0-1 across the picture).
export const tapsSchema = z.array(z.object({ at: z.number().min(0), ...point }));
export type Taps = z.infer<typeof tapsSchema>;

// Scroll a tall picture: at `at` seconds, move over `seconds` until the point `y` (0 = its top, 1 = its
// bottom) is in view, the same way focusY places it.
export const scrollSchema = z.array(z.object({ at: z.number().min(0), y: z.number().min(0).max(1), seconds: z.number().min(0.1) }));
export type Scroll = z.infer<typeof scrollSchema>;

// ---- Reading the files

export const isVideo = (src: string) => /\.(mp4|mov|m4v|webm|mkv)$/i.test(src);

// A video's length and shape, read by the browser. null if it can't open the file (say, an HEVC .mov).
const probeVideo = (src: string) =>
  new Promise<Measured | null>((resolve) => {
    const v = document.createElement("video");
    const done = (r: Measured | null) => {
      clearTimeout(timer);
      v.removeAttribute("src");
      v.load();
      resolve(r);
    };
    const timer = setTimeout(() => done(null), 10000);
    v.preload = "metadata";
    v.muted = true;
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? { seconds: v.duration, width: v.videoWidth, height: v.videoHeight } : null);
    v.onerror = () => done(null);
    v.src = staticFile(src);
  });

// A picture's shape. Its `seconds` is 0: it lasts as long as it's needed.
const probeImage = (src: string) =>
  new Promise<Measured | null>((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(null), 10000);
    img.onload = () => {
      clearTimeout(timer);
      resolve({ seconds: 0, width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = staticFile(src);
  });

export const probe = (src: string) => (src ? (isVideo(src) ? probeVideo(src) : probeImage(src)) : Promise.resolve(null));

// A word-timed transcript in public/ (the format scripts/transcribe.mjs writes). Empty path = none, or the
// starter's own captions when the footage is the starter's stand-in.
export const loadCaptions = async (path: string, standIn: boolean): Promise<Caption[]> => {
  if (!path) return standIn ? starterCaptions : [];
  try {
    const words = await fetch(staticFile(path)).then((r) => r.json());
    return Array.isArray(words) ? words : [];
  } catch {
    return [];
  }
};

// ---- Framing

export type Box = { left: number; top: number; width: number; height: number };

// Scales a w×h picture to cover a box, keeping the point (focusX, focusY) (0-1 across the picture) at
// (0.5, anchor) of the box without ever showing an edge.
export const cover = (w: number, h: number, boxW: number, boxH: number, focusY: number, anchor: number, zoom = 1, focusX = 0.5): Box => {
  const s = Math.max(boxW / w, boxH / h) * zoom;
  const dw = w * s;
  const dh = h * s;
  const left = Math.min(0, Math.max(boxW - dw, boxW / 2 - focusX * dw));
  const top = Math.min(0, Math.max(boxH - dh, boxH * anchor - focusY * dh));
  return { left, top, width: dw, height: dh };
};

// Holds a video on its last frame once it has run out.
export const HoldAtEnd: React.FC<{ end: number; children: React.ReactNode }> = ({ end, children }) => {
  const frame = useCurrentFrame();
  return frame >= end ? <Freeze frame={Math.max(0, end - 1)}>{children}</Freeze> : <>{children}</>;
};

// The zoom at `frame` for a picture placed at `content` inside a bw×bh box: scaled about the target,
// which drifts toward the middle of the box as it zooms, and never so far that an edge shows.
// Goes on a box-sized wrapper around the picture.
export const zoomStyle = (zooms: Zooms, frame: number, fps: number, content: Box, bw: number, bh: number): React.CSSProperties => {
  if (!zooms.length) return {};
  let best = { a: 0, z: zooms[0] };
  for (const z of zooms) {
    const a = Math.min(ramp(frame, z.at * fps, 10, EASE_OUT), 1 - ramp(frame, (z.at + z.seconds) * fps - 9, 9, EASE_IN));
    if (a > best.a) best = { a, z };
  }
  if (best.a <= 0) return {};
  const s = 1 + (best.z.scale - 1) * best.a;
  const px = content.left + best.z.x * content.width;
  const py = content.top + best.z.y * content.height;
  const tx = Math.min(-content.left * s, Math.max(bw - (content.left + content.width) * s, px + (bw / 2 - px) * best.a - px * s));
  const ty = Math.min(-content.top * s, Math.max(bh - (content.top + content.height) * s, py + (bh / 2 - py) * best.a - py * s));
  return { transform: `translate(${tx}px, ${ty}px) scale(${s})`, transformOrigin: "0 0" };
};

// Where a scrolled picture's top edge is at `frame`: it starts with `focusY` in view and moves to each
// scroll point in turn. Pictures no taller than the box don't move.
export const scrollTop = (scroll: Scroll, frame: number, fps: number, h: number, boxH: number, focusY: number) => {
  const slack = Math.max(0, h - boxH);
  let y = focusY;
  for (const s of scroll) {
    y = y + (s.y - y) * ramp(frame, s.at * fps, Math.max(1, s.seconds * fps), EASE_OUT);
  }
  return -slack * y;
};

export const Taps: React.FC<{ taps: Taps; w: number; h: number }> = ({ taps, w, h }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      {taps.map((tap, i) => {
        const f = frame - tap.at * fps;
        if (f < 0 || f > 18) return null;
        const ring = ramp(f, 0, 16, EASE_OUT);
        const dot = ramp(f, 0, 4, OVERSHOOT) * (1 - ramp(f, 10, 8));
        const r = 22 + 60 * ring;
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: "absolute",
                left: tap.x * w - r,
                top: tap.y * h - r,
                width: r * 2,
                height: r * 2,
                borderRadius: r,
                border: `6px solid ${C.accent}`,
                boxSizing: "border-box",
                opacity: 1 - ring,
              }}
            />
            {/* See-through, so what was tapped stays readable under it */}
            <div
              style={{
                position: "absolute",
                left: tap.x * w - 26,
                top: tap.y * h - 26,
                width: 52,
                height: 52,
                borderRadius: 26,
                background: `color-mix(in srgb, ${C.accentLight} 35%, transparent)`,
                border: `4px solid ${C.text}`,
                boxSizing: "border-box",
                transform: `scale(${dot})`,
              }}
            />
          </React.Fragment>
        );
      })}
    </>
  );
};

// A video or a picture from public/, filling w×h. A video plays from `start` seconds at `speed`, and
// holds its last frame if it runs out.
export const Media: React.FC<{
  src: string;
  w: number;
  h: number;
  seconds?: number;
  start?: number;
  speed?: number;
  muted?: boolean;
  transparent?: boolean;
  style?: React.CSSProperties;
}> = ({ src, w, h, seconds = Infinity, start = 0, speed = 1, muted = true, transparent, style }) => {
  const { fps } = useVideoConfig();
  const fill: React.CSSProperties = { width: w, height: h, display: "block", ...style };
  if (!isVideo(src)) return <Img src={staticFile(src)} style={{ ...fill, objectFit: "cover" }} />;
  const end = Number.isFinite(seconds) && seconds > 0 ? Math.floor(((seconds - start) / speed) * fps) : Infinity;
  return (
    <HoldAtEnd end={end}>
      <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(start * fps)} playbackRate={speed} muted={muted} transparent={transparent} style={fill} />
    </HoldAtEnd>
  );
};

// One of the user's pictures or clips covering w×h, or a numbered stand-in when there's no file yet. A clip
// plays (with its sound if `sound`) when `live`, and otherwise holds a still from about a second in.
export const Shot: React.FC<{ src: string; file: FileShape | null; w: number; h: number; i: number; live?: boolean; sound?: boolean; focusY?: number; kind?: string }> = ({
  src,
  file,
  w,
  h,
  i,
  live = false,
  sound = false,
  focusY = 0.4,
  kind = "clip",
}) => {
  const { fps } = useVideoConfig();
  if (!src || !file) return <PhotoStandIn width={w} height={h} variant={i} label={`Stand-in · ${kind} ${i + 1}`} />;
  const box = cover(file.width, file.height, w, h, focusY, focusY);
  const media = <Media src={src} w={box.width} h={box.height} seconds={file.seconds} muted={!sound} />;
  return (
    <div style={{ position: "absolute", ...box }}>
      {live || !isVideo(src) ? media : <Freeze frame={Math.min(fps, Math.max(0, Math.floor(file.seconds * fps) - 1))}>{media}</Freeze>}
    </div>
  );
};

// A picture placed at `content` inside a bw×bh box, with its zooms and taps. `children` draws the
// picture at content size.
export const Zoomed: React.FC<{ content: Box; bw: number; bh: number; zooms: Zooms; taps?: Taps; children: React.ReactNode }> = ({
  content,
  bw,
  bh,
  zooms,
  taps = [],
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: bw, height: bh, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: bw, height: bh, ...zoomStyle(zooms, frame, fps, content, bw, bh) }}>
        <div style={{ position: "absolute", ...content }}>
          {children}
          <Taps taps={taps} w={content.width} h={content.height} />
        </div>
      </div>
    </div>
  );
};

// ---- On top

// The current step's label, popping in at its time.
export const StepLabel: React.FC<{ steps: Steps; top?: number; left?: number }> = ({ steps, top = SAFE_TOP + 14, left = 40 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const i = steps.filter((s) => frame >= s.at * fps).length - 1;
  if (i < 0) return null;
  const pop = ramp(frame, steps[i].at * fps, 8, OVERSHOOT);
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: "10px 26px 10px 10px",
        borderRadius: 20,
        background: C.bg,
        border: `2px solid ${C.line}`,
        fontSize: 40,
        fontWeight: 800,
        letterSpacing: -0.5,
        opacity: ramp(frame, steps[i].at * fps, 3),
        transform: `scale(${0.86 + 0.14 * pop})`,
        transformOrigin: "0% 50%",
      }}
    >
      <div style={{ width: 56, height: 56, borderRadius: 14, background: C.accent, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 34 }}>
        {i + 1}
      </div>
      {steps[i].text}
    </div>
  );
};

// The hook's dimmed backing: drawn under anything that should stay bright through the hook (a cutout).
export const HookScrim: React.FC<{ seconds: number; top?: number; bottom: number }> = ({ seconds, top = 0, bottom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const end = Math.round(seconds * fps);
  if (frame >= end) return null;
  const out = ramp(frame, end - EXIT, EXIT, EASE_IN);
  return <div style={{ position: "absolute", left: 0, right: 0, top, height: bottom - top, background: C.bg, opacity: 0.8 * (1 - out) }} />;
};

// The hook: already landed on frame 0, centred between `top` and `bottom`, and gone at `seconds`.
// `scrim` dims the frame behind it (0 → scrim); pass false when a HookScrim is drawn lower down.
export const Hook: React.FC<{ text: string; seconds: number; top: number; bottom: number; scrim?: number | false }> = ({ text, seconds, top, bottom, scrim = bottom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const end = Math.round(seconds * fps);
  if (!text || frame >= end) return null;
  const out = ramp(frame, end - EXIT, EXIT, EASE_IN);
  const tokens = parseMarkup(text);
  const chars = tokens.map((t) => t.text).join(" ").length;
  const size = chars <= 18 ? 108 : chars <= 30 ? 94 : 80;
  return (
    <>
      {scrim !== false ? <HookScrim seconds={seconds} bottom={scrim} /> : null}
      <div
        style={{
          position: "absolute",
          left: 70,
          right: 70,
          top,
          height: bottom - top,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: 1 - out,
          transform: `translateY(${-30 * out}px)`,
        }}
      >
        <Kinetic text={text} fontSize={size} delay={-(tokens.length * 3 + 8)} />
      </div>
    </>
  );
};

// A whoosh as each zoom starts.
export const ZoomSfx: React.FC<{ zooms: Zooms; on: boolean }> = ({ zooms, on }) => {
  const { fps } = useVideoConfig();
  if (!on) return null;
  return (
    <>
      {zooms.map((z, i) => (
        <Sequence key={i} name="sfx whoosh" from={Math.max(0, Math.round(z.at * fps) - 2)} layout="none">
          <Audio src={staticFile("sfx/whoosh.wav")} volume={0.22} />
        </Sequence>
      ))}
    </>
  );
};

// A thin accent line, e.g. between two halves of the frame.
export const Seam: React.FC<{ y: number }> = ({ y }) => <div style={{ position: "absolute", left: 0, width: WIDTH, top: y - 4, height: 8, background: C.accent }} />;

// ---- Footage

export type FileShape = { seconds: number; width: number; height: number };

// Your face video covering a w×h box: `focusY` (how far down the footage your face is) lands at
// `anchor` of the box's height. `left` overrides where it sits across, for sliding you aside.
export const FaceVideo: React.FC<{
  src: string;
  file: FileShape;
  w: number;
  h: number;
  focusY: number;
  zoom: number;
  anchor?: number;
  left?: number;
  muted?: boolean;
  mirror?: boolean;
}> = ({ src, file, w, h, focusY, zoom, anchor = 0.36, left, muted = false, mirror = false }) => {
  const { fps } = useVideoConfig();
  const box = cover(file.width, file.height, w, h, focusY, anchor, zoom);
  return (
    <div style={{ position: "absolute", ...box, left: left ?? box.left, transform: mirror ? "scaleX(-1)" : undefined }}>
      <HoldAtEnd end={Math.floor(file.seconds * fps)}>
        <OffthreadVideo src={staticFile(src)} muted={muted} style={{ width: "100%", height: "100%", display: "block" }} />
      </HoldAtEnd>
    </div>
  );
};

// A slow push across a picture while it's up (`p` 0→1): in, out, or drifting left or right.
export const pushStyle = (motion: "in" | "out" | "left" | "right" | "none", p: number): React.CSSProperties => {
  const k = 0.12;
  switch (motion) {
    case "in":
      return { transform: `scale(${1 + k * p})` };
    case "out":
      return { transform: `scale(${1 + k * (1 - p)})` };
    case "left":
      return { transform: `scale(${1 + k}) translateX(${(0.5 - p) * k * 100 * 0.8}%)` };
    case "right":
      return { transform: `scale(${1 + k}) translateX(${(p - 0.5) * k * 100 * 0.8}%)` };
    default:
      return {};
  }
};
