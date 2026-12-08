import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Html5Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_OUT, OVERSHOOT, ramp } from "../../shared/anim";
import { C, FPS, MONO, SAFE_BOTTOM, SAFE_TOP, fontFamily } from "../../shared/theme";
import { measuredFile, probe } from "./kit";

// A story told as a text conversation, full screen: messages arrive one by one, the other person's after
// a few typing dots, and the chat scrolls as it fills. For skits and stories. Only real conversations
// (shared with permission) or ones that are clearly made up: never a fake chat passed off as real.

const message = z.object({
  from: z.enum(["me", "them"]),
  text: z.string(),
  // When it appears, in seconds.
  at: z.number().min(0),
});

export const chatStorySchema = z.object({
  sfx: z.boolean(),
  // Who you're talking to, at the top. Status: "online", "typing…", or empty.
  contact: z.object({ name: z.string(), status: z.string() }),
  messages: z.array(message),
  // Seconds of typing dots before each of their messages.
  typing: z.number().min(0).max(3),
  // A voiceover reading it out, or music: an audio or video file in public/. Empty = none.
  voice: z.string(),
  // Length in seconds. 0 = the voiceover's length, or 2 seconds after the last message.
  seconds: z.number().min(0),
  measured: z.object({ voice: measuredFile.nullable() }).optional(),
});

export type ChatStoryProps = z.infer<typeof chatStorySchema>;

export const calcChatStory: CalculateMetadataFunction<ChatStoryProps> = async ({ props }) => {
  const voice = await probe(props.voice);
  const last = Math.max(0, ...props.messages.map((m) => m.at));
  const seconds = props.seconds > 0 ? props.seconds : Math.max(voice?.seconds ?? 0, last + 2);
  return { durationInFrames: Math.max(1, Math.round(seconds * FPS)), props: { ...props, measured: { voice } } };
};

const HEADER = { top: SAFE_TOP, height: 120 };
const AREA = { top: HEADER.top + HEADER.height + 10, bottom: SAFE_BOTTOM - 10 };
const FONT = 42;
const LINE = FONT * 1.25;
const MAX_W = 720;
const PAD_Y = 22;
// Roughly how many characters fit on a line of a bubble: used to guess its height for scrolling.
const PER_LINE = 25;

const lines = (text: string) => {
  let n = 1;
  let len = 0;
  for (const word of text.split(/\s+/)) {
    if (len && len + 1 + word.length > PER_LINE) {
      n++;
      len = word.length;
    } else len += (len ? 1 : 0) + word.length;
  }
  return n;
};
const height = (text: string) => lines(text) * LINE + PAD_Y * 2;
const gapBefore = (msgs: ChatStoryProps["messages"], i: number) => (i === 0 ? 0 : msgs[i - 1].from === msgs[i].from ? 10 : 26);

const Dots: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", gap: 10, padding: "4px 6px" }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ width: 16, height: 16, borderRadius: 8, background: C.muted, transform: `translateY(${Math.sin((frame - i * 4) / 3.2) * 5}px)` }} />
      ))}
    </div>
  );
};

const Bubble: React.FC<{ from: "me" | "them"; pop: number; children: React.ReactNode }> = ({ from, pop, children }) => {
  const me = from === "me";
  return (
    <div style={{ display: "flex", justifyContent: me ? "flex-end" : "flex-start" }}>
      <div
        style={{
          maxWidth: MAX_W,
          padding: `${PAD_Y}px 30px`,
          borderRadius: 36,
          [me ? "borderBottomRightRadius" : "borderBottomLeftRadius"]: 10,
          background: me ? C.accent : C.cardRaised,
          color: C.text,
          fontSize: FONT,
          fontWeight: 500,
          lineHeight: `${LINE}px`,
          opacity: Math.min(1, pop * 3),
          transform: `scale(${0.7 + 0.3 * pop})`,
          transformOrigin: me ? "100% 100%" : "0% 100%",
        }}
      >
        {children}
      </div>
    </div>
  );
};

export const ChatStory: React.FC<ChatStoryProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const msgs = p.messages;
  const typingFrames = Math.round(p.typing * fps);
  const shown = msgs.filter((m) => frame >= Math.round(m.at * fps));
  // Their next message's typing dots, if they're due.
  const next = msgs[shown.length];
  const typing = next && next.from === "them" && typingFrames > 0 && frame >= Math.round(next.at * fps) - typingFrames ? next : null;

  // A message at 0 seconds is already there on the first frame.
  const arrive = (at: number, easing = EASE_OUT) => (at <= 0 ? 1 : ramp(frame, at * fps, 8, easing));
  // How tall the chat is, eased as each message arrives, so the scroll glides rather than jumps.
  let content = 0;
  msgs.forEach((m, i) => {
    content += (gapBefore(msgs, i) + height(m.text)) * arrive(m.at);
  });
  if (typing) content += (gapBefore(msgs, shown.length) + 60 + PAD_Y * 2) * ramp(frame, typing.at * fps - typingFrames, 6, EASE_OUT);
  const area = AREA.bottom - AREA.top - 60;
  const scroll = Math.max(0, content - area);

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      {/* The conversation */}
      <div style={{ position: "absolute", left: 0, right: 0, top: AREA.top, height: AREA.bottom - AREA.top, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 44, right: 44, top: 0, transform: `translateY(${-scroll}px)` }}>
          <div style={{ textAlign: "center", fontFamily: MONO, fontSize: 24, color: C.muted, height: 60, lineHeight: "40px" }}>Today</div>
          {shown.map((m, i) => (
            <div key={i} style={{ marginTop: gapBefore(msgs, i) }}>
              <Bubble from={m.from} pop={arrive(m.at, OVERSHOOT)}>
                {m.text}
              </Bubble>
            </div>
          ))}
          {typing ? (
            <div style={{ marginTop: gapBefore(msgs, shown.length) }}>
              <Bubble from="them" pop={ramp(frame, typing.at * fps - typingFrames, 6, OVERSHOOT)}>
                <div style={{ height: LINE, display: "flex", alignItems: "center" }}>
                  <Dots />
                </div>
              </Bubble>
            </div>
          ) : null}
        </div>
      </div>

      {/* Who it's with */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: HEADER.top + HEADER.height, background: C.card, borderBottom: `2px solid ${C.line}` }}>
        <div style={{ position: "absolute", left: 44, right: 44, top: HEADER.top + 14, display: "flex", alignItems: "center", gap: 22 }}>
          <svg width={34} height={34} viewBox="0 0 24 24" fill="none">
            <path d="M15 5l-7 7 7 7" stroke={C.accentLight} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ width: 84, height: 84, borderRadius: 42, background: C.cardRaised, border: `2px solid ${C.line}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 800 }}>
            {(p.contact.name.trim()[0] ?? "?").toUpperCase()}
          </div>
          <div>
            <div style={{ fontSize: 42, fontWeight: 800, letterSpacing: -0.5 }}>{p.contact.name}</div>
            {p.contact.status ? (
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: MONO, fontSize: 26, color: C.muted, marginTop: 2 }}>
                {p.contact.status === "online" ? <div style={{ width: 14, height: 14, borderRadius: 7, background: C.green }} /> : null}
                {typing ? "typing…" : p.contact.status}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* The box you'd type in */}
      <div style={{ position: "absolute", left: 44, right: 44, top: SAFE_BOTTOM + 14, display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{ flex: 1, height: 84, borderRadius: 42, border: `2px solid ${C.line}`, background: C.card, display: "flex", alignItems: "center", paddingLeft: 34, fontSize: 36, color: C.muted }}>Message</div>
        <div style={{ width: 84, height: 84, borderRadius: 42, background: C.accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width={40} height={40} viewBox="0 0 24 24" fill="none">
            <path d="M12 19V6M6 11.5l6-6 6 6" stroke={C.text} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>

      {p.voice ? <Html5Audio src={staticFile(p.voice)} /> : null}
      {p.sfx
        ? msgs.map((m, i) => (
            <Sequence key={i} name="sfx pop" from={Math.round(m.at * fps)} layout="none">
              <Audio src={staticFile("sfx/pop.wav")} volume={m.from === "them" ? 0.35 : 0.22} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};
