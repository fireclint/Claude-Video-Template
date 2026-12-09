import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Easing, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, clamp, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import { Hook, Shot, captionWords, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// An endless zoom through your pictures and clips: each one waits as a small framed window inside the
// one before it, and on its cue the camera zooms through the window until it fills the frame, with its
// label. For a photo dump, "my year", a trip, or how a project grew.

export const zoomThroughSchema = z.object({
  sfx: z.boolean(),
  // Pictures or clips in public/, in order, each with a short label and the moment it fills the frame
  // (seconds; the first is on screen from the start). x/y (0-1) place its window inside the one before.
  // Empty src = a stand-in. Vertical ones fill best: each window is 9:16.
  items: z
    .array(z.object({ src: z.string(), label: z.string(), at: z.number().min(0), x: z.number().min(0).max(1), y: z.number().min(0).max(1) }))
    .min(2)
    .max(12),
  // How big each window is, as a share of the frame's width.
  window: z.number().min(0.2).max(0.5),
  // On screen from frame 0, over the first picture. *word* = accent box. Empty = none.
  hook: hookSchema,
  // A voiceover in public/ (audio or video). Empty = none. It also sets the length.
  voice: z.string(),
  // A word-timed transcript (.json) of the voiceover in public/. Empty = no captions.
  captions: z.string(),
  look: captionLookSchema,
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = the voiceover's length, or a moment after the last zoom.
  seconds: z.number().min(0),
  measured: z.object({ voice: measuredFile.nullable(), items: z.array(measuredFile.nullable()), captions: captionWords }).optional(),
});

export type ZoomThroughProps = z.infer<typeof zoomThroughSchema>;

export const calcZoomThrough: CalculateMetadataFunction<ZoomThroughProps> = async ({ props }) => {
  const [voice, captions, ...items] = await Promise.all([probe(props.voice), loadCaptions(props.captions, false), ...props.items.map((c) => probe(c.src))]);
  const last = Math.max(0, ...props.items.map((i) => i.at));
  const seconds = props.seconds > 0 ? props.seconds : voice?.seconds || Math.max(4, last + 2);
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { voice, items, captions } } };
};

// Frames each zoom takes, ending on the item's cue.
const ZOOM = 24;
const MOVE = Easing.bezier(0.6, 0, 0.25, 1);
// The window's frame and corners on screen while it waits, in pixels.
const BORDER = 12;
const RADIUS = 30;
const MARGIN = 60;

type V = { x: number; y: number };

// Where every item sits in one shared space: item 0 is the frame itself, and each next one is a window
// `win` times smaller inside the one before.
const layoutOf = (items: ZoomThroughProps["items"], win: number) => {
  const pos: V[] = [{ x: 0, y: 0 }];
  const scale = [1];
  for (let j = 1; j < items.length; j++) {
    const w = WIDTH * win;
    const h = HEIGHT * win;
    const ox = Math.min(WIDTH - MARGIN - w, Math.max(MARGIN, items[j].x * WIDTH - w / 2));
    const oy = Math.min(HEIGHT - MARGIN - h, Math.max(MARGIN, items[j].y * HEIGHT - h / 2));
    pos.push({ x: pos[j - 1].x + scale[j - 1] * ox, y: pos[j - 1].y + scale[j - 1] * oy });
    scale.push(scale[j - 1] * win);
  }
  return { pos, scale };
};

export const ZoomThrough: React.FC<ZoomThroughProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = p.items.length;
  const win = p.window;
  const { pos, scale } = layoutOf(p.items, win);
  // How deep the camera is: depth j = item j fills the frame.
  let depth = 0;
  for (let j = 1; j < n; j++) {
    const end = Math.round(p.items[j].at * fps);
    depth += interpolate(frame, [end - ZOOM, end], [0, 1], { ...clamp, easing: MOVE });
  }
  depth = Math.min(n - 1, depth);
  const k = Math.min(n - 1, Math.floor(depth + 1e-6));
  const t = depth - k;
  // The camera: a pure zoom about the point that stays put between item k and item k+1.
  let cam = { x: pos[k].x, y: pos[k].y, s: scale[k] };
  if (k + 1 < n && t > 0) {
    const f = { x: (pos[k + 1].x - win * pos[k].x) / (1 - win), y: (pos[k + 1].y - win * pos[k].y) / (1 - win) };
    const g = Math.pow(win, t);
    cam = { x: f.x - g * (f.x - pos[k].x), y: f.y - g * (f.y - pos[k].y), s: scale[k] * g };
  }
  const captions = p.measured?.captions ?? [];
  const shown = p.items[k];
  // The label of the item that has landed, until the next zoom starts.
  const landed = k === 0 ? Math.round(p.hook.seconds * fps) : Math.round(p.items[k].at * fps);
  const leaves = k + 1 < n ? Math.round(p.items[k + 1].at * fps) - ZOOM : Infinity;
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text, overflow: "hidden" }}>
      {Array.from({ length: Math.min(n, k + 3) - k }, (_, d) => {
        const j = k + d;
        const s = scale[j] / cam.s;
        // How far the window is from filling the frame: 0 = fills it, 1 = waiting one level in.
        const e = Math.min(1, Math.max(0, j - depth));
        const live = j <= k + 1 && frame >= Math.round(p.items[j].at * fps) - ZOOM;
        const from = j === 0 ? 0 : Math.round(p.items[j].at * fps) - ZOOM;
        return (
          <div
            key={j}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: WIDTH,
              height: HEIGHT,
              transform: `translate(${(pos[j].x - cam.x) / cam.s}px, ${(pos[j].y - cam.y) / cam.s}px) scale(${s})`,
              transformOrigin: "0 0",
              borderRadius: (RADIUS * e) / s,
              overflow: "hidden",
              background: C.card,
            }}
          >
            {live ? (
              // A clip plays from the moment the camera starts zooming into it.
              <Sequence from={from} layout="none">
                <Shot src={p.items[j].src} file={p.measured?.items[j] ?? null} w={WIDTH} h={HEIGHT} i={j} live kind="item" />
              </Sequence>
            ) : (
              <Shot src={p.items[j].src} file={p.measured?.items[j] ?? null} w={WIDTH} h={HEIGHT} i={j} kind="item" />
            )}
            {j > 0 ? <div style={{ position: "absolute", inset: 0, borderRadius: (RADIUS * e) / s, border: `${(BORDER * e) / s}px solid ${C.text}`, boxSizing: "border-box" }} /> : null}
          </div>
        );
      })}

      {shown.label ? <ZoomLabel key={k} text={shown.label} count={`${String(k + 1).padStart(2, "0")}/${String(n).padStart(2, "0")}`} from={landed} until={leaves} /> : null}

      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={1250} scrim={HEIGHT} />
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={[{ from: 0, to: p.hook.seconds }]} top={p.captionTop} /> : null}
      {p.voice ? <Html5Audio src={staticFile(p.voice)} /> : null}
      {p.sfx
        ? p.items.slice(1).map((it, i) => (
            <Sequence key={i} name="sfx whoosh" from={Math.max(0, Math.round(it.at * fps) - ZOOM)} layout="none">
              <Audio src={staticFile("sfx/whoosh.wav")} volume={0.22} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};

const ZoomLabel: React.FC<{ text: string; count: string; from: number; until: number }> = ({ text, count, from, until }) => {
  const frame = useCurrentFrame();
  const a = ramp(frame, from, 10, EASE_OUT) * (Number.isFinite(until) ? 1 - ramp(frame, until, 6, EASE_IN) : 1);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: SAFE_TOP + 24, display: "flex", justifyContent: "center", opacity: a > 0 ? 1 : 0, transform: `translateY(${(1 - a) * -30}px) scale(${0.85 + 0.15 * a})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 26px", borderRadius: 20, background: C.bg, whiteSpace: "nowrap" }}>
        <span style={{ fontFamily: MONO, fontSize: 30, fontWeight: 700, color: C.accentLight }}>{count}</span>
        <span style={{ fontFamily, fontSize: 44, fontWeight: 800 }}>{text}</span>
      </div>
    </div>
  );
};
