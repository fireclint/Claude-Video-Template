import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Easing, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, clamp, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import { Hook, Shot, captionWords, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// A wall of your pictures and clips. On each cue the camera dives into one until it fills the frame
// (a clip plays from its start), holds, then pulls back out to the wall. For "my work", a product
// range, a portfolio, or a month of posts.

export const gridDiveSchema = z.object({
  sfx: z.boolean(),
  // Pictures or clips in public/, in grid order, each with a short label shown while it's full screen.
  // Empty src = a stand-in. Vertical ones fill best: each tile is 9:16.
  items: z.array(z.object({ src: z.string(), label: z.string() })).min(1),
  columns: z.number().int().min(2).max(4),
  // When the camera dives in (seconds), into which item (0 = the first), how long it stays, and whether
  // a clip's own sound plays.
  dives: z.array(z.object({ at: z.number().min(0), item: z.number().int().min(0), seconds: z.number().min(0.8), sound: z.boolean() })),
  // On screen from frame 0, over the wall. *word* = accent box. Empty = none.
  hook: hookSchema,
  // A voiceover in public/ (audio or video). Empty = none. It also sets the length.
  voice: z.string(),
  // A word-timed transcript (.json) of the voiceover in public/. Empty = no captions.
  captions: z.string(),
  look: captionLookSchema,
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = the voiceover's length, or a moment after the last dive.
  seconds: z.number().min(0),
  measured: z.object({ voice: measuredFile.nullable(), items: z.array(measuredFile.nullable()), captions: captionWords }).optional(),
});

export type GridDiveProps = z.infer<typeof gridDiveSchema>;

export const calcGridDive: CalculateMetadataFunction<GridDiveProps> = async ({ props }) => {
  const [voice, captions, ...items] = await Promise.all([probe(props.voice), loadCaptions(props.captions, false), ...props.items.map((c) => probe(c.src))]);
  const lastEnd = Math.max(0, ...props.dives.map((d) => d.at + d.seconds));
  const seconds = props.seconds > 0 ? props.seconds : voice?.seconds || Math.max(5, lastEnd + 1.5);
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { voice, items, captions } } };
};

const MARGIN = 26;
const GAP = 18;
const RADIUS = 22;
// Frames the camera takes to dive in and to pull back out.
const IN = 16;
const OUT = 14;
const MOVE = Easing.inOut(Easing.cubic);

// Where every tile sits on the wall, and how the wall fits the frame at rest.
const wallOf = (n: number, cols: number) => {
  const w = (WIDTH - MARGIN * 2 - GAP * (cols - 1)) / cols;
  const h = (w * 16) / 9;
  const rows = Math.ceil(n / cols);
  const wallH = rows * h + (rows - 1) * GAP;
  const scale = Math.min(1, (HEIGHT - MARGIN * 2) / wallH);
  const top = (HEIGHT - wallH * scale) / 2;
  const tiles = Array.from({ length: n }, (_, i) => ({ x: MARGIN + (i % cols) * (w + GAP), y: Math.floor(i / cols) * (h + GAP), w, h }));
  return { tiles, scale, top, left: (WIDTH - WIDTH * scale) / 2 };
};

export const GridDive: React.FC<GridDiveProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wall = wallOf(p.items.length, p.columns);
  // How far into a dive the camera is (0 = the whole wall, 1 = one tile filling the frame), and which tile.
  let depth = 0;
  let target = -1;
  for (const d of p.dives) {
    const f = frame - Math.round(d.at * fps);
    const len = Math.round(d.seconds * fps);
    const a = interpolate(f, [0, IN], [0, 1], { ...clamp, easing: MOVE }) * (1 - interpolate(f, [len - OUT, len], [0, 1], { ...clamp, easing: MOVE }));
    if (a > depth) {
      depth = a;
      target = d.item % p.items.length;
    }
  }
  // At rest the wall settles in from a touch closer over the first second and a half.
  const settle = 1 + 0.05 * (1 - ramp(frame, 0, 45, EASE_OUT));
  const rest = { s: wall.scale * settle, x: wall.left - (WIDTH * wall.scale * (settle - 1)) / 2, y: wall.top - (HEIGHT * wall.scale * (settle - 1)) / 2 };
  let transform = `translate(${rest.x}px, ${rest.y}px) scale(${rest.s})`;
  if (target >= 0 && depth > 0) {
    const t = wall.tiles[target];
    const full = WIDTH / t.w;
    // The scale grows evenly (in steps that feel the same), and the tile's centre glides to the frame's.
    const s = rest.s * Math.pow(full / rest.s, depth);
    const cx = t.x + t.w / 2;
    const cy = t.y + t.h / 2;
    const fx = interpolate(depth, [0, 1], [rest.x + cx * rest.s, WIDTH / 2]);
    const fy = interpolate(depth, [0, 1], [rest.y + cy * rest.s, HEIGHT / 2]);
    transform = `translate(${fx - cx * s}px, ${fy - cy * s}px) scale(${s})`;
  }
  const dive = target >= 0 ? p.dives.find((d) => frame >= d.at * fps && frame < (d.at + d.seconds) * fps) : undefined;
  const captions = p.measured?.captions ?? [];
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: WIDTH, height: HEIGHT, transform, transformOrigin: "0 0" }}>
        {wall.tiles.map((t, i) => {
          const live = i === target && depth > 0;
          const d = live ? p.dives.find((dv) => dv.item % p.items.length === i && frame >= dv.at * fps && frame < (dv.at + dv.seconds) * fps) : undefined;
          return (
            <div key={i} style={{ position: "absolute", left: t.x, top: t.y, width: t.w, height: t.h, borderRadius: RADIUS * (live ? 1 - depth : 1), overflow: "hidden", background: C.card, opacity: live ? 1 : 1 - 0.5 * depth }}>
              {d ? (
                // The clip plays from its start each time the camera dives into it.
                <Sequence from={Math.round(d.at * fps)} layout="none">
                  <Shot src={p.items[i].src} file={p.measured?.items[i] ?? null} w={t.w} h={t.h} i={i} live sound={d.sound} kind="item" />
                </Sequence>
              ) : (
                <Shot src={p.items[i].src} file={p.measured?.items[i] ?? null} w={t.w} h={t.h} i={i} kind="item" />
              )}
            </div>
          );
        })}
      </div>

      {dive && p.items[dive.item % p.items.length].label ? (
        <DiveLabel text={p.items[dive.item % p.items.length].label} from={Math.round(dive.at * fps)} len={Math.round(dive.seconds * fps)} />
      ) : null}

      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={1250} scrim={HEIGHT} />
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={[{ from: 0, to: p.hook.seconds }]} top={p.captionTop} /> : null}
      {p.voice ? <Html5Audio src={staticFile(p.voice)} /> : null}
      {p.sfx
        ? p.dives.map((d, i) => (
            <Sequence key={i} name="sfx whoosh" from={Math.max(0, Math.round(d.at * fps) - 2)} layout="none">
              <Audio src={staticFile("sfx/whoosh.wav")} volume={0.22} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};

const DiveLabel: React.FC<{ text: string; from: number; len: number }> = ({ text, from, len }) => {
  const frame = useCurrentFrame() - from;
  const a = ramp(frame, IN - 4, 8, EASE_OUT) * (1 - ramp(frame, len - OUT - 2, 6, EASE_IN));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: SAFE_TOP + 24, display: "flex", justifyContent: "center", opacity: a, transform: `translateY(${(1 - a) * -20}px)` }}>
      <div style={{ padding: "12px 26px", borderRadius: 20, background: C.bg, fontFamily: MONO, fontSize: 40, fontWeight: 700, whiteSpace: "nowrap" }}>{text}</div>
    </div>
  );
};
