import React from "react";
import { C, MONO, fontFamily } from "../../shared/theme";

// A stand-in for a tall screenshot or a phone screen recording, so the full-screen layouts show
// something before a real file is dropped in: a generic web page, taller than the frame so it can
// scroll. It says it's a stand-in in every section. Drawn at PAGE size.
export const PAGE = { width: 1080, height: 3000 };

const Bar: React.FC<{ w: number; h?: number; color?: string; top?: number }> = ({ w, h = 22, color = C.cardRaised, top = 0 }) => (
  <div style={{ width: w, height: h, borderRadius: h / 2, background: color, marginTop: top }} />
);

const Eyebrow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontFamily: MONO, fontSize: 28, fontWeight: 700, letterSpacing: 4, color: C.accentLight, textTransform: "uppercase" }}>{children}</div>
);

const Section: React.FC<{ top: number; children: React.ReactNode }> = ({ top, children }) => (
  <div style={{ position: "absolute", left: 80, right: 80, top }}>{children}</div>
);

export const PageStandIn: React.FC<{ width: number; height: number }> = ({ width, height }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width, height, overflow: "hidden", background: C.card }}>
    <div style={{ position: "absolute", left: 0, top: 0, ...PAGE, transform: `scale(${width / PAGE.width}, ${height / PAGE.height})`, transformOrigin: "0 0", fontFamily, color: C.text }}>
      {/* Nav */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 150, background: C.bg, borderBottom: `2px solid ${C.line}` }}>
        <div style={{ position: "absolute", left: 80, top: 46, width: 60, height: 60, borderRadius: 16, background: C.accent }} />
        <div style={{ position: "absolute", right: 80, top: 62, display: "flex", gap: 30 }}>
          <Bar w={110} />
          <Bar w={110} />
          <Bar w={150} color={C.accent} />
        </div>
      </div>

      {/* Hero */}
      <Section top={300}>
        <Eyebrow>Stand-in page</Eyebrow>
        <div style={{ fontSize: 96, fontWeight: 900, letterSpacing: -3, lineHeight: 1.02, marginTop: 22 }}>Your screenshot goes here</div>
        <Bar w={760} top={40} />
        <Bar w={620} top={20} />
        <div style={{ display: "flex", gap: 26, marginTop: 50 }}>
          <div style={{ width: 330, height: 110, borderRadius: 55, background: C.accent }} />
          <div style={{ width: 290, height: 110, borderRadius: 55, border: `4px solid ${C.line}`, boxSizing: "border-box" }} />
        </div>
      </Section>

      {/* Picture */}
      <Section top={1000}>
        <div style={{ height: 560, borderRadius: 34, background: C.bg, border: `2px solid ${C.line}`, position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 70, top: 70, width: 300, height: 300, borderRadius: 150, background: C.accent }} />
          <div style={{ position: "absolute", right: 70, top: 120, width: 400, height: 46, borderRadius: 23, background: C.cardRaised }} />
          <div style={{ position: "absolute", right: 70, top: 200, width: 300, height: 46, borderRadius: 23, background: C.line }} />
          <div style={{ position: "absolute", left: 70, right: 70, bottom: 70, height: 60, borderRadius: 30, background: C.cardRaised }} />
        </div>
      </Section>

      {/* Features */}
      <Section top={1700}>
        <Eyebrow>Stand-in · features</Eyebrow>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 40, marginTop: i ? 50 : 40 }}>
            <div style={{ width: 120, height: 120, borderRadius: 30, background: i === 0 ? C.accent : C.cardRaised, flexShrink: 0 }} />
            <div>
              <Bar w={520 - i * 60} h={34} color={C.line} />
              <Bar w={600 - i * 40} top={20} />
              <Bar w={430 - i * 30} top={14} />
            </div>
          </div>
        ))}
      </Section>

      {/* Plans */}
      <Section top={2330}>
        <Eyebrow>Stand-in · plans</Eyebrow>
        <div style={{ display: "flex", gap: 30, marginTop: 40 }}>
          {[0, 1].map((i) => (
            <div
              key={i}
              style={{
                flex: 1,
                height: 420,
                borderRadius: 34,
                background: C.bg,
                border: `4px solid ${i ? C.accent : C.line}`,
                boxSizing: "border-box",
                padding: 44,
              }}
            >
              <Bar w={180} h={30} color={C.line} />
              <Bar w={240} h={80} color={i ? C.accent : C.cardRaised} top={34} />
              <Bar w={300} top={44} />
              <Bar w={250} top={18} />
              <Bar w={280} top={18} />
            </div>
          ))}
        </div>
      </Section>

      {/* Footer */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 150, background: C.bg, borderTop: `2px solid ${C.line}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: MONO, fontSize: 28, color: C.muted }}>Stand-in · your screenshot or recording goes here</div>
      </div>
    </div>
  </div>
);
