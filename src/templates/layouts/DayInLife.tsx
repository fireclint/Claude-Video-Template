import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { C, FPS, HEIGHT, MONO, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import { PhotoStandIn } from "./PhotoStandIn";
import { FileShape, Hook, Media, captionWords, cover, hookSchema, loadCaptions, measuredFile, probe, pushStyle } from "./kit";

// A day in the life: your clips one after another, each with the time of day ticking forward on a
// clock in the corner and a short label for what's happening.

const clip = z.object({
  // A video or picture in public/. Empty = a stand-in.
  src: z.string(),
  // The time of day, as you'd write it: "6:45 AM" or "18:30".
  time: z.string(),
  // What's happening: "Gym", "First coffee". Empty = none.
  label: z.string(),
  // How long it's on screen.
  seconds: z.number().min(0.3),
  // Play the clip's own sound.
  sound: z.boolean(),
  // A slow push while it's up: in, out, left, right, or none.
  motion: z.enum(["in", "out", "left", "right", "none"]),
});

export const dayInLifeSchema = z.object({
  sfx: z.boolean(),
  clips: z.array(clip),
  hook: hookSchema,
  // A voiceover or song in public/. Empty = none.
  voice: z.string(),
  look: captionLookSchema,
  // A word-timed transcript of the voiceover (.json) in public/. Empty = none.
  captions: z.string(),
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = all the clips.
  seconds: z.number().min(0),
  measured: z.object({ clips: z.array(measuredFile.nullable()), voice: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type DayInLifeProps = z.infer<typeof dayInLifeSchema>;

export const calcDayInLife: CalculateMetadataFunction<DayInLifeProps> = async ({ props }) => {
  const [voice, captions, ...clips] = await Promise.all([probe(props.voice), loadCaptions(props.captions, false), ...props.clips.map((c) => probe(c.src))]);
  const total = props.clips.reduce((a, c) => a + c.seconds, 0);
  const seconds = props.seconds > 0 ? props.seconds : total || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { clips, voice, captions } } };
};

// "6:45 AM" → minutes after midnight, and whether it was written on a 12-hour clock.
const parseTime = (s: string) => {
  const m = s.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])?\.?m?\.?$/i);
  if (!m) return null;
  let h = Number(m[1]) % 24;
  const min = Number(m[2] ?? 0);
  const ampm = m[3]?.toLowerCase();
  if (ampm === "p" && h < 12) h += 12;
  if (ampm === "a" && h === 12) h = 0;
  return { minutes: h * 60 + min, twelve: Boolean(ampm) };
};
const showTime = (minutes: number, twelve: boolean) => {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0");
  if (!twelve) return { clock: `${String(h).padStart(2, "0")}:${mm}`, part: "" };
  return { clock: `${h % 12 || 12}:${mm}`, part: h < 12 ? "AM" : "PM" };
};

const Shot: React.FC<{ c: DayInLifeProps["clips"][number]; file: FileShape | null; i: number }> = ({ c, file, i }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = Math.min(1, frame / Math.max(1, c.seconds * fps));
  const box = c.src && file ? cover(file.width, file.height, WIDTH, HEIGHT, 0.5, 0.5) : null;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.bg }}>
      <AbsoluteFill style={pushStyle(c.motion, p)}>
        {box ? (
          <div style={{ position: "absolute", ...box }}>
            <Media src={c.src} w={box.width} h={box.height} seconds={file?.seconds} muted={!c.sound} />
          </div>
        ) : (
          <PhotoStandIn width={WIDTH} height={HEIGHT} variant={i} label="Stand-in · your clip goes here" />
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// The clock in the corner: the time rolls forward to each clip's, with the label under it and a dot
// moving along the day.
const Clock: React.FC<{ clips: DayInLifeProps["clips"]; starts: number[] }> = ({ clips, starts }) => {
  const frame = useCurrentFrame();
  const i = starts.filter((s) => frame >= s).length - 1;
  if (i < 0) return null;
  const times = clips.map((c) => parseTime(c.time));
  const now = times[i];
  const before = times[Math.max(0, i - 1)] ?? now;
  const roll = i === 0 ? 1 : ramp(frame, starts[i], 14, EASE_OUT);
  const twelve = now?.twelve ?? true;
  let minutes = now?.minutes ?? 0;
  if (now && before) {
    // Always forward: past midnight counts as the next day.
    const to = now.minutes < before.minutes ? now.minutes + 1440 : now.minutes;
    minutes = interpolate(roll, [0, 1], [before.minutes, to], clamp);
  }
  const t = showTime(minutes, twelve);
  const label = clips[i].label;
  const pop = i === 0 ? 1 : ramp(frame, starts[i] + 4, 8, OVERSHOOT);
  // The day runs 5 AM to 1 AM along the bar.
  const along = Math.max(0, Math.min(1, (((minutes % 1440) + 1440 - 300) % 1440) / 1200));
  return (
    <div style={{ position: "absolute", left: 40, top: SAFE_TOP + 20 }}>
      <div style={{ display: "inline-flex", flexDirection: "column", padding: "18px 28px 22px", borderRadius: 26, background: C.bg, border: `2px solid ${C.line}` }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12, fontFamily: MONO, fontWeight: 700 }}>
          <span style={{ fontSize: 84, letterSpacing: -2, fontVariantNumeric: "tabular-nums" }}>{t.clock}</span>
          {t.part ? <span style={{ fontSize: 40, color: C.accentLight }}>{t.part}</span> : null}
        </div>
        <div style={{ position: "relative", height: 8, marginTop: 14, borderRadius: 4, background: C.line }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${along * 100}%`, borderRadius: 4, background: C.accent }} />
          <div style={{ position: "absolute", left: `calc(${along * 100}% - 10px)`, top: -6, width: 20, height: 20, borderRadius: 10, background: C.text }} />
        </div>
      </div>
      {label ? (
        <div style={{ marginTop: 14, display: "flex" }}>
          <div style={{ padding: "10px 26px", borderRadius: 18, background: C.accent, fontSize: 44, fontWeight: 800, letterSpacing: -0.5, transform: `scale(${0.8 + 0.2 * pop})`, transformOrigin: "0% 50%", opacity: Math.min(1, pop * 2) }}>{label}</div>
        </div>
      ) : null}
    </div>
  );
};

export const DayInLife: React.FC<DayInLifeProps> = (p) => {
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const starts: number[] = [];
  p.clips.reduce((at, c) => {
    starts.push(Math.round(at * fps));
    return at + c.seconds;
  }, 0);
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      {p.clips.map((c, i) => (
        <Sequence key={i} name={`${c.time} ${c.label}`} from={starts[i]} durationInFrames={Math.max(1, Math.round(c.seconds * fps))} layout="none">
          <Shot c={c} file={m?.clips[i] ?? null} i={i} />
        </Sequence>
      ))}
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []} top={p.captionTop} /> : null}
      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 300} bottom={1250} scrim={HEIGHT} />
      {/* Above the hook's scrim, so the time reads from frame 0 */}
      <Clock clips={p.clips} starts={starts} />
      {p.voice ? <Html5Audio src={staticFile(p.voice)} /> : null}
      {p.sfx
        ? starts.slice(1).map((s, i) => (
            <Sequence key={i} name="sfx tick" from={s} layout="none">
              <Audio src={staticFile("sfx/tick.wav")} volume={0.35} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};
