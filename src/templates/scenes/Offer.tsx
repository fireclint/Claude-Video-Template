import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { EASE_IN, EASE_OUT, clamp, ramp, shake } from "../../shared/anim";
import { C, MONO, fontFamily } from "../../shared/theme";
import { CheckIcon } from "../../shared/ui";
import { Button, Scene, ZONE, pressAmount, useExit } from "../kit";

export const offerSchema = z.object({
  // A small line on top, such as the plan name. No made-up urgency ("only 3 left").
  eyebrow: z.string().optional(),
  product: z.string(),
  // The price as it should read, "$29". `was` is struck through: only use a real previous price.
  price: z.string(),
  was: z.string().optional(),
  // Under the price, such as "per month, cancel anytime".
  note: z.string().optional(),
  // Up to three short lines of what's included.
  features: z.array(z.string()).optional(),
  // The button: match the platform's button ("Shop now", "Sign up").
  cta: z.string(),
  // When the button gets tapped, in seconds into the clip.
  pressAt: z.number().optional(),
});

// The offer: product, a struck-through old price, the price slamming in, what's included, and the button.
export const Offer: React.FC<z.infer<typeof offerSchema>> = ({ eyebrow, product, price, was, note, features = [], cta, pressAt = 2.6 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const f = (s: number) => Math.round(s * fps);
  const top = ramp(frame, 0, 8, EASE_OUT);
  const name = ramp(frame, 3, 9, EASE_OUT);
  const wasIn = ramp(frame, 8, 6, EASE_OUT);
  const strike = ramp(frame, 13, 6, EASE_OUT);
  const slam = f(0.7);
  const fall = interpolate(frame, [slam, slam + 4], [1.7, 1], { ...clamp, easing: EASE_IN });
  const squash = frame >= slam + 4 ? 1 - 0.05 * Math.sin(interpolate(frame, [slam + 4, slam + 9], [0, 1], clamp) * Math.PI) : 1;
  const priceIn = ramp(frame, slam, 2);
  const noteIn = ramp(frame, slam + 8, 8, EASE_OUT);
  const btnIn = ramp(frame, f(1.5), 10, EASE_OUT);
  const press = pressAmount(frame, f(pressAt));
  const ripple = frame >= f(pressAt) + 2 ? ramp(frame, f(pressAt) + 2, 14, EASE_OUT) : 0;
  return (
    <Scene>
      <div
        style={{
          position: "absolute",
          left: ZONE.left,
          width: ZONE.width,
          top: ZONE.top + 10,
          height: ZONE.bottom - ZONE.top - 10,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: 1 - exit,
          transform: `translateY(${-exit * 20}px)`,
        }}
      >
        {eyebrow ? (
          <div
            style={{
              fontFamily: MONO,
              fontSize: 32,
              fontWeight: 600,
              color: C.accentLight,
              background: C.cardRaised,
              padding: "10px 26px",
              borderRadius: 999,
              opacity: top,
              transform: `translateY(${(1 - top) * 16}px)`,
            }}
          >
            {eyebrow}
          </div>
        ) : null}
        <div
          style={{
            marginTop: 26,
            fontFamily,
            fontSize: 104,
            fontWeight: 900,
            lineHeight: 1,
            letterSpacing: -3,
            textAlign: "center",
            opacity: name,
            transform: `translateY(${(1 - name) * 30}px)`,
          }}
        >
          {product}
        </div>
        <div style={{ marginTop: 34, height: 230, display: "flex", alignItems: "center", justifyContent: "center", gap: 40 }}>
          {was ? (
            <div style={{ position: "relative", fontFamily: MONO, fontSize: 88, fontWeight: 600, color: C.muted, opacity: wasIn }}>
              {was}
              <div
                style={{
                  position: "absolute",
                  left: -8,
                  right: -8,
                  top: "52%",
                  height: 10,
                  borderRadius: 5,
                  background: C.red,
                  transform: `rotate(-8deg) scaleX(${strike})`,
                  transformOrigin: "0 50%",
                }}
              />
            </div>
          ) : null}
          <div
            style={{
              fontFamily: MONO,
              fontSize: 210,
              fontWeight: 800,
              letterSpacing: -8,
              lineHeight: 1,
              color: C.highlight,
              opacity: priceIn,
              transform: `translateX(${shake(frame, slam + 4, 10, 8)}px) scale(${fall * squash})`,
            }}
          >
            {price}
          </div>
        </div>
        {note ? <div style={{ marginTop: 6, fontFamily: MONO, fontSize: 32, fontWeight: 500, color: C.muted, opacity: noteIn }}>{note}</div> : null}
        <div style={{ marginTop: 36, display: "flex", flexDirection: "column", gap: 16, alignItems: "flex-start" }}>
          {features.slice(0, 3).map((ft, i) => {
            const p = ramp(frame, f(1.0 + i * 0.18), 7, EASE_OUT);
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 16, opacity: p, transform: `translateY(${(1 - p) * 12}px)` }}>
                <CheckIcon size={40} color={C.green} />
                <div style={{ fontFamily, fontSize: 42, fontWeight: 700, letterSpacing: -0.4 }}>{ft}</div>
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", bottom: 0, opacity: btnIn, transform: `translateY(${(1 - btnIn) * 50}px)` }}>
          <Button label={cta} width={760} height={140} fontSize={58} press={press} ripple={ripple} />
        </div>
      </div>
    </Scene>
  );
};
