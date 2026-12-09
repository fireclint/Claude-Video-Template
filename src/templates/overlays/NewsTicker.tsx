import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, WIDTH, fontFamily } from "../../shared/theme";
import { emphasis, useExit } from "../kit";

export const newsTickerSchema = z.object({
  bg: bgSchema,
  // The tag on the left: "LIVE", "UPDATE", "BREAKING".
  tag: z.string(),
  // The headline, and any that replace it on later cues (seconds into the clip). *word* = light accent.
  headlines: z.array(z.object({ at: z.number().min(0), text: z.string() })).min(1).max(6),
  // The lines crawling along the bottom strip, one after another, round and round.
  crawl: z.array(z.string()).min(1).max(8),
  // How fast the crawl moves, in pixels a second.
  speed: z.number().min(40).max(500),
  // Top of the band, in frame pixels down. The default sits just above the platforms' captions.
  y: z.number().optional(),
});

const TAG_W = 230;
const HEAD_H = 116;
const CRAWL_H = 66;
const CRAWL_SIZE = 32;
const SEP = "   •   ";

let ctx: CanvasRenderingContext2D | null = null;
const crawlWidth = (text: string) => {
  if (!ctx) ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return text.length * CRAWL_SIZE * 0.6;
  ctx.font = `700 ${CRAWL_SIZE}px "${MONO}"`;
  return ctx.measureText(text).width;
};

// A news band across the frame: a tag with a blinking dot, the headline (which can change on cues), and
// a line of text crawling along under it.
export const NewsTicker: React.FC<z.infer<typeof newsTickerSchema>> = ({ bg, tag, headlines, crawl, speed, y = 1060 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  // The band wipes in from the left; the tag drops in after it.
  const wipe = ramp(frame, 0, 12, EASE_OUT);
  const tagIn = ramp(frame, 6, 10, OVERSHOOT);
  let k = 0;
  headlines.forEach((h, i) => {
    if (frame >= Math.round(h.at * fps)) k = i;
  });
  // Measured as drawn (in capitals), so the loop joins up exactly.
  const segment = (crawl.join(SEP) + SEP).toUpperCase();
  const segW = Math.max(1, crawlWidth(segment));
  const copies = Math.ceil(WIDTH / segW) + 2;
  const offset = ((frame / fps) * speed) % segW;
  // The dot blinks: half a second on, half off.
  const dot = Math.floor(frame / (fps / 2)) % 2 === 0;
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: 1 - exit }}>
        <div style={{ position: "absolute", left: 0, top: y, width: WIDTH, height: HEAD_H + CRAWL_H, clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)`, transform: `translateY(${exit * 40}px)` }}>
          {/* Headline bar */}
          <div style={{ position: "absolute", left: 0, top: 0, width: WIDTH, height: HEAD_H, background: C.bg, overflow: "hidden" }}>
            {headlines.map((h, i) => {
              const at = Math.round(h.at * fps);
              const next = i + 1 < headlines.length ? Math.round(headlines[i + 1].at * fps) : Infinity;
              if (i !== k && i !== k - 1) return null;
              // The new headline slides up into place as the old one slides out above it.
              const inn = i === 0 ? 1 : ramp(frame, at, 10, EASE_OUT);
              const out = Number.isFinite(next) ? ramp(frame, next, 10, EASE_OUT) : 0;
              return (
                <div key={i} style={{ position: "absolute", left: TAG_W + 30, right: 30, top: 0, height: HEAD_H, display: "flex", alignItems: "center", transform: `translateY(${(1 - inn) * HEAD_H - out * HEAD_H}px)` }}>
                  <div style={{ fontFamily, fontSize: 52, fontWeight: 800, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{emphasis(h.text)}</div>
                </div>
              );
            })}
          </div>
          {/* Crawl strip */}
          <div style={{ position: "absolute", left: 0, top: HEAD_H, width: WIDTH, height: CRAWL_H, background: C.accent, overflow: "hidden" }}>
            <div style={{ position: "absolute", left: -offset, top: 0, height: CRAWL_H, display: "flex", alignItems: "center", whiteSpace: "pre", fontFamily: MONO, fontSize: CRAWL_SIZE, fontWeight: 700, letterSpacing: 0, color: C.text }}>
              {Array.from({ length: copies }, () => segment).join("")}
            </div>
          </div>
          {/* Tag */}
          <div style={{ position: "absolute", left: 0, top: 0, width: TAG_W, height: HEAD_H, background: C.red, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, transform: `scale(${tagIn})`, transformOrigin: "0 50%" }}>
            <div style={{ width: 22, height: 22, borderRadius: 11, background: dot ? C.text : C.red, border: `3px solid ${C.text}`, boxSizing: "border-box" }} />
            <div style={{ fontFamily: MONO, fontSize: 40, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", color: C.text }}>{tag}</div>
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
