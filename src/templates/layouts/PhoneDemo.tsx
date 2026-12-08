import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, EXIT, OVERSHOOT, ramp } from "../../shared/anim";
import { MarkerCaptions } from "../../shared/MarkerCaptions";
import { C, FPS, HEIGHT, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { PAGE, PageStandIn } from "./PageStandIn";
import {
  FaceVideo,
  Hook,
  Media,
  ZoomSfx,
  Zoomed,
  captionWords,
  cover,
  faceSchema,
  hookSchema,
  loadCaptions,
  measuredFile,
  probe,
  scrollSchema,
  scrollTop,
  tapsSchema,
  zoomsSchema,
} from "./kit";

// You talking, and a phone that pops up beside you playing your screen recording, while you slide
// aside to make room. For app demos and "here's how I do it on my phone".

export const phoneDemoSchema = z.object({
  sfx: z.boolean(),
  // A zoom above 1 leaves room to slide you aside while the phone is up.
  face: faceSchema,
  // The phone's screen: a phone screen recording (.mp4) or a tall screenshot in public/. Empty = a stand-in page.
  screen: z.object({
    src: z.string(),
    // Which part shows if it's cropped: 0 = its top, 1 = its bottom.
    focusY: z.number().min(0).max(1),
    start: z.number().min(0),
    speed: z.number().min(0.25).max(4),
    sound: z.boolean(),
  }),
  // When the phone is up: from and to, in seconds. The recording plays from its start each time it comes up.
  shows: z.array(z.object({ from: z.number().min(0), to: z.number().min(0) })),
  // Which side the phone comes up on.
  side: z.enum(["left", "right"]),
  // Scroll a tall screenshot (0 = its top, 1 = its bottom), zoom into it and tap it: x and y run 0-1 across
  // the screen, and times are seconds into the video.
  scroll: scrollSchema,
  zooms: zoomsSchema,
  taps: tapsSchema,
  hook: hookSchema,
  captions: z.string(),
  captionTop: z.number().min(SAFE_TOP).max(1500),
  seconds: z.number().min(0),
  measured: z.object({ face: measuredFile.nullable(), screen: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type PhoneDemoProps = z.infer<typeof phoneDemoSchema>;

export const calcPhoneDemo: CalculateMetadataFunction<PhoneDemoProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, screen, captions] = await Promise.all([probe(props.face.src || starterFootage.src), probe(props.screen.src), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : face?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, screen, captions } } };
};

// The phone: a plain, unbranded frame.
const BEZEL = 16;
const SCREEN = { w: 420, h: 910 };
const PHONE = { w: SCREEN.w + BEZEL * 2, h: SCREEN.h + BEZEL * 2, top: 300, margin: 40 };

// How far up (0-1) the phone is at `frame`, and the show it belongs to.
const upAmount = (shows: PhoneDemoProps["shows"], frame: number, fps: number) => {
  let best = { a: 0, from: 0 };
  for (const s of shows) {
    const from = s.from * fps;
    const to = s.to * fps;
    const a = Math.min(ramp(frame, from, 12, EASE_OUT), 1 - ramp(frame, to - EXIT, EXIT, EASE_IN));
    if (a > best.a || (frame >= from && frame < to)) best = { a, from };
  }
  return best;
};

// The screen. The recording starts each time the phone comes up (`from`, in frames); scroll, zooms and
// taps run on the video's own clock.
const Screen: React.FC<{ p: PhoneDemoProps; file: { seconds: number; width: number; height: number } | null; from: number }> = ({ p, file, from }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const shape = p.screen.src ? (file ?? { seconds: 0, width: 1080, height: 2340 }) : { seconds: 0, ...PAGE };
  const box = cover(shape.width, shape.height, SCREEN.w, SCREEN.h, p.screen.focusY, 0.5);
  const content = { ...box, top: scrollTop(p.scroll, frame, fps, box.height, SCREEN.h, p.screen.focusY) };
  return (
    <Zoomed content={content} bw={SCREEN.w} bh={SCREEN.h} zooms={p.zooms} taps={p.taps}>
      {p.screen.src ? (
        <Sequence from={Math.round(from)} layout="none">
          <Media src={p.screen.src} w={content.width} h={content.height} seconds={shape.seconds} start={p.screen.start} speed={p.screen.speed} muted={!p.screen.sound} />
        </Sequence>
      ) : (
        <PageStandIn width={content.width} height={content.height} />
      )}
    </Zoomed>
  );
};

export const PhoneDemo: React.FC<PhoneDemoProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  const face = m?.face ?? fallback;
  const up = upAmount(p.shows, frame, fps);
  const right = p.side === "right";

  // You slide away from the phone, as far as the zoom leaves room for.
  const faceBox = cover(face.width, face.height, WIDTH, HEIGHT, p.face.focusY, 0.36, p.face.zoom);
  const aside = right ? WIDTH - faceBox.width : 0;
  const faceLeft = faceBox.left + (aside - faceBox.left) * up.a;

  const phoneLeft = right ? WIDTH - PHONE.margin - PHONE.w : PHONE.margin;
  const pop = ramp(frame, up.from, 14, OVERSHOOT);
  const tilt = (right ? 4 : -4) * pop + (right ? 10 : -10) * (1 - pop);

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <FaceVideo src={p.face.src || starterFootage.src} file={face} w={WIDTH} h={HEIGHT} focusY={p.face.focusY} zoom={p.face.zoom} left={faceLeft} />

      {up.a > 0 ? (
        <div
          style={{
            position: "absolute",
            left: phoneLeft,
            top: PHONE.top,
            width: PHONE.w,
            height: PHONE.h,
            borderRadius: 66,
            background: `color-mix(in srgb, #000 75%, ${C.bg})`,
            border: `3px solid ${C.line}`,
            boxSizing: "border-box",
            padding: BEZEL - 3,
            transform: `translateY(${(1 - up.a) * 1300}px) rotate(${tilt}deg)`,
            boxShadow: `0 40px 80px color-mix(in srgb, #000 55%, transparent)`,
          }}
        >
          <div style={{ position: "relative", width: SCREEN.w, height: SCREEN.h, borderRadius: 52, overflow: "hidden", background: C.card }}>
            <Screen p={p} file={m?.screen ?? null} from={up.from} />
            <div style={{ position: "absolute", left: SCREEN.w / 2 - 60, top: 14, width: 120, height: 32, borderRadius: 16, background: "#000" }} />
          </div>
        </div>
      ) : null}

      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={p.captionTop - 30} scrim={HEIGHT} />
      {captions.length ? <MarkerCaptions captions={captions} off={p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []} top={p.captionTop} /> : null}
      <ZoomSfx zooms={p.zooms} on={p.sfx} />
      {p.sfx
        ? p.shows.map((s, i) => (
            <Sequence key={i} name="sfx whip" from={Math.max(0, Math.round(s.from * fps) - 1)} layout="none">
              <Audio src={staticFile("sfx/whip.wav")} volume={0.25} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};
