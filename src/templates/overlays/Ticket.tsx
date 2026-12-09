import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { OVERSHOOT, clamp, ramp } from "../../shared/anim";
import { Stage, bgSchema } from "../../shared/Stage";
import { C, MONO, fontFamily } from "../../shared/theme";
import { useExit } from "../kit";

export const ticketSchema = z.object({
  bg: bgSchema,
  // The small line on the ticket's band: "Boarding pass", "Admit one", "Launch day". Empty = none.
  kind: z.string(),
  // The big line: "LIS → TYO" (drawn as a route), "SUMMER TOUR", "DEMO NIGHT". About 12 letters at most.
  title: z.string(),
  // The line under it: "Lisbon to Tokyo", "Doors at 7". Empty = none.
  subtitle: z.string(),
  // Up to four small label/value pairs: Date, Seat, Gate, Time.
  fields: z.array(z.object({ label: z.string(), value: z.string() })).max(4),
  // The stub at the right end, which tears off: a label and a value ("Seat" / "14A").
  stub: z.object({ label: z.string(), value: z.string() }),
  // When the ticket slides up, and when the stub tears off (seconds into the clip). A tear at or past
  // the clip's end never happens.
  at: z.number().min(0),
  tearAt: z.number().min(0),
  // Centre of the ticket, in frame pixels down. The default sits on the chest.
  y: z.number().optional(),
});

const MAIN = 680;
const STUB = 240;
const H = 440;
const R = 30;
// The notches cut at the tear line, top and bottom.
const NOTCH = 26;
// Frames the stub takes to swing away and drop out of the frame.
const TEAR = 26;

// The main part's outline: rounded corners on the left, notches on the right where the stub joins.
const mainPath = `M ${R} 0 L ${MAIN - NOTCH} 0 A ${NOTCH} ${NOTCH} 0 0 0 ${MAIN} ${NOTCH} L ${MAIN} ${H - NOTCH} A ${NOTCH} ${NOTCH} 0 0 0 ${MAIN - NOTCH} ${H} L ${R} ${H} A ${R} ${R} 0 0 1 0 ${H - R} L 0 ${R} A ${R} ${R} 0 0 1 ${R} 0 Z`;
// The stub's: notches on the left, rounded corners on the right.
const stubPath = `M ${NOTCH} 0 L ${STUB - R} 0 A ${R} ${R} 0 0 1 ${STUB} ${R} L ${STUB} ${H - R} A ${R} ${R} 0 0 1 ${STUB - R} ${H} L ${NOTCH} ${H} A ${NOTCH} ${NOTCH} 0 0 0 0 ${H - NOTCH} L 0 ${NOTCH} A ${NOTCH} ${NOTCH} 0 0 0 ${NOTCH} 0 Z`;

const Field: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
    <div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: C.muted }}>{label}</div>
    <div style={{ fontFamily, fontSize: 40, fontWeight: 800, color: C.bg, whiteSpace: "nowrap" }}>{value}</div>
  </div>
);

// A ticket slides up and lands; on its cue the stub tears off along the perforation and drops away.
// For travel vlogs, events and launches.
export const Ticket: React.FC<z.infer<typeof ticketSchema>> = ({ bg, kind, title, subtitle, fields, stub, at, tearAt, y = 1060 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const start = Math.round(at * fps);
  const tear = Math.round(tearAt * fps);
  const enter = ramp(frame, start, 16, OVERSHOOT);
  // The stub swings down from its bottom corner, then falls out of the frame.
  const swing = interpolate(frame, [tear, tear + TEAR], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const jolt = frame >= tear ? Math.sin(Math.min(1, (frame - tear) / 10) * Math.PI) : 0;
  // "LIS → TYO" (or "LIS -> TYO") is drawn as a route, with an arrow between the two ends.
  const ends = title.split(/\s*(?:→|->)\s*/);
  const route = ends.length === 2 && ends[0] && ends[1] ? ends : null;
  const titleSize = Math.min(104, (MAIN - 90) / Math.max(4, (route ? ends.join("").length + 1.6 : [...title].length) * 0.66));
  return (
    <Stage bg={bg}>
      <AbsoluteFill style={{ opacity: frame < start ? 0 : 1 - exit }}>
        <div
          style={{
            position: "absolute",
            left: (1080 - MAIN - STUB) / 2,
            top: y - H / 2,
            width: MAIN + STUB,
            height: H,
            transform: `translateY(${(1 - enter) * 900}px) rotate(${(1 - enter) * -8 - 2 + jolt * -1.5}deg) scale(${1 - 0.1 * exit})`,
          }}
        >
          <div style={{ position: "absolute", left: 0, top: 0, width: MAIN, height: H, clipPath: `path("${mainPath}")`, background: C.text }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 84, background: C.accent, display: "flex", alignItems: "center", paddingLeft: 44 }}>
              <div style={{ fontFamily: MONO, fontSize: 28, fontWeight: 700, letterSpacing: 5, textTransform: "uppercase", color: C.text }}>{kind}</div>
            </div>
            <div style={{ position: "absolute", left: 44, right: 40, top: 108 }}>
              <div style={{ display: "flex", alignItems: "center", gap: titleSize * 0.22, fontFamily, fontSize: titleSize, fontWeight: 900, letterSpacing: -2, lineHeight: 1, color: C.bg, whiteSpace: "nowrap" }}>
                {route ? (
                  <>
                    <span>{route[0]}</span>
                    <svg width={titleSize * 0.8} height={titleSize * 0.6} viewBox="0 0 40 30">
                      <path d="M3 15 H33 M22 5 L35 15 L22 25" stroke={C.accent} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    </svg>
                    <span>{route[1]}</span>
                  </>
                ) : (
                  title
                )}
              </div>
              {subtitle ? <div style={{ marginTop: 10, fontFamily, fontSize: 36, fontWeight: 600, color: C.muted, whiteSpace: "nowrap" }}>{subtitle}</div> : null}
            </div>
            {fields.length ? (
              <div style={{ position: "absolute", left: 44, right: 40, bottom: 36, display: "grid", gridTemplateColumns: `repeat(${fields.length}, 1fr)`, gap: 18 }}>
                {fields.map((f, i) => (
                  <Field key={i} label={f.label} value={f.value} />
                ))}
              </div>
            ) : null}
            {/* The perforation */}
            {Array.from({ length: 13 }, (_, i) => (
              <div key={i} style={{ position: "absolute", left: MAIN - 5, top: NOTCH + 14 + i * ((H - NOTCH * 2 - 28) / 12) - 6, width: 6, height: 12, borderRadius: 3, background: C.line }} />
            ))}
          </div>
          <div
            style={{
              position: "absolute",
              left: MAIN,
              top: 0,
              width: STUB,
              height: H,
              transformOrigin: "0% 100%",
              transform: `translate(${swing * 120}px, ${swing * swing * 1500}px) rotate(${swing * 38}deg)`,
            }}
          >
            <div style={{ position: "absolute", inset: 0, clipPath: `path("${stubPath}")`, background: C.accent, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <div style={{ fontFamily: MONO, fontSize: 26, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase", color: C.text }}>{stub.label}</div>
              <div style={{ fontFamily, fontSize: Math.min(92, (STUB - 40) / Math.max(2, [...stub.value].length * 0.6)), fontWeight: 900, color: C.text, whiteSpace: "nowrap" }}>{stub.value}</div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
