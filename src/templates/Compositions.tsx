import React from "react";
import { Composition, Folder } from "remotion";
import { LIGHT_MUSIC, Music, NO_MUSIC } from "../shared/Music";
import { GraphicFolders } from "../shared/register";
import { FPS, HEIGHT, WIDTH } from "../shared/theme";
import { Ad15, ad15Schema, calcAd15 } from "./Ad15";
import { Audiogram, audiogramSchema, calcAudiogram } from "./layouts/Audiogram";
import { BRoll, bRollSchema, calcBRoll } from "./layouts/BRoll";
import { Captions, calcCaptions, captionsSchema } from "./layouts/Captions";
import { ChatStory, calcChatStory, chatStorySchema } from "./layouts/ChatStory";
import { DayInLife, calcDayInLife, dayInLifeSchema } from "./layouts/DayInLife";
import { FacelessStory, calcFacelessStory, facelessStorySchema } from "./layouts/FacelessStory";
import { FreezeFrame, calcFreezeFrame, freezeFrameSchema, shiftByFreezes } from "./layouts/FreezeFrame";
import { HowTo, calcHowTo, howToSchema } from "./layouts/HowTo";
import { PhotoDump, calcPhotoDump, photoDumpSchema } from "./layouts/PhotoDump";
import { Quiz, calcQuiz, quizSchema } from "./layouts/Quiz";
import { TierList, calcTierList, tierListSchema } from "./layouts/TierList";
import { TopCaption, calcTopCaption, topCaptionSchema } from "./layouts/TopCaption";
import { Workout, calcWorkout, workoutSchema } from "./layouts/Workout";
import { BeforeAfter, beforeAfterSchema, calcBeforeAfter } from "./layouts/BeforeAfter";
import { DemoSplit, calcDemoSplit, demoSplitSchema } from "./layouts/DemoSplit";
import { Duet, calcDuet, duetSchema } from "./layouts/Duet";
import { Listicle, calcListicle, listicleSchema } from "./layouts/Listicle";
import { PhoneDemo, calcPhoneDemo, phoneDemoSchema } from "./layouts/PhoneDemo";
import { FaceBubble, calcFaceBubble, faceBubbleSchema } from "./layouts/FaceBubble";
import { GreenScreen, calcGreenScreen, greenScreenSchema } from "./layouts/GreenScreen";
import { LandscapeClip, calcLandscapeClip, landscapeClipSchema } from "./layouts/LandscapeClip";
import { TwoUp, calcTwoUp, twoUpSchema } from "./layouts/TwoUp";
import { BackdropSwap, backdropSwapSchema, calcBackdropSwap } from "./layouts/BackdropSwap";
import { ClipCarousel, calcClipCarousel, clipCarouselSchema } from "./layouts/ClipCarousel";
import { GridDive, calcGridDive, gridDiveSchema } from "./layouts/GridDive";
import { PickOne, calcPickOne, pickOneSchema } from "./layouts/PickOne";
import { FactsReel, calcFactsReel, factsReelSchema } from "./layouts/FactsReel";
import { NewsRecap, calcNewsRecap, newsRecapSchema } from "./layouts/NewsRecap";
import { ZoomThrough, calcZoomThrough, zoomThroughSchema } from "./layouts/ZoomThrough";
import { QnA, calcQnA, qnaSchema } from "./layouts/QnA";
import { TemplatePreview, templatePreviewSchema } from "./Preview";
import {
  AD15_DEFAULTS,
  AUDIOGRAM_DEFAULTS,
  BACKDROP_SWAP_DEFAULTS,
  CLIP_CAROUSEL_DEFAULTS,
  GRID_DIVE_DEFAULTS,
  PICK_ONE_DEFAULTS,
  NEWS_RECAP_DEFAULTS,
  FACTS_REEL_DEFAULTS,
  ZOOM_THROUGH_DEFAULTS,
  QNA_DEFAULTS,
  CAPTIONS_DEFAULTS,
  CAPTION_IDS,
  CHAT_STORY_DEFAULTS,
  DAY_IN_LIFE_DEFAULTS,
  FACELESS_STORY_DEFAULTS,
  FREEZE_FRAME_DEFAULTS,
  HOW_TO_DEFAULTS,
  PHOTO_DUMP_DEFAULTS,
  QUIZ_DEFAULTS,
  TIER_LIST_DEFAULTS,
  TOP_CAPTION_DEFAULTS,
  WORKOUT_DEFAULTS,
  BEFORE_AFTER_DEFAULTS,
  B_ROLL_DEFAULTS,
  DEMO_FULL_DEFAULTS,
  DEMO_SPLIT_DEFAULTS,
  DUET_DEFAULTS,
  FACE_BUBBLE_DEFAULTS,
  GREEN_SCREEN_DEFAULTS,
  LANDSCAPE_CLIP_DEFAULTS,
  LISTICLE_DEFAULTS,
  PHONE_DEMO_DEFAULTS,
  TEMPLATES,
  TWO_UP_DEFAULTS,
  TemplateId,
} from "./registry";
import { withMusic } from "./withMusic";

const overlayIds = (Object.keys(TEMPLATES) as TemplateId[]).filter((id) => TEMPLATES[id].kind === "overlay");

// The background music each full video starts with (see shared/Music.tsx). Set `music.src` to ""
// in Studio for none. Clips that bring their own sound (podcasts, someone else's video, a meme clip,
// an audio clip) start without.
const CALM = LIGHT_MUSIC;
const LOFI: Music = { ...LIGHT_MUSIC, src: "music/lofi.wav" };
const BRIGHT: Music = { ...LIGHT_MUSIC, src: "music/bright.wav" };

// Each full video, wrapped so it takes a `music` prop.
const ad15 = withMusic(ad15Schema, Ad15, calcAd15, { alone: () => true });
const demoSplit = withMusic(demoSplitSchema, DemoSplit, calcDemoSplit);
const greenScreen = withMusic(greenScreenSchema, GreenScreen, calcGreenScreen);
const faceBubble = withMusic(faceBubbleSchema, FaceBubble, calcFaceBubble);
const landscapeClip = withMusic(landscapeClipSchema, LandscapeClip, calcLandscapeClip);
const twoUp = withMusic(twoUpSchema, TwoUp, calcTwoUp);
const duet = withMusic(duetSchema, Duet, calcDuet);
const beforeAfter = withMusic(beforeAfterSchema, BeforeAfter, calcBeforeAfter);
const bRoll = withMusic(bRollSchema, BRoll, calcBRoll);
const phoneDemo = withMusic(phoneDemoSchema, PhoneDemo, calcPhoneDemo);
const listicle = withMusic(listicleSchema, Listicle, calcListicle);
const facelessStory = withMusic(facelessStorySchema, FacelessStory, calcFacelessStory);
const chatStory = withMusic(chatStorySchema, ChatStory, calcChatStory, { alone: (p) => !p.voice });
const audiogram = withMusic(audiogramSchema, Audiogram, calcAudiogram, {
  speech: (p) => p.measured?.captions.map((w) => ({ startMs: w.startMs - p.start * 1000, endMs: w.endMs - p.start * 1000 })),
});
const topCaption = withMusic(topCaptionSchema, TopCaption, calcTopCaption);
const dayInLife = withMusic(dayInLifeSchema, DayInLife, calcDayInLife);
const howTo = withMusic(howToSchema, HowTo, calcHowTo);
const workout = withMusic(workoutSchema, Workout, calcWorkout);
const tierList = withMusic(tierListSchema, TierList, calcTierList);
const quiz = withMusic(quizSchema, Quiz, calcQuiz);
const freezeFrame = withMusic(freezeFrameSchema, FreezeFrame, calcFreezeFrame, { speech: (p) => shiftByFreezes(p.measured?.captions ?? [], p.freezes) });
// The two built from your pictures and clips, with no talking head, play their music fuller when there's no voiceover.
const clipCarousel = withMusic(clipCarouselSchema, ClipCarousel, calcClipCarousel, { alone: (p) => !p.voice });
const backdropSwap = withMusic(backdropSwapSchema, BackdropSwap, calcBackdropSwap);
const gridDive = withMusic(gridDiveSchema, GridDive, calcGridDive, { alone: (p) => !p.voice });
const pickOne = withMusic(pickOneSchema, PickOne, calcPickOne);
const newsRecap = withMusic(newsRecapSchema, NewsRecap, calcNewsRecap);
const factsReel = withMusic(factsReelSchema, FactsReel, calcFactsReel, { alone: (p) => !p.voice });
const zoomThrough = withMusic(zoomThroughSchema, ZoomThrough, calcZoomThrough, { alone: (p) => !p.voice });
const qna = withMusic(qnaSchema, QnA, calcQnA);
const captions = withMusic(captionsSchema, Captions, calcCaptions);

const SIZE = { durationInFrames: 10 * FPS, fps: FPS, width: WIDTH, height: HEIGHT };

// The template library in Studio: open any one, edit its words and numbers in the right-hand panel,
// and render it on its own (./render.sh templates <id>) or use it in a video's plan.ts.
export const TemplateCompositions: React.FC = () => (
  <Folder name="templates">
    <Composition id="Template-Ad15" {...ad15} defaultProps={{ ...AD15_DEFAULTS, music: BRIGHT }} {...SIZE} durationInFrames={15 * FPS} />
    {/* Layouts: your own footage, framed. They size themselves to the files they're given. */}
    <Folder name="templates-Layouts">
      <Composition id="Template-DemoSplit" {...demoSplit} defaultProps={{ ...DEMO_SPLIT_DEFAULTS, music: CALM }} {...SIZE} />
      <Composition id="Template-DemoFull" {...demoSplit} defaultProps={{ ...DEMO_FULL_DEFAULTS, music: CALM }} {...SIZE} />
      <Composition id="Template-GreenScreen" {...greenScreen} defaultProps={{ ...GREEN_SCREEN_DEFAULTS, music: CALM }} {...SIZE} />
      <Composition id="Template-FaceBubble" {...faceBubble} defaultProps={{ ...FACE_BUBBLE_DEFAULTS, music: CALM }} {...SIZE} />
      <Composition id="Template-LandscapeClip" {...landscapeClip} defaultProps={{ ...LANDSCAPE_CLIP_DEFAULTS, music: NO_MUSIC }} {...SIZE} />
      <Composition id="Template-TwoUp" {...twoUp} defaultProps={{ ...TWO_UP_DEFAULTS, music: NO_MUSIC }} {...SIZE} />
      <Composition id="Template-Duet" {...duet} defaultProps={{ ...DUET_DEFAULTS, music: NO_MUSIC }} {...SIZE} />
      <Composition id="Template-BeforeAfter" {...beforeAfter} defaultProps={{ ...BEFORE_AFTER_DEFAULTS, music: CALM }} {...SIZE} />
      <Composition id="Template-BRoll" {...bRoll} defaultProps={{ ...B_ROLL_DEFAULTS, music: CALM }} {...SIZE} />
      <Composition id="Template-PhoneDemo" {...phoneDemo} defaultProps={{ ...PHONE_DEMO_DEFAULTS, music: CALM }} {...SIZE} />
      <Composition id="Template-Listicle" {...listicle} defaultProps={{ ...LISTICLE_DEFAULTS, music: BRIGHT }} {...SIZE} />
      <Composition id="Template-FacelessStory" {...facelessStory} defaultProps={{ ...FACELESS_STORY_DEFAULTS, music: CALM }} {...SIZE} />
      <Composition id="Template-ChatStory" {...chatStory} defaultProps={{ ...CHAT_STORY_DEFAULTS, music: LOFI }} {...SIZE} />
      <Composition id="Template-Audiogram" {...audiogram} defaultProps={{ ...AUDIOGRAM_DEFAULTS, music: NO_MUSIC }} {...SIZE} />
      <Composition id="Template-TopCaption" {...topCaption} defaultProps={{ ...TOP_CAPTION_DEFAULTS, music: NO_MUSIC }} {...SIZE} />
      {/* The photo dump has its own `music` (a song, to cut on its beats), so it isn't wrapped. */}
      <Composition id="Template-PhotoDump" component={PhotoDump} schema={photoDumpSchema} defaultProps={PHOTO_DUMP_DEFAULTS} calculateMetadata={calcPhotoDump} {...SIZE} />
      <Composition id="Template-DayInLife" {...dayInLife} defaultProps={{ ...DAY_IN_LIFE_DEFAULTS, music: LOFI }} {...SIZE} />
      <Composition id="Template-HowTo" {...howTo} defaultProps={{ ...HOW_TO_DEFAULTS, music: LOFI }} {...SIZE} />
      <Composition id="Template-Workout" {...workout} defaultProps={{ ...WORKOUT_DEFAULTS, music: BRIGHT }} {...SIZE} />
      <Composition id="Template-TierList" {...tierList} defaultProps={{ ...TIER_LIST_DEFAULTS, music: BRIGHT }} {...SIZE} />
      <Composition id="Template-Quiz" {...quiz} defaultProps={{ ...QUIZ_DEFAULTS, music: BRIGHT }} {...SIZE} />
      <Composition id="Template-FreezeFrame" {...freezeFrame} defaultProps={{ ...FREEZE_FRAME_DEFAULTS, music: CALM }} {...SIZE} />
      <Composition id="Template-ClipCarousel" {...clipCarousel} defaultProps={{ ...CLIP_CAROUSEL_DEFAULTS, music: BRIGHT }} {...SIZE} />
      <Composition id="Template-BackdropSwap" {...backdropSwap} defaultProps={{ ...BACKDROP_SWAP_DEFAULTS, music: CALM }} {...SIZE} />
      <Composition id="Template-GridDive" {...gridDive} defaultProps={{ ...GRID_DIVE_DEFAULTS, music: LOFI }} {...SIZE} />
      <Composition id="Template-PickOne" {...pickOne} defaultProps={{ ...PICK_ONE_DEFAULTS, music: BRIGHT }} {...SIZE} />
      <Composition id="Template-NewsRecap" {...newsRecap} defaultProps={{ ...NEWS_RECAP_DEFAULTS, music: LOFI }} {...SIZE} />
      <Composition id="Template-FactsReel" {...factsReel} defaultProps={{ ...FACTS_REEL_DEFAULTS, music: CALM }} {...SIZE} />
      <Composition id="Template-ZoomThrough" {...zoomThrough} defaultProps={{ ...ZOOM_THROUGH_DEFAULTS, music: BRIGHT }} {...SIZE} />
      <Composition id="Template-QnA" {...qna} defaultProps={{ ...QNA_DEFAULTS, music: LOFI }} {...SIZE} />
    </Folder>
    {/* Caption looks: the same clip with each style. Any layout with captions takes a `look`. */}
    <Folder name="templates-Captions">
      {CAPTION_IDS.map((id) => (
        <Composition key={id} id={id} {...captions} defaultProps={{ ...CAPTIONS_DEFAULTS[id], music: CALM }} {...SIZE} />
      ))}
    </Folder>
    <GraphicFolders video="templates" gfx={TEMPLATES} />
    <Folder name="templates-Previews">
      {overlayIds.map((id) => (
        <Composition
          key={id}
          id={`Preview-${id}`}
          component={TemplatePreview}
          schema={templatePreviewSchema}
          defaultProps={{ id }}
          durationInFrames={Math.round(TEMPLATES[id].seconds * FPS)}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
      ))}
    </Folder>
  </Folder>
);
