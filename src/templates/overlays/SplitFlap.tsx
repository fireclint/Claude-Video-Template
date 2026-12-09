import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO } from "../../shared/theme";
import { useExit } from "../kit";

export const splitFlapSchema = z.object({
  bg: bgSchema,
  // A small label over the board: "Departures", "Now showing". Empty = none.
  title: z.string(),
  // What the board says, from each `at` (seconds into the clip): one to three rows, each up to 14
  // letters, numbers or . , ! ? - : ' / & +. The tiles flip over to each new message.
  messages: z.array(z.object({ at: z.number().min(0), rows: z.array(z.string()).min(1).max(3) })).min(1),
  // Centre of the board, in frame pixels down. The default sits on the chest.
  y: z.number().optional(),
});

const CHARS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-:'/&+";
// Frames each flip of a tile takes, and the most flips a tile makes to reach its letter.
const STEP = 2;
const MAX_FLIPS = 12;
const GAP = 8;

const indexOf = (ch: string) => Math.max(0, CHARS.indexOf(ch));

// Pad or cut every row to the board's width.
const fit = (row: string, cols: number) => row.toUpperCase().padEnd(cols, " ").slice(0, cols);

// One half of a tile showing one half of a letter: the top or bottom of a full-height glyph.
const Half: React.FC<{ ch: string; half: "top" | "bottom"; w: number; h: number; style?: React.CSSProperties }> = ({ ch, half, w, h, style }) => (
  <div style={{ position: "absolute", left: 0, top: half === "top" ? 0 : h / 2, width: w, height: h / 2, overflow: "hidden", background: C.card, ...style }}>
    <div style={{ position: "absolute", left: 0, top: half === "top" ? 0 : -h / 2, width: w, height: h, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: w * 1.05, fontWeight: 700, color: C.text }}>
      {ch === " " ? "" : ch}
    </div>
  </div>
);

// A tile flipping from `from` to `to`: the old top half falls over the hinge, then the new bottom half
// lands on it, one character at a time through the alphabet.
const Tile: React.FC<{ from: string; to: string; start: number; w: number; h: number }> = ({ from, to, start, w, h }) => {
  const frame = useCurrentFrame();
  const a = indexOf(from);
  const b = indexOf(to);
  let dist = (b - a + CHARS.length) % CHARS.length;
  const first = dist > MAX_FLIPS ? (b - MAX_FLIPS + CHARS.length) % CHARS.length : a;
  dist = Math.min(dist, MAX_FLIPS);
  const t = (frame - start) / STEP;
  const done = t >= dist;
  const step = Math.max(0, Math.min(dist - 1, Math.floor(t)));
  const p = t < 0 || done ? 1 : t - Math.floor(t);
  const cur = t < 0 ? from : CHARS[(first + step) % CHARS.length];
  const next = done ? to : t < 0 ? from : CHARS[(first + step + 1) % CHARS.length];
  const shown = t < 0 ? from : done ? to : null;
  return (
    <div style={{ position: "relative", width: w, height: h, borderRadius: w * 0.12, overflow: "hidden", perspective: h * 4 }}>
      {shown !== null ? (
        <>
          <Half ch={shown} half="top" w={w} h={h} />
          <Half ch={shown} half="bottom" w={w} h={h} />
        </>
      ) : (
        <>
          {/* Behind the moving flap: the next letter's top, the current letter's bottom */}
          <Half ch={next} half="top" w={w} h={h} />
          <Half ch={cur} half="bottom" w={w} h={h} />
          {p < 0.5 ? (
            <Half ch={cur} half="top" w={w} h={h} style={{ transformOrigin: "50% 100%", transform: `rotateX(${-p * 180}deg)`, background: C.cardRaised }} />
          ) : (
            <Half ch={next} half="bottom" w={w} h={h} style={{ transformOrigin: "50% 0%", transform: `rotateX(${(1 - p) * 180}deg)`, background: C.cardRaised }} />
          )}
        </>
      )}
      {/* The hinge */}
      <div style={{ position: "absolute", left: 0, right: 0, top: h / 2 - 1.5, height: 3, background: C.bg }} />
    </div>
  );
};

// A departures-style board: rows of flap tiles that flip through the alphabet, left to right, until
// they land on the message, and flip again to each new message on its cue.
export const SplitFlap: React.FC<z.infer<typeof splitFlapSchema>> = ({ bg, title, messages, y = 1080 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const cols = Math.min(14, Math.max(4, ...messages.flatMap((m) => m.rows.map((r) => r.length))));
  const rows = Math.max(...messages.map((m) => m.rows.length));
  const w = Math.min(84, (900 - GAP * (cols - 1)) / cols);
  const h = w * 1.5;
  // The message showing now and the one before it.
  let k = -1;
  messages.forEach((m, i) => {
    if (frame >= Math.round(m.at * fps)) k = i;
  });
  const cur = messages[Math.max(0, k)];
  const prev = k > 0 ? messages[k - 1] : null;
  const start = k >= 0 ? Math.round(cur.at * fps) : Infinity;
  const enter = ramp(frame, 0, 10, OVERSHOOT);
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: Math.min(1, enter * 3) * (1 - exit) }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", transform: `translateY(-50%) translateY(${(1 - enter) * 60}px) scale(${1 - 0.1 * exit})` }}>
          <div style={{ display: "flex", flexDirection: "column", gap: GAP + 4, padding: 24, borderRadius: 26, background: C.bg }}>
            {title ? <div style={{ fontFamily: MONO, fontSize: 30, fontWeight: 700, letterSpacing: 5, textTransform: "uppercase", color: C.accentLight, paddingLeft: 4 }}>{title}</div> : null}
            {Array.from({ length: rows }, (_, r) => {
              const to = fit(cur.rows[r] ?? "", cols);
              const from = prev ? fit(prev.rows[r] ?? "", cols) : " ".repeat(cols);
              return (
                <div key={r} style={{ display: "flex", gap: GAP }}>
                  {[...to].map((ch, c) => (
                    // Left to right, row by row, with a little unevenness so it doesn't move as one block.
                    <Tile key={c} from={k >= 0 ? from[c] : " "} to={k >= 0 ? ch : " "} start={start + c * 1 + r * 3 + ((c * 7 + r * 3) % 3)} w={w} h={h} />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
