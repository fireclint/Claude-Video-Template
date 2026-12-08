import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { StyledCaptions, captionLookSchema } from "../../shared/CaptionStyles";
import { Layout, PanelSlide, SPLIT, SplitPanel, SplitShift } from "../../shared/layout";
import { C, FPS, HEIGHT, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import starterFootage from "../../starter/data/footage.json";
import { FaceVideo, Hook, captionWords, faceSchema, hookSchema, loadCaptions, measuredFile, probe } from "./kit";

// A tier list: the board fills the top half while you talk below it. Each thing you rank pops up big,
// then flies into its row as you give your verdict.

const TONES = ["highlight", "accent", "light", "muted", "red", "green", "amber"] as const;
const toneColor = (t: (typeof TONES)[number]) => ({ highlight: C.highlight, accent: C.accent, light: C.accentLight, muted: C.muted, red: C.red, green: C.green, amber: C.amber })[t];

export const tierListSchema = z.object({
  sfx: z.boolean(),
  face: faceSchema,
  hook: hookSchema,
  // The rows, best first.
  tiers: z.array(z.object({ label: z.string(), tone: z.enum(TONES) })),
  // Each thing you rank: it pops up at `at` and lands in the row named `tier` after `hold` seconds.
  items: z.array(z.object({ at: z.number().min(0), text: z.string(), tier: z.string() })),
  hold: z.number().min(0.2).max(4),
  // How far you slide down under the board, in pixels: the top of your head should land just under it.
  shift: z.number().min(0).max(1200),
  look: captionLookSchema,
  // A word-timed transcript (.json) in public/. Empty = none, or the stand-in's own with the stand-in face.
  captions: z.string(),
  seconds: z.number().min(0),
  measured: z.object({ face: measuredFile.nullable(), captions: captionWords }).optional(),
});

export type TierListProps = z.infer<typeof tierListSchema>;

export const calcTierList: CalculateMetadataFunction<TierListProps> = async ({ props }) => {
  const standIn = props.face.src === "";
  const [face, captions] = await Promise.all([probe(props.face.src || starterFootage.src), loadCaptions(props.captions, standIn)]);
  const seconds = props.seconds > 0 ? props.seconds : face?.seconds || 10;
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { face, captions } } };
};

const BOARD = { top: SPLIT.top, bottom: SPLIT.bottom, left: 40, right: 1040, label: 120, gap: 10 };
const CHIP = { font: 34, pad: 22, gap: 10 };
const BIG = 76;

// Rough width of a chip, to know where the next one in a row goes.
const chipWidth = (text: string) => Math.round(text.length * CHIP.font * 0.62 + CHIP.pad * 2);

type Slot = { row: number; x: number; y: number; w: number; h: number };

const layoutBoard = (p: TierListProps) => {
  const n = Math.max(1, p.tiers.length);
  const rowH = (BOARD.bottom - BOARD.top - (n - 1) * BOARD.gap) / n;
  const used = new Array(n).fill(0);
  const slots: Slot[] = p.items.map((it) => {
    let row = p.tiers.findIndex((t) => t.label.toLowerCase() === it.tier.toLowerCase());
    if (row < 0) row = n - 1;
    const w = chipWidth(it.text);
    const x = BOARD.left + BOARD.label + 14 + used[row];
    used[row] += w + CHIP.gap;
    return { row, x, y: BOARD.top + row * (rowH + BOARD.gap) + 12, w, h: rowH - 24 };
  });
  return { rowH, slots };
};

const Chip: React.FC<{ text: string; h: number; style?: React.CSSProperties }> = ({ text, h, style }) => (
  <div style={{ position: "absolute", height: h, display: "flex", alignItems: "center", padding: `0 ${CHIP.pad}px`, boxSizing: "border-box", borderRadius: 14, background: C.cardRaised, border: `2px solid ${C.line}`, fontSize: CHIP.font, fontWeight: 700, whiteSpace: "nowrap", ...style }}>
    {text}
  </div>
);

const Board: React.FC<{ p: TierListProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { rowH, slots } = layoutBoard(p);
  const holdF = Math.round(p.hold * fps);
  const FLY = 10;
  // The one in the air: big in the middle, then flying to its row.
  const active = p.items.findIndex((it) => frame >= it.at * fps && frame < it.at * fps + holdF + FLY);
  const dim = active >= 0 ? ramp(frame, p.items[active].at * fps, 6) * (1 - ramp(frame, p.items[active].at * fps + holdF, FLY)) : 0;
  return (
    <>
      {p.tiers.map((t, r) => (
        <React.Fragment key={r}>
          <div style={{ position: "absolute", left: BOARD.left, top: BOARD.top + r * (rowH + BOARD.gap), width: BOARD.label, height: rowH, borderRadius: 16, background: toneColor(t.tone), color: t.tone === "accent" || t.tone === "red" ? C.text : C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: rowH * 0.5, fontWeight: 900 }}>
            {t.label}
          </div>
          <div style={{ position: "absolute", left: BOARD.left + BOARD.label + 6, right: WIDTH - BOARD.right, top: BOARD.top + r * (rowH + BOARD.gap), height: rowH, borderRadius: 16, background: C.card }} />
        </React.Fragment>
      ))}
      {/* Everything that's already landed */}
      {p.items.map((it, i) => (frame >= it.at * fps + holdF + FLY ? <Chip key={i} text={it.text} h={slots[i].h} style={{ left: slots[i].x, top: slots[i].y, width: slots[i].w, justifyContent: "center" }} /> : null))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: SPLIT.panel, background: C.bg, opacity: 0.7 * dim }} />
      {active >= 0
        ? (() => {
            const it = p.items[active];
            const s = slots[active];
            const at = it.at * fps;
            const pop = ramp(frame, at, 9, OVERSHOOT);
            const fly = interpolate(frame, [at + holdF, at + holdF + FLY], [0, 1], { ...clamp, easing: EASE_IN });
            const big = BIG / CHIP.font;
            const scale = (big + (1 - big) * fly) * (fly > 0 ? 1 : pop);
            // From the middle of the board to the slot's middle.
            const cx = (BOARD.left + BOARD.right) / 2;
            const cy = (BOARD.top + BOARD.bottom) / 2;
            const dx = (cx - (s.x + s.w / 2)) * (1 - fly);
            const dy = (cy - (s.y + s.h / 2)) * (1 - fly);
            return <Chip text={it.text} h={s.h} style={{ left: s.x, top: s.y, width: s.w, justifyContent: "center", transform: `translate(${dx}px, ${dy}px) scale(${scale})`, background: fly < 1 ? C.accent : C.cardRaised, borderColor: C.accent, zIndex: 2 }} />;
          })()
        : null}
    </>
  );
};

export const TierList: React.FC<TierListProps> = (p) => {
  const { fps } = useVideoConfig();
  const m = p.measured;
  const captions = m?.captions ?? [];
  const fallback = { seconds: starterFootage.durationSec, width: WIDTH, height: HEIGHT };
  // The board comes in when the hook goes.
  const layout: Layout = [
    { at: 0, mode: "face" },
    { at: p.hook.text ? p.hook.seconds : 0, mode: "split", instant: !p.hook.text },
  ];
  const holdF = Math.round(p.hold * fps);
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      <SplitShift layout={layout} shift={p.shift}>
        <FaceVideo src={p.face.src || starterFootage.src} file={m?.face ?? fallback} w={WIDTH} h={HEIGHT} focusY={p.face.focusY} zoom={p.face.zoom} />
      </SplitShift>
      <SplitPanel layout={layout} />
      <PanelSlide layout={layout}>
        <Board p={p} />
      </PanelSlide>
      {captions.length ? <StyledCaptions look={p.look} captions={captions} off={p.hook.text ? [{ from: 0, to: p.hook.seconds }] : []} top={SPLIT.captionTop} /> : null}
      <Hook text={p.hook.text} seconds={p.hook.seconds} top={SAFE_TOP + 20} bottom={1250} scrim={HEIGHT} />
      {p.sfx ? (
        <>
          {p.items.map((it, i) => (
            <Sequence key={`a${i}`} name="sfx whip" from={Math.max(0, Math.round(it.at * fps) - 1)} layout="none">
              <Audio src={staticFile("sfx/whip.wav")} volume={0.22} />
            </Sequence>
          ))}
          {p.items.map((it, i) => (
            <Sequence key={`b${i}`} name="sfx pop" from={Math.round(it.at * fps) + holdF + 9} layout="none">
              <Audio src={staticFile("sfx/pop.wav")} volume={0.32} />
            </Sequence>
          ))}
        </>
      ) : null}
    </AbsoluteFill>
  );
};
