import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Html5Audio, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { C, FPS, HEIGHT, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { FileShape, HoldAtEnd, Hook, Media, captionWords, cover, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// You stay put, cut out of your own background, while the world behind you changes on each cue: a
// sunburst, a comic panel (you in black and white, with speech lines and a bubble), halftone dots, a
// grid, a flat color with a huge word behind you, or your own picture. Each new world opens out from
// behind your head.

const STARTER_CUTOUT = "starter/cutout.webm";

const worldSchema = z.object({
  // When this world takes over, in seconds.
  at: z.number().min(0),
  style: z.enum(["rays", "comic", "dots", "grid", "plain", "picture"]),
  // accent, dark, light or highlight: the world's main color.
  tone: z.enum(["accent", "dark", "light", "highlight"]),
  // A huge word behind you. Empty = none.
  word: z.string(),
  // A speech bubble by your head. Empty = none.
  bubble: z.string(),
  // For "picture": a picture or video in public/.
  src: z.string(),
});
type World = z.infer<typeof worldSchema>;

export const backdropSwapSchema = z.object({
  sfx: z.boolean(),
  person: z.object({
    // You, cut out: the see-through .webm `node scripts/cutout.mjs <video>` makes (macOS). Empty = the starter's stand-in.
    cutout: z.string(),
    // The video it was cut from, for your voice and the length.
    footage: z.string(),
    // 1 = as filmed, filling the frame. Smaller stands you lower, with more of the world around you.
    scale: z.number().min(0.3).max(1.2),
    // Moves you left (-) or right (+), and up (-) or down (+), in pixels.
    x: z.number().min(-540).max(540),
    y: z.number().min(-600).max(600),
    // Where your head is in your footage, 0-1 down it: worlds open from there and the bubble sits beside it.
    headY: z.number().min(0).max(1),
  }),
  worlds: z.array(worldSchema).min(1),
  // How far down the frame the big words sit (their middle), in pixels: just behind the top of your head.
  wordY: z.number().min(0).max(HEIGHT),
  hook: hookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in.
  captions: z.string(),
  look: captionLookSchema,
  captionTop: z.number().min(SAFE_TOP).max(1500),
  // Length in seconds. 0 = as long as your footage.
  seconds: z.number().min(0),
  measured: z.object({ person: measuredFile.nullable(), pictures: z.array(measuredFile.nullable()), captions: captionWords }).optional(),
});

export type BackdropSwapProps = z.infer<typeof backdropSwapSchema>;

export const calcBackdropSwap: CalculateMetadataFunction<BackdropSwapProps> = async ({ props }) => {
  const standIn = props.person.cutout === "";
  const [person, captions, ...pictures] = await Promise.all([
    probe(standIn ? starterFootage.src : props.person.footage || props.person.cutout),
    loadCaptions(props.captions, standIn),
    ...props.worlds.map((w) => probe(w.style === "picture" ? w.src : "")),
  ]);
  const seconds = props.seconds > 0 ? props.seconds : person?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { person, pictures, captions } } };
};

const OPEN = 10;
const TONES = {
  accent: { fill: C.accent, ink: C.text, deep: `color-mix(in srgb, ${C.accent} 78%, #000)` },
  dark: { fill: C.bg, ink: C.accent, deep: C.card },
  light: { fill: C.text, ink: C.bg, deep: `color-mix(in srgb, ${C.text} 86%, ${C.bg})` },
  highlight: { fill: C.highlight, ink: C.bg, deep: `color-mix(in srgb, ${C.highlight} 80%, #000)` },
};

// The rays, speed lines and dots are drawn once at full size.
const Rays: React.FC<{ cx: number; cy: number; fill: string; deep: string; spin: number }> = ({ cx, cy, fill, deep, spin }) => {
  const n = 18;
  const r = 2600;
  return (
    <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
      <rect width={WIDTH} height={HEIGHT} fill={fill} />
      <g transform={`rotate(${spin} ${cx} ${cy})`}>
        {Array.from({ length: n }, (_, i) => {
          const a0 = (i / n) * Math.PI * 2;
          const a1 = a0 + Math.PI / n;
          return <path key={i} d={`M ${cx} ${cy} L ${cx + Math.cos(a0) * r} ${cy + Math.sin(a0) * r} L ${cx + Math.cos(a1) * r} ${cy + Math.sin(a1) * r} Z`} fill={deep} />;
        })}
      </g>
    </svg>
  );
};

const SpeedLines: React.FC<{ cx: number; cy: number }> = ({ cx, cy }) => {
  const n = 54;
  return (
    <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
      <rect width={WIDTH} height={HEIGHT} fill={C.text} />
      {/* Halftone in the corners */}
      {Array.from({ length: 14 }, (_, row) =>
        Array.from({ length: 26 }, (_, col) => {
          const x = col * 44 + (row % 2) * 22;
          const yTop = row * 40;
          const r = Math.max(0, 9 - row * 0.7);
          return r > 0.5 ? (
            <React.Fragment key={`${row}-${col}`}>
              <circle cx={x} cy={yTop} r={r} fill={C.bg} opacity={0.22} />
              <circle cx={x} cy={HEIGHT - yTop} r={r} fill={C.bg} opacity={0.22} />
            </React.Fragment>
          ) : null;
        }),
      )}
      {Array.from({ length: n }, (_, i) => {
        // Uneven, like hand-inked lines: each its own width and reach.
        const a = (i / n) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.04;
        const inner = 470 + ((i * 37) % 7) * 34;
        const w = 0.012 + ((i * 53) % 5) * 0.004;
        const far = 2400;
        return (
          <path
            key={i}
            d={`M ${cx + Math.cos(a) * inner} ${cy + Math.sin(a) * inner} L ${cx + Math.cos(a - w) * far} ${cy + Math.sin(a - w) * far} L ${cx + Math.cos(a + w) * far} ${cy + Math.sin(a + w) * far} Z`}
            fill={C.bg}
          />
        );
      })}
    </svg>
  );
};

const Dots: React.FC<{ fill: string; dot: string }> = ({ fill, dot }) => {
  const gap = 46;
  const rows = Math.ceil(HEIGHT / gap) + 1;
  return (
    <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
      <rect width={WIDTH} height={HEIGHT} fill={fill} />
      {Array.from({ length: rows }, (_, row) => {
        // Bigger toward the bottom, the way a halftone shades.
        const r = 3 + (row / rows) * 16;
        return Array.from({ length: Math.ceil(WIDTH / gap) + 1 }, (_, col) => <circle key={`${row}-${col}`} cx={col * gap + (row % 2) * (gap / 2)} cy={row * gap} r={r} fill={dot} />);
      })}
    </svg>
  );
};

const Grid: React.FC<{ fill: string; line: string; mark: string }> = ({ fill, line, mark }) => {
  const gap = 90;
  return (
    <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
      <rect width={WIDTH} height={HEIGHT} fill={fill} />
      {Array.from({ length: Math.ceil(WIDTH / gap) + 1 }, (_, i) => (
        <rect key={`v${i}`} x={i * gap - 1.5} y={0} width={3} height={HEIGHT} fill={line} />
      ))}
      {Array.from({ length: Math.ceil(HEIGHT / gap) + 1 }, (_, i) => (
        <rect key={`h${i}`} x={0} y={i * gap - 1.5} width={WIDTH} height={3} fill={line} />
      ))}
      {[
        [2, 4],
        [10, 6],
        [1, 15],
        [9, 17],
      ].map(([c, r], i) => (
        <path key={i} d={`M ${c * gap - 22} ${r * gap} H ${c * gap + 22} M ${c * gap} ${r * gap - 22} V ${r * gap + 22}`} stroke={mark} strokeWidth={8} />
      ))}
    </svg>
  );
};

// One world, filling the frame, with its big word. Frame 0 is when it takes over.
const WorldView: React.FC<{ w: World; file: FileShape | null; head: { x: number; y: number }; wordY: number }> = ({ w, file, head, wordY }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tone = TONES[w.tone];
  const wordIn = ramp(frame, 3, 9, OVERSHOOT);
  const chars = Math.max(1, [...w.word].length);
  const size = Math.min(330, 1040 / (chars * 0.7));
  let scene: React.ReactNode;
  switch (w.style) {
    case "rays":
      scene = <Rays cx={head.x} cy={head.y} fill={tone.fill} deep={tone.deep} spin={(frame / fps) * 6} />;
      break;
    case "comic":
      scene = <SpeedLines cx={head.x} cy={head.y} />;
      break;
    case "dots":
      scene = <Dots fill={w.tone === "dark" ? C.bg : tone.fill} dot={w.tone === "dark" ? C.accent : tone.deep} />;
      break;
    case "grid":
      scene = <Grid fill={tone.fill} line={w.tone === "dark" ? C.line : tone.deep} mark={w.tone === "dark" ? C.accent : tone.ink} />;
      break;
    case "picture":
      if (w.src && file) {
        const box = cover(file.width, file.height, WIDTH, HEIGHT, 0.5, 0.5);
        scene = (
          <div style={{ position: "absolute", ...box, transform: `scale(${1.08 - 0.08 * ramp(frame, 0, 60, EASE_OUT)})` }}>
            <Media src={w.src} w={box.width} h={box.height} seconds={file.seconds} />
          </div>
        );
      } else scene = <AbsoluteFill style={{ background: tone.deep }} />;
      break;
    default:
      scene = <AbsoluteFill style={{ background: tone.fill }} />;
  }
  return (
    <AbsoluteFill>
      {scene}
      {w.word ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: wordY,
            textAlign: "center",
            fontFamily,
            fontWeight: 900,
            fontSize: size,
            lineHeight: 1,
            letterSpacing: -size * 0.04,
            textTransform: "uppercase",
            whiteSpace: "nowrap",
            color: w.style === "comic" ? C.bg : tone.ink,
            opacity: Math.min(1, wordIn * 2),
            transform: `translateY(-50%) translateY(${(1 - wordIn) * 120}px) scale(${0.85 + 0.15 * wordIn})`,
          }}
        >
          {w.word}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// A comic speech bubble beside your head, its tail pointing at you. Frame 0 is when its world takes over.
const Bubble: React.FC<{ text: string; head: { x: number; y: number } }> = ({ text, head }) => {
  const frame = useCurrentFrame();
  const pop = ramp(frame, 5, 10, OVERSHOOT);
  const right = head.x < WIDTH / 2;
  const w = 470;
  const left = right ? Math.min(WIDTH - w - 40, head.x + 90) : Math.max(40, head.x - 90 - w);
  const top = Math.max(SAFE_TOP + 10, head.y - 330);
  return (
    <div style={{ position: "absolute", left, top, width: w, opacity: Math.min(1, pop * 2), transform: `scale(${0.6 + 0.4 * pop})`, transformOrigin: right ? "0% 100%" : "100% 100%" }}>
      <div style={{ position: "relative", padding: "26px 32px", borderRadius: 40, background: C.text, border: `7px solid ${C.bg}`, color: C.bg, fontFamily, fontSize: text.length > 24 ? 44 : 52, fontWeight: 900, lineHeight: 1.08, letterSpacing: -0.8, textTransform: "uppercase", textAlign: "center" }}>
        {text}
        <svg width={90} height={80} viewBox="0 0 90 80" style={{ position: "absolute", top: "100%", marginTop: -8, ...(right ? { left: 40 } : { right: 40, transform: "scaleX(-1)" }) }}>
          <path d="M6 0 L64 0 L8 74 Z" fill={C.text} stroke={C.bg} strokeWidth={7} strokeLinejoin="round" />
          <rect x={10} y={-6} width={50} height={12} fill={C.text} />
        </svg>
      </div>
    </div>
  );
};

export const BackdropSwap: React.FC<BackdropSwapProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const standIn = p.person.cutout === "";
  const cutout = standIn ? STARTER_CUTOUT : p.person.cutout;
  const voice = standIn ? starterFootage.src : p.person.footage;
  const length = m?.person?.seconds ?? Infinity;
  const s = p.person.scale;
  const personBox = { left: (WIDTH - WIDTH * s) / 2 + p.person.x, top: HEIGHT - HEIGHT * s + p.person.y, width: WIDTH * s, height: HEIGHT * s };
  const head = { x: personBox.left + personBox.width / 2, y: personBox.top + p.person.headY * personBox.height };
  const starts = p.worlds.map((w) => Math.round(w.at * fps));
  const current = Math.max(0, starts.filter((f) => frame >= f).length - 1);
  const comic = p.worlds[current].style === "comic" && frame >= starts[current] + OPEN / 2;
  const since = frame - starts[current];
  const punch = current > 0 && since >= 0 && since < 10 ? Math.sin((since / 10) * Math.PI) : 0;
  const far = Math.max(...[[0, 0], [WIDTH, 0], [0, HEIGHT], [WIDTH, HEIGHT]].map(([x, y]) => Math.hypot(x - head.x, y - head.y)));
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text, overflow: "hidden" }}>
      {p.worlds.map((w, i) => {
        const from = starts[i];
        const end = starts[i + 1] !== undefined ? starts[i + 1] + OPEN : durationInFrames;
        if (frame < from || frame >= end) return null;
        // Each world after the first opens out in a circle from behind your head.
        const r = i === 0 ? far : far * ramp(frame, from, OPEN, EASE_OUT);
        return (
          <Sequence key={i} name={`world ${i + 1}: ${w.style}`} from={from} durationInFrames={Math.max(1, end - from)} layout="none">
            <AbsoluteFill style={{ clipPath: i === 0 ? undefined : `circle(${r}px at ${head.x}px ${head.y}px)` }}>
              <WorldView w={w} file={m?.pictures[i] ?? null} head={head} wordY={p.wordY} />
            </AbsoluteFill>
          </Sequence>
        );
      })}

      {/* You */}
      <div style={{ position: "absolute", ...personBox, transform: `scale(${1 + 0.025 * punch})`, transformOrigin: "50% 100%", filter: comic ? "grayscale(1) contrast(1.35)" : undefined }}>
        <HoldAtEnd end={Math.floor(length * fps)}>
          <OffthreadVideo src={staticFile(cutout)} transparent muted style={{ width: "100%", height: "100%", display: "block" }} />
        </HoldAtEnd>
      </div>
      {voice ? <Html5Audio src={staticFile(voice)} /> : null}

      {p.worlds.map((w, i) =>
        w.bubble ? (
          <Sequence key={i} name="bubble" from={starts[i]} durationInFrames={Math.max(1, (starts[i + 1] ?? durationInFrames) - starts[i])} layout="none">
            <Bubble text={w.bubble} head={head} />
          </Sequence>
        ) : null,
      )}

      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={Math.max(SAFE_TOP + 300, head.y - 0.12 * personBox.height)} scrim={false} />
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={[]} top={p.captionTop} /> : null}
      {p.sfx
        ? starts.slice(1).map((f, i) => (
            <Sequence key={i} name="sfx whoosh" from={Math.max(0, f - 2)} layout="none">
              <Audio src={staticFile("sfx/whoosh.wav")} volume={0.22} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};
