import React from "react";
import { Freeze, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { z } from "zod";
import { PhotoStandIn } from "./layouts/PhotoStandIn";
import { isVideo } from "./layouts/kit";

// Shared by the picture galleries (PhotoMarquee, BarrelReel, Coverflow, TiltedWall, PhotoHelix).

// The shape of each picture in a gallery, as width over height.
export const shapeSchema = z.enum(["portrait", "square", "landscape"]);
export const SHAPES = { portrait: 0.8, square: 1, landscape: 1.5 } as const;

// One of the user's pictures or clips in public/, covering w×h. A clip shows a still from a second in,
// and plays (muted) from `liveFrom` (a frame) when that's given. With no file, a stand-in landscape;
// `i` picks which, so neighbours look different.
export const Picture: React.FC<{ src: string; w: number; h: number; i: number; liveFrom?: number }> = ({ src, w, h, i, liveFrom }) => {
  const frame = useCurrentFrame();
  const fill: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: w, height: h, objectFit: "cover" };
  if (!src) return <PhotoStandIn width={w} height={h} variant={i} label={w < 320 ? "" : `Stand-in · picture ${i + 1}`} />;
  if (!isVideo(src)) return <Img src={staticFile(src)} style={fill} />;
  const clip = <OffthreadVideo src={staticFile(src)} muted style={fill} />;
  if (liveFrom !== undefined && Number.isFinite(liveFrom) && frame >= liveFrom) {
    return (
      <Sequence from={liveFrom} layout="none">
        {clip}
      </Sequence>
    );
  }
  return <Freeze frame={30}>{clip}</Freeze>;
};

export const mod = (a: number, n: number) => ((a % n) + n) % n;
