import React from "react";
import type { CalculateMetadataFunction } from "remotion";
import { z } from "zod";
import { Music, MusicBed, musicSchema } from "../shared/Music";

type Spoken = { startMs: number; endMs: number };
type Options<P> = {
  // The spoken words, for the music to dip under. By default the layout's own transcript.
  speech?: (p: P) => Spoken[] | null | undefined;
  // True when there's no voice at all, so the music can sit a little higher.
  alone?: (p: P) => boolean;
};

const transcript = (p: unknown) => (p as { measured?: { captions?: Spoken[] } }).measured?.captions ?? null;

// A full-video template with a `music` prop added: light background music under the whole thing,
// dipping under the voice (see shared/Music.tsx). Gives back the schema, component and
// calculateMetadata to hand to a <Composition>.
export const withMusic = <T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
  Comp: React.FC<z.infer<z.ZodObject<T>>>,
  calc: CalculateMetadataFunction<z.infer<z.ZodObject<T>>>,
  options: Options<z.infer<z.ZodObject<T>>> = {},
) => {
  type Base = z.infer<z.ZodObject<T>>;
  const full = schema.extend({ music: musicSchema });
  type Props = z.infer<typeof full>;
  const component: React.FC<Props> = (p) => {
    const base = p as unknown as Base;
    const { music } = p as unknown as { music: Music };
    return (
      <>
        <Comp {...base} />
        <MusicBed music={music} speech={(options.speech ?? transcript)(base)} alone={options.alone?.(base)} />
      </>
    );
  };
  const calculateMetadata: CalculateMetadataFunction<Props> = async (o) => {
    const r = await calc(o as unknown as Parameters<typeof calc>[0]);
    const { music } = o.props as unknown as { music: Music };
    return { ...r, props: { ...o.props, ...(r.props ?? {}), music } as Props };
  };
  return { schema: full, component, calculateMetadata };
};
