import React from "react";
import { AbsoluteFill, Easing, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, OVERSHOOT, ramp } from "../../shared/anim";
import { C, HEIGHT, SAFE_BOTTOM, SAFE_TOP, WIDTH, fontFamily } from "../../shared/theme";
import { Scene, ZONE, emphasis, useExit } from "../kit";
import { Picture, SHAPES, mod, shapeSchema } from "../picture";

export const tiltedWallSchema = z.object({
  // Your pictures or clips in public/ (empty = stand-ins), each with the label shown when it lifts out.
  items: z.array(z.object({ src: z.string(), label: z.string() })).min(3).max(30),
  // How many columns fit across the frame.
  columns: z.number().int().min(2).max(6),
  // Degrees the wall is turned.
  tilt: z.number().min(-30).max(30),
  shape: shapeSchema,
  // How fast the wall pans, in pixels a second.
  speed: z.number().min(10).max(400),
  // Each lift: when (seconds into the clip), which picture (0 = first) and for how many seconds.
  lifts: z.array(z.object({ at: z.number().min(0), item: z.number().int().min(0), seconds: z.number().min(0.5) })).max(10),
  // An optional line over the middle (*word* = light accent), hidden while a picture is lifted. Empty for none.
  title: z.string(),
});

const GAP = 22;
// Frames a picture takes to lift out, and to drop back.
const FLY = 16;
// How far from the centre the wall has to reach to cover the turned frame.
const REACH = Math.ceil(Math.hypot(WIDTH, HEIGHT) / 2) + 60;
const BIG = { portrait: { w: 600, h: 750 }, square: { w: 660, h: 660 }, landscape: { w: 900, h: 600 } } as const;
const FLIGHT = Easing.inOut(Easing.cubic);

// An endless wall of the user's pictures, turned at an angle and panning slowly. On each cue the wall
// slows and dims, and one picture lifts out of its slot to fill the middle with its label, then drops
// back in. For portfolios, "everything I made this year", or customers' photos (with permission).
export const TiltedWall: React.FC<z.infer<typeof tiltedWallSchema>> = ({ items, columns, tilt, shape, speed, lifts, title }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const n = items.length;
  const tw = (WIDTH - GAP * (columns + 1)) / columns;
  const th = tw / SHAPES[shape];
  const px = tw + GAP;
  const py = th + GAP;
  const xOff = columns % 2 === 0 ? px / 2 : 0;
  const K = Math.ceil(REACH / px) + 1;
  const rad = (tilt * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const spans = lifts.map((l) => {
    const start = Math.round(l.at * fps);
    return { ...l, start, end: start + Math.max(FLY, Math.round(l.seconds * fps)) };
  });
  const liftAt = (f: number, s: (typeof spans)[number]) => ramp(f, s.start, FLY, FLIGHT) * (1 - ramp(f, s.end, FLY, FLIGHT));
  // How far the wall has panned by frame f: it slows almost to a stop while a picture is out.
  const panAt = (f: number) => {
    let p = 0;
    for (let i = 0; i < f; i++) p += (speed / fps) * (1 - 0.85 * Math.max(0, ...spans.map((s) => liftAt(i, s))));
    return p;
  };
  const stagger = (k: number) => (mod(k, 2) * py) / 2;
  const itemAt = (k: number, j: number) => mod(k + j * (columns + 1), n);
  const wallPos = (k: number, j: number, p: number) => ({ x: k * px + xOff, y: j * py + stagger(k) - p });
  const toScreen = (x: number, y: number) => ({ x: WIDTH / 2 + x * cos - y * sin, y: HEIGHT / 2 + x * sin + y * cos });
  const rowsFor = (k: number, p: number) => [Math.floor((p - stagger(k) - REACH) / py) - 1, Math.ceil((p - stagger(k) + REACH) / py) + 1];
  // Each lift comes out of the slot showing that picture nearest the middle when it starts.
  const sources = spans.map((s) => {
    const p = panAt(s.start);
    const want = mod(s.item, n);
    let best = { k: 0, j: Math.round(p / py), d: Infinity };
    for (let k = -K; k <= K; k++) {
      const [j0, j1] = rowsFor(k, p);
      for (let j = j0; j <= j1; j++) {
        if (itemAt(k, j) !== want) continue;
        const w = wallPos(k, j, p);
        const sc = toScreen(w.x, w.y);
        if (sc.x < tw / 2 + 20 || sc.x > WIDTH - tw / 2 - 20 || sc.y < SAFE_TOP + th / 2 || sc.y > SAFE_BOTTOM - th / 2) continue;
        const d = Math.hypot(sc.x - WIDTH / 2, sc.y - HEIGHT * 0.42);
        if (d < best.d) best = { k, j, d };
      }
    }
    return best;
  });
  const pan = panAt(frame);
  const amounts = spans.map((s) => liftAt(frame, s));
  const out = Math.max(0, ...amounts);
  const tiles: React.ReactNode[] = [];
  for (let k = -K; k <= K; k++) {
    const [j0, j1] = rowsFor(k, pan);
    for (let j = j0; j <= j1; j++) {
      const w = wallPos(k, j, pan);
      const sc = toScreen(w.x, w.y);
      if (sc.x < -tw || sc.x > WIDTH + tw || sc.y < -th || sc.y > HEIGHT + th) continue;
      const hole = amounts.some((a, i) => a > 0 && sources[i].k === k && sources[i].j === j);
      // The wall pops in from the middle outwards.
      const pop = ramp(frame, Math.hypot(sc.x - WIDTH / 2, sc.y - HEIGHT / 2) / 110, 12, OVERSHOOT);
      const item = itemAt(k, j);
      tiles.push(
        <div
          key={`${k},${j}`}
          style={{
            position: "absolute",
            left: w.x - tw / 2,
            top: w.y - th / 2,
            width: tw,
            height: th,
            borderRadius: 20,
            overflow: "hidden",
            boxSizing: "border-box",
            background: hole ? C.bg : C.card,
            border: hole ? `4px dashed ${C.line}` : undefined,
            transform: `scale(${pop})`,
          }}
        >
          {hole ? null : <Picture src={items[item].src} w={tw} h={th} i={item} />}
        </div>,
      );
    }
  }
  const titleIn = ramp(frame, 4, 12, OVERSHOOT) * (1 - out);
  return (
    <Scene>
      <AbsoluteFill style={{ opacity: 1 - exit, transform: `scale(${1 + 0.04 * exit})` }}>
        <div style={{ position: "absolute", left: WIDTH / 2, top: HEIGHT / 2, width: 0, height: 0, transform: `rotate(${tilt}deg)` }}>{tiles}</div>
        <AbsoluteFill style={{ background: C.bg, opacity: 0.62 * out }} />
        {spans.map((s, i) => {
          const a = amounts[i];
          if (a <= 0) return null;
          const src = sources[i];
          const w = wallPos(src.k, src.j, pan);
          const from = toScreen(w.x, w.y);
          const big = BIG[shape];
          // The picture and its label sit together in the middle of the safe area.
          const block = big.h + 26 + 86;
          const cy = ZONE.top + (ZONE.bottom - ZONE.top - block) / 2 + big.h / 2;
          const x = from.x + (WIDTH / 2 - from.x) * a;
          const y = from.y + (cy - from.y) * a;
          const cw = tw + (big.w - tw) * a;
          const ch = th + (big.h - th) * a;
          const item = mod(s.item, n);
          const label = ramp(frame, s.start + FLY - 4, 10, OVERSHOOT) * (1 - ramp(frame, s.end - 2, 6, EASE_IN));
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  position: "absolute",
                  left: x - cw / 2,
                  top: y - ch / 2,
                  width: cw,
                  height: ch,
                  borderRadius: 20 + 8 * a,
                  overflow: "hidden",
                  background: C.card,
                  boxShadow: `0 0 0 ${6 * a}px ${C.text}`,
                  transform: `rotate(${tilt * (1 - a)}deg)`,
                }}
              >
                <Picture src={items[item].src} w={cw} h={ch} i={item} liveFrom={s.start} />
              </div>
              {items[item].label ? (
                <div style={{ position: "absolute", left: 60, right: 60, top: cy + big.h / 2 + 26, display: "flex", justifyContent: "center", transform: `scale(${label})` }}>
                  <div style={{ background: C.bg, border: `4px solid ${C.accent}`, borderRadius: 24, padding: "12px 36px", fontFamily, fontSize: 52, fontWeight: 800, color: C.text, textAlign: "center" }}>
                    {emphasis(items[item].label)}
                  </div>
                </div>
              ) : null}
            </React.Fragment>
          );
        })}
        {title ? (
          <div style={{ position: "absolute", left: 70, right: 70, top: HEIGHT / 2 - 120, display: "flex", justifyContent: "center", transform: `translateY(-50%) scale(${titleIn})` }}>
            <div style={{ background: C.bg, border: `4px solid ${C.accent}`, borderRadius: 30, padding: "24px 44px", fontFamily, fontSize: 84, fontWeight: 900, lineHeight: 1.05, color: C.text, textAlign: "center" }}>
              {emphasis(title)}
            </div>
          </div>
        ) : null}
      </AbsoluteFill>
    </Scene>
  );
};
