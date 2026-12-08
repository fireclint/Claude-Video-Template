import React from "react";
import { Composition, Folder } from "remotion";
import { GraphicFolders } from "../shared/register";
import { FPS, HEIGHT, WIDTH } from "../shared/theme";
import { Ad15, ad15Schema, calcAd15 } from "./Ad15";
import { Audiogram, audiogramSchema, calcAudiogram } from "./layouts/Audiogram";
import { BRoll, bRollSchema, calcBRoll } from "./layouts/BRoll";
import { Captions, calcCaptions, captionsSchema } from "./layouts/Captions";
import { ChatStory, calcChatStory, chatStorySchema } from "./layouts/ChatStory";
import { DayInLife, calcDayInLife, dayInLifeSchema } from "./layouts/DayInLife";
import { FacelessStory, calcFacelessStory, facelessStorySchema } from "./layouts/FacelessStory";
import { FreezeFrame, calcFreezeFrame, freezeFrameSchema } from "./layouts/FreezeFrame";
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
import { TemplatePreview, templatePreviewSchema } from "./Preview";
import {
  AD15_DEFAULTS,
  AUDIOGRAM_DEFAULTS,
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

const overlayIds = (Object.keys(TEMPLATES) as TemplateId[]).filter((id) => TEMPLATES[id].kind === "overlay");

// The template library in Studio: open any one, edit its words and numbers in the right-hand panel,
// and render it on its own (./render.sh templates <id>) or use it in a video's plan.ts.
export const TemplateCompositions: React.FC = () => (
  <Folder name="templates">
    <Composition
      id="Template-Ad15"
      component={Ad15}
      schema={ad15Schema}
      defaultProps={AD15_DEFAULTS}
      calculateMetadata={calcAd15}
      durationInFrames={15 * FPS}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    {/* Layouts: your own footage, framed. They size themselves to the files they're given. */}
    <Folder name="templates-Layouts">
      <Composition
        id="Template-DemoSplit"
        component={DemoSplit}
        schema={demoSplitSchema}
        defaultProps={DEMO_SPLIT_DEFAULTS}
        calculateMetadata={calcDemoSplit}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-DemoFull"
        component={DemoSplit}
        schema={demoSplitSchema}
        defaultProps={DEMO_FULL_DEFAULTS}
        calculateMetadata={calcDemoSplit}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-GreenScreen"
        component={GreenScreen}
        schema={greenScreenSchema}
        defaultProps={GREEN_SCREEN_DEFAULTS}
        calculateMetadata={calcGreenScreen}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-FaceBubble"
        component={FaceBubble}
        schema={faceBubbleSchema}
        defaultProps={FACE_BUBBLE_DEFAULTS}
        calculateMetadata={calcFaceBubble}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-LandscapeClip"
        component={LandscapeClip}
        schema={landscapeClipSchema}
        defaultProps={LANDSCAPE_CLIP_DEFAULTS}
        calculateMetadata={calcLandscapeClip}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-TwoUp"
        component={TwoUp}
        schema={twoUpSchema}
        defaultProps={TWO_UP_DEFAULTS}
        calculateMetadata={calcTwoUp}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-Duet"
        component={Duet}
        schema={duetSchema}
        defaultProps={DUET_DEFAULTS}
        calculateMetadata={calcDuet}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-BeforeAfter"
        component={BeforeAfter}
        schema={beforeAfterSchema}
        defaultProps={BEFORE_AFTER_DEFAULTS}
        calculateMetadata={calcBeforeAfter}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-BRoll"
        component={BRoll}
        schema={bRollSchema}
        defaultProps={B_ROLL_DEFAULTS}
        calculateMetadata={calcBRoll}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-PhoneDemo"
        component={PhoneDemo}
        schema={phoneDemoSchema}
        defaultProps={PHONE_DEMO_DEFAULTS}
        calculateMetadata={calcPhoneDemo}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-Listicle"
        component={Listicle}
        schema={listicleSchema}
        defaultProps={LISTICLE_DEFAULTS}
        calculateMetadata={calcListicle}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-FacelessStory"
        component={FacelessStory}
        schema={facelessStorySchema}
        defaultProps={FACELESS_STORY_DEFAULTS}
        calculateMetadata={calcFacelessStory}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-ChatStory"
        component={ChatStory}
        schema={chatStorySchema}
        defaultProps={CHAT_STORY_DEFAULTS}
        calculateMetadata={calcChatStory}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-Audiogram"
        component={Audiogram}
        schema={audiogramSchema}
        defaultProps={AUDIOGRAM_DEFAULTS}
        calculateMetadata={calcAudiogram}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-TopCaption"
        component={TopCaption}
        schema={topCaptionSchema}
        defaultProps={TOP_CAPTION_DEFAULTS}
        calculateMetadata={calcTopCaption}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-PhotoDump"
        component={PhotoDump}
        schema={photoDumpSchema}
        defaultProps={PHOTO_DUMP_DEFAULTS}
        calculateMetadata={calcPhotoDump}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-DayInLife"
        component={DayInLife}
        schema={dayInLifeSchema}
        defaultProps={DAY_IN_LIFE_DEFAULTS}
        calculateMetadata={calcDayInLife}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-HowTo"
        component={HowTo}
        schema={howToSchema}
        defaultProps={HOW_TO_DEFAULTS}
        calculateMetadata={calcHowTo}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-Workout"
        component={Workout}
        schema={workoutSchema}
        defaultProps={WORKOUT_DEFAULTS}
        calculateMetadata={calcWorkout}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-TierList"
        component={TierList}
        schema={tierListSchema}
        defaultProps={TIER_LIST_DEFAULTS}
        calculateMetadata={calcTierList}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-Quiz"
        component={Quiz}
        schema={quizSchema}
        defaultProps={QUIZ_DEFAULTS}
        calculateMetadata={calcQuiz}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="Template-FreezeFrame"
        component={FreezeFrame}
        schema={freezeFrameSchema}
        defaultProps={FREEZE_FRAME_DEFAULTS}
        calculateMetadata={calcFreezeFrame}
        durationInFrames={10 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </Folder>
    {/* Caption looks: the same clip with each style. Any layout with captions takes a `look`. */}
    <Folder name="templates-Captions">
      {CAPTION_IDS.map((id) => (
        <Composition
          key={id}
          id={id}
          component={Captions}
          schema={captionsSchema}
          defaultProps={CAPTIONS_DEFAULTS[id]}
          calculateMetadata={calcCaptions}
          durationInFrames={10 * FPS}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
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
