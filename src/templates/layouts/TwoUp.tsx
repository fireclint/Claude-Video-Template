import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Loop, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, ramp } from "../../shared/anim";
import { MarkerCaptions } from "../../shared/MarkerCaptions";
import { C, FPS, HEIGHT, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { Box, HoldAtEnd, Hook, Seam, captionWords, cover, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// Two people stacked, one above the other, for podcast and interview clips. Whoever is talking gets
// the accent and the other dims a little. Works with two camera files, or one wide shot of both
// (give both halves the same file and a different focusX).

const who = z.enum(["top", "bottom"]);
type Who = z.infer<typeof who>;

const speaker = z.object({
  // A video in public/. Empty = the starter's stand-in.
  src: z.string(),
  // Their name tag. Empty = none.
  name: z.string(),
  // Where their face is: 0-1 across and down the video. `node scripts/track-face.mjs` tells you.
  focusX: z.number().min(0).max(1),
  focusY: z.number().min(0).max(1),
  // 1 = as filmed. Higher crops in closer (a wide shot of both people needs about 1.6).
  zoom: z.number().min(1).max(3),
});

export const twoUpSchema = z.object({
  top: speaker,
  bottom: speaker,
  // Whose recording's sound plays. With one recording of both people, pick one.
  sound: z.enum(["top", "bottom", "both"]),
  // Where the line between them sits, in pixels down the frame.
  seam: z.number().min(760).max(1160),
  // Who's talking, from when (seconds).
  speakers: z.array(z.object({ at: z.number().min(0), who })),
  // How much the one listening dims: 0 = not at all.
  dim: z.number().min(0).max(0.6),
  hook: hookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in.
  captions: z.string(),
  // Length in seconds. 0 = as long as the top video.
  seconds: z.number().min(0),
  measured: z.object({ top: measuredFile.nullable(), bottom: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type TwoUpProps = z.infer<typeof twoUpSchema>;

export const calcTwoUp: CalculateMetadataFunction<TwoUpProps> = async ({ props }) => {
  const standIn = props.top.src === "";
  const [top, bottom, captions] = await Promise.all([
    probe(props.top.src || starterFootage.src),
    probe(props.bottom.src || starterFootage.src),
    loadCaptions(props.captions, standIn),
  ]);
  const seconds = props.seconds > 0 ? props.seconds : top?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { top, bottom, captions } } };
};

// Who's talking at `frame`, and how far into the switch to them (0-1).
const talking = (speakers: TwoUpProps["speakers"], frame: number, fps: number) => {
  let cur: Who | null = null;
  let since = 0;
  for (const s of speakers) {
    if (frame >= s.at * fps) {
      cur = s.who;
      since = s.at * fps;
    }
  }
  return { cur, a: ramp(frame, since, 6, EASE_OUT) };
};

// Three bars bouncing beside the name of whoever is talking.
const Voice: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 5, height: 30 }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ width: 7, borderRadius: 4, background: C.text, height: 10 + 18 * Math.abs(Math.sin(frame * 0.33 + i * 1.9)) }} />
      ))}
    </div>
  );
};

const Tag: React.FC<{ name: string; on: number; top: number }> = ({ name, on, top }) => (
  <div
    style={{
      position: "absolute",
      left: 40,
      top,
      display: "flex",
      alignItems: "center",
      gap: 16,
      padding: "12px 26px",
      borderRadius: 18,
      background: `color-mix(in srgb, ${C.accent} ${Math.round(on * 100)}%, ${C.bg})`,
      border: `2px solid ${on > 0.5 ? C.accent : C.line}`,
      fontSize: 38,
      fontWeight: 800,
      letterSpacing: -0.4,
    }}
  >
    {on > 0.5 ? <Voice /> : null}
    {name}
  </div>
);

const Half: React.FC<{ p: TwoUpProps["top"]; place: Who; box: Box; file: { seconds: number; width: number; height: number }; muted: boolean; dim: number; lit: number }> = ({
  p,
  place,
  box,
  file,
  muted,
  dim,
  lit,
}) => {
  const { fps } = useVideoConfig();
  const shot = cover(file.width, file.height, box.width, box.height, p.focusY, 0.42, p.zoom, p.focusX);
  const fill: React.CSSProperties = { width: "100%", height: "100%", display: "block" };
  // With no file, the bottom half shows the stand-in mirrored and a few seconds on, so the two differ.
  const standInBottom = !p.src && place === "bottom";
  const skip = Math.round(3 * fps);
  return (
    <div style={{ position: "absolute", ...box, overflow: "hidden" }}>
      <div style={{ position: "absolute", ...shot, transform: standInBottom ? "scaleX(-1)" : undefined }}>
        {standInBottom ? (
          <Loop durationInFrames={Math.max(1, Math.floor(file.seconds * fps) - skip)}>
            <OffthreadVideo src={staticFile(starterFootage.src)} trimBefore={skip} muted style={fill} />
          </Loop>
        ) : (
          <HoldAtEnd end={Math.floor(file.seconds * fps)}>
            <OffthreadVideo src={staticFile(p.src || starterFootage.src)} muted={muted} style={fill} />
          </HoldAtEnd>
        )}
      </div>
      <AbsoluteFill style={{ background: C.bg, opacity: dim }} />
      <AbsoluteFill style={{ boxShadow: `inset 0 0 0 8px ${C.accent}`, opacity: lit }} />
    </div>
  );
};

export const TwoUp: React.FC<TwoUpProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  const seam = p.seam;
  const { cur, a } = talking(p.speakers, frame, fps);
  const on = (w: Who) => (cur === w ? a : cur === null ? 0 : 1 - a);
  const dimOf = (w: Who) => (cur === null ? 0 : p.dim * (1 - on(w)));

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <Half
        p={p.top}
        place="top"
        box={{ left: 0, top: 0, width: WIDTH, height: seam }}
        file={m?.top ?? fallback}
        muted={p.sound === "bottom"}
        dim={dimOf("top")}
        lit={on("top")}
      />
      <Half
        p={p.bottom}
        place="bottom"
        box={{ left: 0, top: seam, width: WIDTH, height: HEIGHT - seam }}
        file={m?.bottom ?? fallback}
        muted={p.sound === "top" || !p.bottom.src}
        dim={dimOf("bottom")}
        lit={on("bottom")}
      />
      <Seam y={seam} />
      {p.top.name ? <Tag name={p.top.name} on={on("top")} top={SAFE_TOP + 16} /> : null}
      {p.bottom.name ? <Tag name={p.bottom.name} on={on("bottom")} top={seam + 90} /> : null}

      <Hook text={p.hook.text} seconds={p.hook.seconds} top={seam - 330} bottom={seam + 330} scrim={HEIGHT} />
      {captions.length ? <MarkerCaptions captions={captions} off={p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []} top={seam - 48} /> : null}
    </AbsoluteFill>
  );
};
