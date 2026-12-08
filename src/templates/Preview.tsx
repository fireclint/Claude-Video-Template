import React from "react";
import { AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { Layout, SPLIT_SHIFT, SplitPanel, SplitShift } from "../shared/layout";
import { C } from "../shared/theme";
import { CATALOG, TEMPLATES, TemplateId } from "./registry";

export const templatePreviewSchema = z.object({
  id: z.string(),
});

const FOOTAGE = "starter/aroll.mp4";
const footageStyle: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover" };

// An overlay template over the starter's stand-in footage, the way it sits in a real video: straight over
// the speaker (FACE), on the panel above them (SPLIT), or, for a transition, over a cut to another shot
// at its midpoint (the same footage, later, flipped and closer, so the cut shows). Used for the gallery.
export const TemplatePreview: React.FC<z.infer<typeof templatePreviewSchema>> = ({ id }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const def = TEMPLATES[id as TemplateId];
  const info = CATALOG[id as TemplateId] as { preview?: string };
  const layout: Layout = [{ at: 0, mode: info.preview === "split" ? "split" : "face", instant: true }];
  const afterCut = info.preview === "transition" && frame >= Math.floor(durationInFrames / 2);
  const Comp = def.component as React.FC<Record<string, unknown>>;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <SplitShift layout={layout} shift={SPLIT_SHIFT}>
        {afterCut ? (
          <AbsoluteFill style={{ transform: "scaleX(-1) scale(1.35)", transformOrigin: "50% 30%" }}>
            <OffthreadVideo src={staticFile(FOOTAGE)} muted trimBefore={150} style={footageStyle} />
          </AbsoluteFill>
        ) : (
          <OffthreadVideo src={staticFile(FOOTAGE)} muted style={footageStyle} />
        )}
      </SplitShift>
      <SplitPanel layout={layout} />
      <Comp {...def.defaultProps} />
    </AbsoluteFill>
  );
};
