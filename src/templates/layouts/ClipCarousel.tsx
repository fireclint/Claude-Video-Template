import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Easing, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, clamp, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import { Hook, Shot, captionWords, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// Your vertical clips stand on a slowly turning ring. On each cue the ring turns the chosen clip to
// the front, and it swings out to fill the frame and plays, then drops back into the ring.
// For highlight reels, several takes of one idea, or clips from customers who said yes to being shown.

export const clipCarouselSchema = z.object({
  sfx: z.boolean(),
  // Vertical videos or pictures in public/, each with a short label ("Take 3", "Day 12"). Empty src = a stand-in.
  clips: z.array(z.object({ src: z.string(), label: z.string() })).min(1),
  // When a clip comes forward (seconds), which one (0 = the first), how long it fills the frame, and
  // whether its own sound plays.
  shows: z.array(z.object({ at: z.number().min(0), clip: z.number().int().min(0), seconds: z.number().min(0.6), sound: z.boolean() })),
  // On screen from frame 0, above the ring. *word* = accent box. Empty = none.
  hook: hookSchema,
  // A voiceover in public/ (audio or video). Empty = none. It also sets the length.
  voice: z.string(),
  // A word-timed transcript (.json) of the voiceover in public/. Empty = no captions.
  captions: z.string(),
  look: captionLookSchema,
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = the voiceover's length, or a moment after the last clip.
  seconds: z.number().min(0),
  measured: z.object({ voice: measuredFile.nullable(), clips: z.array(measuredFile.nullable()), captions: captionWords }).optional(),
});

export type ClipCarouselProps = z.infer<typeof clipCarouselSchema>;

export const calcClipCarousel: CalculateMetadataFunction<ClipCarouselProps> = async ({ props }) => {
  const [voice, captions, ...clips] = await Promise.all([probe(props.voice), loadCaptions(props.captions, false), ...props.clips.map((c) => probe(c.src))]);
  const lastEnd = Math.max(0, ...props.shows.map((s) => s.at + s.seconds));
  const seconds = props.seconds > 0 ? props.seconds : voice?.seconds || Math.max(5, lastEnd + 1.5);
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { voice, clips, captions } } };
};

const CARD = { w: 300, h: 533, radius: 26 };
const CENTER_Y = 1000;
const PERSPECTIVE = 1800;
// Seconds the ring takes to bring the next clip round, and frames a clip takes to swing out and back.
const TURN = 0.9;
const OUT = 12;
const BACK = 10;
const SPIN = -14; // degrees a second when nothing's coming up
const TURN_EASE = Easing.inOut(Easing.cubic);

// How many cards stand on the ring (clips repeat to fill it), and the ring's radius so they nearly touch.
const ringOf = (n: number) => {
  const count = Math.max(10, n);
  const step = 360 / count;
  const radius = (CARD.w + 30) / (2 * Math.tan(Math.PI / count));
  return { count, step, radius };
};

// The ring's turn (degrees) at `t` seconds: it eases round to put each show's clip at the front by the
// time it starts, holds while it plays, and drifts on when there's nothing coming.
const ringAngle = (p: ClipCarouselProps, t: number, step: number) => {
  const shows = [...p.shows].sort((a, b) => a.at - b.at);
  if (!shows.length) return SPIN * t;
  // Each show's angle: the clip's card at the front, always turning the same way, at least one card on.
  const targets: number[] = [];
  let prev = 0;
  shows.forEach((s, i) => {
    const want = -(s.clip % p.clips.length) * step;
    let a = want - 360 * Math.ceil((want - (i === 0 ? -step : prev - step)) / 360);
    if (i === 0 && a > -step) a -= 360;
    targets.push(a);
    prev = a;
  });
  const first = targets[0] + 120;
  if (t < shows[0].at) return interpolate(t, [0, shows[0].at], [first, targets[0]], { ...clamp, easing: TURN_EASE });
  for (let i = 0; i < shows.length; i++) {
    const end = shows[i].at + shows[i].seconds + BACK / FPS;
    const next = shows[i + 1];
    if (!next) return t < end ? targets[i] : targets[i] + SPIN * (t - end);
    if (t < next.at) {
      const from = Math.max(end, next.at - TURN);
      return interpolate(t, [from, next.at], [targets[i], targets[i + 1]], { ...clamp, easing: TURN_EASE });
    }
  }
  return targets[targets.length - 1];
};

const Label: React.FC<{ text: string; size: number }> = ({ text, size }) =>
  text ? (
    <div style={{ padding: `${size * 0.28}px ${size * 0.6}px`, borderRadius: size * 0.5, background: C.bg, fontFamily: MONO, fontSize: size, fontWeight: 700, whiteSpace: "nowrap" }}>{text}</div>
  ) : null;

// The clip out front, swinging from its place on the ring to fill the frame. Frame 0 is when it starts.
const Featured: React.FC<{ p: ClipCarouselProps; clip: number; dur: number; sound: boolean; frontScale: number }> = ({ p, clip, dur, sound, frontScale }) => {
  const frame = useCurrentFrame();
  const out = ramp(frame, 0, OUT, EASE_OUT) * (1 - ramp(frame, dur - BACK, BACK, EASE_IN));
  const w = interpolate(out, [0, 1], [CARD.w * frontScale, WIDTH]);
  const h = interpolate(out, [0, 1], [CARD.h * frontScale, HEIGHT]);
  const left = (WIDTH - w) / 2;
  const top = interpolate(out, [0, 1], [CENTER_Y - h / 2, 0]);
  const c = p.clips[clip];
  const labelIn = ramp(frame, OUT - 2, 8, EASE_OUT) * (1 - ramp(frame, dur - BACK - 6, 6, EASE_IN));
  return (
    <>
      <div style={{ position: "absolute", left, top, width: w, height: h, borderRadius: CARD.radius * frontScale * (1 - out), overflow: "hidden", background: C.card }}>
        <Shot src={c.src} file={p.measured?.clips[clip] ?? null} w={w} h={h} i={clip} live sound={sound} />
      </div>
      {c.label ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: SAFE_TOP + 24, display: "flex", justifyContent: "center", opacity: labelIn, transform: `translateY(${(1 - labelIn) * -20}px)` }}>
          <Label text={c.label} size={40} />
        </div>
      ) : null}
    </>
  );
};

export const ClipCarousel: React.FC<ClipCarouselProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const { count, step, radius } = ringOf(p.clips.length);
  const frontScale = PERSPECTIVE / (PERSPECTIVE - radius);
  const angle = ringAngle(p, t, step);
  const showing = p.shows.find((s) => t >= s.at && t < s.at + s.seconds);
  // The ring dims while a clip fills the frame.
  const away = p.shows.reduce((m, s) => {
    const f = frame - Math.round(s.at * fps);
    const d = Math.round(s.seconds * fps);
    return Math.max(m, ramp(f, 0, OUT, EASE_OUT) * (1 - ramp(f, d - BACK, BACK, EASE_IN)));
  }, 0);
  const front = showing ? showing.clip % p.clips.length : -1;
  const captions = p.measured?.captions ?? [];
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text, overflow: "hidden" }}>
      {/* The floor the ring stands on */}
      <div style={{ position: "absolute", left: 540 - radius * 1.25, width: radius * 2.5, top: CENTER_Y + CARD.h * 0.42, height: 150, borderRadius: "50%", background: C.card, opacity: 1 - away }} />
      <AbsoluteFill style={{ perspective: PERSPECTIVE, perspectiveOrigin: `540px ${CENTER_Y - 120}px`, opacity: 1 - 0.75 * away }}>
        <div style={{ position: "absolute", left: 540, top: CENTER_Y, width: 0, height: 0, transformStyle: "preserve-3d" }}>
          {Array.from({ length: count }, (_, k) => {
            const i = k % p.clips.length;
            const a = k * step + angle;
            const facing = Math.cos((a * Math.PI) / 180);
            // The featured clip's front card is hidden while it's out of the ring.
            const hidden = showing && i === front && facing > 0.95;
            return (
              <div
                key={k}
                style={{
                  position: "absolute",
                  left: -CARD.w / 2,
                  top: -CARD.h / 2,
                  width: CARD.w,
                  height: CARD.h,
                  borderRadius: CARD.radius,
                  overflow: "hidden",
                  background: C.card,
                  transform: `rotateY(${a}deg) translateZ(${radius}px)`,
                  filter: `brightness(${0.35 + 0.65 * Math.max(0, facing)})`,
                  visibility: hidden ? "hidden" : undefined,
                }}
              >
                <Shot src={p.clips[i].src} file={p.measured?.clips[i] ?? null} w={CARD.w} h={CARD.h} i={i} />
                {facing > 0.2 && p.clips[i].label ? (
                  <div style={{ position: "absolute", left: 0, right: 0, top: 16, display: "flex", justifyContent: "center" }}>
                    <Label text={p.clips[i].label} size={22} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>

      {p.shows.map((s, i) => {
        const from = Math.round(s.at * fps);
        const dur = Math.max(OUT + BACK + 2, Math.round(s.seconds * fps));
        return (
          <Sequence key={i} name={`clip ${s.clip + 1}`} from={from} durationInFrames={dur} layout="none">
            <Featured p={p} clip={s.clip % p.clips.length} dur={dur} sound={s.sound} frontScale={frontScale} />
          </Sequence>
        );
      })}

      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={CENTER_Y - (CARD.h * frontScale) / 2 - 20} scrim={false} />
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={[{ from: 0, to: p.hook.seconds }]} top={p.captionTop} /> : null}
      {p.voice ? <Html5Audio src={staticFile(p.voice)} /> : null}
      {p.sfx
        ? p.shows.map((s, i) => (
            <Sequence key={i} name="sfx whoosh" from={Math.max(0, Math.round(s.at * fps) - 2)} layout="none">
              <Audio src={staticFile("sfx/whoosh.wav")} volume={0.22} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};
