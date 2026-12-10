import type React from "react";
import { z } from "zod";
import { CHANNEL_NAME } from "../shared/theme";
import type { Ad15Props } from "./Ad15";
import type { AudiogramProps } from "./layouts/Audiogram";
import type { BRollProps } from "./layouts/BRoll";
import type { CaptionsProps } from "./layouts/Captions";
import type { ChatStoryProps } from "./layouts/ChatStory";
import type { DayInLifeProps } from "./layouts/DayInLife";
import type { FacelessStoryProps } from "./layouts/FacelessStory";
import type { FreezeFrameProps } from "./layouts/FreezeFrame";
import type { HowToProps } from "./layouts/HowTo";
import type { PhotoDumpProps } from "./layouts/PhotoDump";
import type { QuizProps } from "./layouts/Quiz";
import type { TierListProps } from "./layouts/TierList";
import type { TopCaptionProps } from "./layouts/TopCaption";
import type { WorkoutProps } from "./layouts/Workout";
import type { BeforeAfterProps } from "./layouts/BeforeAfter";
import type { DemoSplitProps } from "./layouts/DemoSplit";
import type { DuetProps } from "./layouts/Duet";
import type { ListicleProps } from "./layouts/Listicle";
import type { PhoneDemoProps } from "./layouts/PhoneDemo";
import type { FaceBubbleProps } from "./layouts/FaceBubble";
import type { GreenScreenProps } from "./layouts/GreenScreen";
import type { LandscapeClipProps } from "./layouts/LandscapeClip";
import type { TwoUpProps } from "./layouts/TwoUp";
import type { BackdropSwapProps } from "./layouts/BackdropSwap";
import type { ClipCarouselProps } from "./layouts/ClipCarousel";
import type { GridDiveProps } from "./layouts/GridDive";
import type { PickOneProps } from "./layouts/PickOne";
import type { FactsReelProps } from "./layouts/FactsReel";
import type { NewsRecapProps } from "./layouts/NewsRecap";
import type { ZoomThroughProps } from "./layouts/ZoomThrough";
import type { QnAProps } from "./layouts/QnA";
import catalog from "./catalog.json";
import { Achievement, achievementSchema } from "./overlays/Achievement";
import { Bento, bentoSchema } from "./overlays/Bento";
import { CursorClick, cursorClickSchema } from "./overlays/CursorClick";
import { EchoWord, echoWordSchema } from "./overlays/EchoWord";
import { ModeToggle, modeToggleSchema } from "./overlays/ModeToggle";
import { Odometer, odometerSchema } from "./overlays/Odometer";
import { WordStack, wordStackSchema } from "./overlays/WordStack";
import { OpinionSlider, opinionSliderSchema } from "./overlays/OpinionSlider";
import { SplitFlap, splitFlapSchema } from "./overlays/SplitFlap";
import { Ticket, ticketSchema } from "./overlays/Ticket";
import { WordWheel, wordWheelSchema } from "./overlays/WordWheel";
import { Celebrate, celebrateSchema } from "./overlays/Celebrate";
import { CreditsRoll, creditsRollSchema } from "./overlays/CreditsRoll";
import { NewsTicker, newsTickerSchema } from "./overlays/NewsTicker";
import { SpeechBubble, speechBubbleSchema } from "./overlays/SpeechBubble";
import { SpeedLines, speedLinesSchema } from "./overlays/SpeedLines";
import { SwipeDeck, swipeDeckSchema } from "./overlays/SwipeDeck";
import { BarrelReel, barrelReelSchema } from "./overlays/BarrelReel";
import { Coverflow, coverflowSchema } from "./overlays/Coverflow";
import { QuestionDeck, questionDeckSchema } from "./overlays/QuestionDeck";
import { QuestionJar, questionJarSchema } from "./overlays/QuestionJar";
import { FaqAccordion, faqAccordionSchema } from "./overlays/FaqAccordion";
import { PhotoMarquee, photoMarqueeSchema } from "./overlays/PhotoMarquee";
import { TearCalendar, tearCalendarSchema } from "./overlays/TearCalendar";
import { ProfileCard, profileCardSchema } from "./overlays/ProfileCard";
import { StatusMorph, statusMorphSchema } from "./overlays/StatusMorph";
import { AskMe, askMeSchema } from "./overlays/AskMe";
import { ArrowPoint, arrowPointSchema } from "./overlays/ArrowPoint";
import { Callout, calloutSchema } from "./overlays/Callout";
import { ChatBubbles, chatBubblesSchema } from "./overlays/ChatBubbles";
import { Checklist, checklistSchema } from "./overlays/Checklist";
import { CommentReply, commentReplySchema } from "./overlays/CommentReply";
import { Countdown, countdownSchema } from "./overlays/Countdown";
import { CtaButton, ctaButtonSchema } from "./overlays/CtaButton";
import { FollowPrompt, followPromptSchema } from "./overlays/FollowPrompt";
import { Gauge, gaugeSchema } from "./overlays/Gauge";
import { IconBurst, iconBurstSchema } from "./overlays/IconBurst";
import { LinkSticker, linkStickerSchema } from "./overlays/LinkSticker";
import { LoadingBar, loadingBarSchema } from "./overlays/LoadingBar";
import { LocationPin, locationPinSchema } from "./overlays/LocationPin";
import { LowerThird, lowerThirdSchema } from "./overlays/LowerThird";
import { NextPart, nextPartSchema } from "./overlays/NextPart";
import { PriceBreakdown, priceBreakdownSchema } from "./overlays/PriceBreakdown";
import { PriceTag, priceTagSchema } from "./overlays/PriceTag";
import { QuestionBanner, questionBannerSchema } from "./overlays/QuestionBanner";
import { QuoteCard, quoteCardSchema } from "./overlays/QuoteCard";
import { Rating, ratingSchema } from "./overlays/Rating";
import { RouteLine, routeLineSchema } from "./overlays/RouteLine";
import { StatReveal, statRevealSchema } from "./overlays/StatReveal";
import { Steps, stepsSchema } from "./overlays/Steps";
import { DayCounter, dayCounterSchema } from "./overlays/DayCounter";
import { Notifications, notificationsSchema } from "./overlays/Notifications";
import { Poll, pollSchema } from "./overlays/Poll";
import { SearchBar, searchBarSchema } from "./overlays/SearchBar";
import { Spotlight, spotlightSchema } from "./overlays/Spotlight";
import { Stamp, stampSchema } from "./overlays/Stamp";
import { Sticker, stickerSchema } from "./overlays/Sticker";
import { Stopwatch, stopwatchSchema } from "./overlays/Stopwatch";
import { StreakCalendar, streakCalendarSchema } from "./overlays/StreakCalendar";
import { TagCloud, tagCloudSchema } from "./overlays/TagCloud";
import { Terminal, terminalSchema } from "./overlays/Terminal";
import { Versus, versusSchema } from "./overlays/Versus";
import { VideoProgress, videoProgressSchema } from "./overlays/VideoProgress";
import { WordSlam, wordSlamSchema } from "./overlays/WordSlam";
import { BarChart, barChartSchema } from "./scenes/BarChart";
import { ChapterTitle, chapterTitleSchema } from "./scenes/ChapterTitle";
import { PhotoHelix, photoHelixSchema } from "./scenes/PhotoHelix";
import { TiltedWall, tiltedWallSchema } from "./scenes/TiltedWall";
import { Comparison, comparisonSchema } from "./scenes/Comparison";
import { DonutChart, donutChartSchema } from "./scenes/DonutChart";
import { Headline, headlineSchema } from "./scenes/Headline";
import { LineChart, lineChartSchema } from "./scenes/LineChart";
import { ListicleNumber, listicleNumberSchema } from "./scenes/ListicleNumber";
import { MythFact, mythFactSchema } from "./scenes/MythFact";
import { Offer, offerSchema } from "./scenes/Offer";
import { Ranking, rankingSchema } from "./scenes/Ranking";
import { Timeline, timelineSchema } from "./scenes/Timeline";
import { BLOCK_WIPE, BlockWipe, blockWipeSchema } from "./transitions/BlockWipe";
import { IRIS_WIPE, IrisWipe, irisWipeSchema } from "./transitions/IrisWipe";
import { BLINDS, Blinds, blindsSchema } from "./transitions/Blinds";
import { TEXT_WALL, TextWall, textWallSchema } from "./transitions/TextWall";
import { TILE_WIPE, TileWipe, tileWipeSchema } from "./transitions/TileWipe";
import { RING_WIPE, RingWipe, ringWipeSchema } from "./transitions/RingWipe";
import { COMIC_BURST, ComicBurst, comicBurstSchema } from "./transitions/ComicBurst";
import { PAPER_TEAR, PaperTear, paperTearSchema } from "./transitions/PaperTear";
import { SHUTTER_WIPE, ShutterWipe, shutterWipeSchema } from "./transitions/ShutterWipe";

// Every template, with sample props. The sample words and numbers only show what fits: replace them
// with the user's own (their script, their real numbers, their real reviews) before anything is posted.
//
// overlay: transparent, to stack over footage (or on the SPLIT panel). Renders as alpha .mov and green screen.
// insert:  a full-screen scene with its own background. Renders as .mp4.
//
// To use one in a video, put it in that video's plan.ts like any other graphic:
//   "MyVideo-Steps": { kind: "overlay", layer: "front", split: true, start: at("first"), seconds: 4,
//     component: Steps, schema: stepsSchema, defaultProps: { bg: "transparent", steps: [...] } }

// The overlays and scenes. The full videos (the ad and the layouts) have their own compositions.
export type TemplateId = Exclude<keyof typeof catalog, "Template-Ad15" | LayoutId>;
// The caption looks, each shown over the stand-in as a full video of its own.
export const CAPTION_IDS = ["Template-CaptionsMarker", "Template-CaptionsPop", "Template-CaptionsBox", "Template-CaptionsKaraoke", "Template-CaptionsSingle", "Template-CaptionsBold"] as const;
export const LAYOUT_IDS = [
  "Template-DemoSplit",
  "Template-DemoFull",
  "Template-GreenScreen",
  "Template-FaceBubble",
  "Template-LandscapeClip",
  "Template-TwoUp",
  "Template-Duet",
  "Template-BeforeAfter",
  "Template-BRoll",
  "Template-PhoneDemo",
  "Template-Listicle",
  "Template-FacelessStory",
  "Template-ChatStory",
  "Template-Audiogram",
  "Template-TopCaption",
  "Template-PhotoDump",
  "Template-DayInLife",
  "Template-HowTo",
  "Template-Workout",
  "Template-TierList",
  "Template-Quiz",
  "Template-FreezeFrame",
  "Template-ClipCarousel",
  "Template-BackdropSwap",
  "Template-GridDive",
  "Template-PickOne",
  "Template-NewsRecap",
  "Template-FactsReel",
  "Template-ZoomThrough",
  "Template-QnA",
  ...CAPTION_IDS,
] as const;
type LayoutId = (typeof LAYOUT_IDS)[number];

const entry = <S extends z.ZodType>(kind: "overlay" | "insert", component: React.FC<z.infer<S>>, schema: S, defaultProps: z.infer<S>, seconds: number) => ({
  kind,
  component: component as unknown,
  schema,
  defaultProps: defaultProps as Record<string, unknown>,
  seconds,
});

const SAMPLE_SOURCE = "Source: replace with yours";

const COMPARE = {
  title: "Stop doing it *the hard way*",
  left: { label: "Old way", items: ["Hours of setup", "Hidden fees", "Stuck on hold"] },
  right: { label: "New way", items: ["Ready in minutes", "One clear price", "Real people, fast"] },
};

const OFFER = {
  eyebrow: "Starter plan",
  product: "Your Product",
  price: "$29",
  was: "$49",
  note: "per month, cancel anytime",
  features: ["Everything in one place", "Set up in 5 minutes", "Real support"],
  cta: "Start free trial",
};

export const TEMPLATES: Record<TemplateId, ReturnType<typeof entry>> = {
  // ── Overlays over the speaker ──────────────────────────────────────────────────────────────
  "Template-LowerThird": entry("overlay", LowerThird, lowerThirdSchema, { bg: "transparent", name: CHANNEL_NAME, title: "Founder, Your Brand" }, 4),
  "Template-Sticker": entry("overlay", Sticker, stickerSchema, { bg: "transparent", text: "Part 2", tone: "highlight" }, 3),
  "Template-CtaButton": entry("overlay", CtaButton, ctaButtonSchema, { bg: "transparent", label: "Shop now", sub: "Tap the button below", pressAt: 1.1 }, 3.5),
  "Template-Callout": entry("overlay", Callout, calloutSchema, { bg: "transparent", x: 380, y: 980, label: "Fits in a pocket", side: "right", rise: 150 }, 3.5),
  "Template-WordSlam": entry("overlay", WordSlam, wordSlamSchema, { bg: "transparent", text: "Wait.", tone: "highlight" }, 2.5),
  "Template-Spotlight": entry("overlay", Spotlight, spotlightSchema, { bg: "transparent", x: 540, y: 565, radius: 260, label: "Watch this spot", labelSide: "below" }, 3.5),
  "Template-DayCounter": entry("overlay", DayCounter, dayCounterSchema, { bg: "transparent", day: 12, total: 30, label: "30-day challenge" }, 3.5),
  "Template-Stopwatch": entry("overlay", Stopwatch, stopwatchSchema, { bg: "transparent", label: "Done in", from: 0, to: 47.3, countSeconds: 2.5 }, 4),
  "Template-CommentReply": entry(
    "overlay",
    CommentReply,
    commentReplySchema,
    { bg: "transparent", label: "Reply to", username: "@viewer_name", text: "Paste a real comment here, word for word" },
    4,
  ),
  "Template-FollowPrompt": entry(
    "overlay",
    FollowPrompt,
    followPromptSchema,
    { bg: "transparent", name: CHANNEL_NAME, handle: "@yourhandle", avatar: "", button: "Follow", done: "Following", pressAt: 1.4 },
    3.5,
  ),
  "Template-PriceTag": entry("overlay", PriceTag, priceTagSchema, { bg: "transparent", price: "$29", was: "$49", label: "Launch price", tone: "highlight" }, 3.5),
  "Template-Rating": entry("overlay", Rating, ratingSchema, { bg: "transparent", score: 4.8, label: "from 2,314 reviews", source: SAMPLE_SOURCE }, 4),
  "Template-ArrowPoint": entry(
    "overlay",
    ArrowPoint,
    arrowPointSchema,
    { bg: "transparent", label: "Watch this", from: { x: 250, y: 1100 }, to: { x: 370, y: 640 }, bow: 70, tone: "highlight" },
    3,
  ),
  "Template-Stamp": entry("overlay", Stamp, stampSchema, { bg: "transparent", text: "Tested", tone: "green" }, 3),
  "Template-LoadingBar": entry("overlay", LoadingBar, loadingBarSchema, { bg: "transparent", label: "Uploading…", done: "Done", seconds: 2.4, stutter: true }, 4),
  "Template-Countdown": entry("overlay", Countdown, countdownSchema, { bg: "transparent", from: 3, step: 0.8, go: "Go!", label: "Wait for it" }, 3.6),
  "Template-LocationPin": entry("overlay", LocationPin, locationPinSchema, { bg: "transparent", place: "Lisbon, Portugal", detail: "Day 3" }, 3.5),
  "Template-LinkSticker": entry("overlay", LinkSticker, linkStickerSchema, { bg: "transparent", text: "Link in bio" }, 3),
  "Template-Versus": entry(
    "overlay",
    Versus,
    versusSchema,
    { bg: "transparent", left: { title: "By hand", detail: "3 hours" }, right: { title: "With the app", detail: "5 minutes" }, winner: "right", winnerAt: 1.8 },
    4,
  ),
  "Template-Achievement": entry("overlay", Achievement, achievementSchema, { bg: "transparent", label: "Achievement unlocked", title: "First 1,000 followers" }, 3.5),
  "Template-IconBurst": entry("overlay", IconBurst, iconBurstSchema, { bg: "transparent", icon: "heart", tone: "red", count: 16 }, 2),
  "Template-NextPart": entry(
    "overlay",
    NextPart,
    nextPartSchema,
    { bg: "transparent", part: 2, total: 3, title: "How I *priced* it", note: "Follow so you don't miss it" },
    4,
  ),
  "Template-QuestionBanner": entry(
    "overlay",
    QuestionBanner,
    questionBannerSchema,
    { bg: "transparent", label: "Asking strangers", question: "What's the *best advice* you've ever had?" },
    4,
  ),
  "Template-AskMe": entry(
    "overlay",
    AskMe,
    askMeSchema,
    { bg: "transparent", label: "Ask me anything", question: "Paste a real question here, word for word", from: "from @viewer_name" },
    4,
  ),
  "Template-VideoProgress": entry(
    "overlay",
    VideoProgress,
    videoProgressSchema,
    {
      bg: "transparent",
      position: "top",
      chapters: [
        { at: 1.2, label: "The setup" },
        { at: 3.2, label: "The twist" },
        { at: 5.2, label: "The payoff" },
      ],
    },
    7,
  ),
  "Template-StatusMorph": entry(
    "overlay",
    StatusMorph,
    statusMorphSchema,
    {
      bg: "transparent",
      states: [
        { at: 0, text: "Generate", icon: "arrow", tone: "accent" },
        { at: 1.1, text: "", icon: "spinner", tone: "dark" },
        { at: 2.3, text: "", icon: "check", tone: "green" },
        { at: 2.9, text: "Saved", icon: "check", tone: "dark" },
      ],
      place: "center",
    },
    4.5,
  ),
  "Template-EchoWord": entry("overlay", EchoWord, echoWordSchema, { bg: "transparent", text: "Again.", tone: "accent", copies: 2 }, 2.5),
  "Template-ProfileCard": entry(
    "overlay",
    ProfileCard,
    profileCardSchema,
    {
      bg: "transparent",
      name: CHANNEL_NAME,
      title: "Editor · Coffee first",
      number: "No. 01",
      type: "Creator",
      stats: [
        { label: "Editing", value: 92 },
        { label: "Coffee", value: 100 },
        { label: "Sleep", value: 34 },
      ],
      statsAt: 0.6,
      window: { top: 300, height: 500 },
    },
    4.5,
  ),
  "Template-CursorClick": entry(
    "overlay",
    CursorClick,
    cursorClickSchema,
    {
      bg: "transparent",
      points: [
        { at: 0, x: 820, y: 1180, click: false },
        { at: 0.8, x: 560, y: 1000, click: true },
        { at: 2.0, x: 300, y: 1130, click: true },
      ],
      pointer: "arrow",
      size: 1.4,
    },
    3.5,
  ),
  "Template-ModeToggle": entry(
    "overlay",
    ModeToggle,
    modeToggleSchema,
    { bg: "transparent", label: "Honest mode", off: "OFF", on: "ON", at: 0.9, tone: "green" },
    3,
  ),
  "Template-WordStack": entry(
    "overlay",
    WordStack,
    wordStackSchema,
    {
      bg: "transparent",
      words: [
        { at: 0, text: "Stop" },
        { at: 0.45, text: "waiting" },
        { at: 0.9, text: "to" },
        { at: 1.35, text: "start." },
      ],
      width: 520,
      bottom: 1260,
      tone: "accent",
    },
    3.5,
  ),
  "Template-Odometer": entry(
    "overlay",
    Odometer,
    odometerSchema,
    { bg: "transparent", value: 10000, decimals: 0, prefix: "", suffix: "", label: "Followers", at: 0.4, seconds: 2.2 },
    4,
  ),
  "Template-WordWheel": entry(
    "overlay",
    WordWheel,
    wordWheelSchema,
    {
      bg: "transparent",
      lead: "By day I'm a",
      words: [
        { at: 0.4, text: "designer" },
        { at: 1.3, text: "editor" },
        { at: 2.2, text: "runner" },
        { at: 3.1, text: "night owl" },
      ],
    },
    4.2,
  ),
  "Template-SplitFlap": entry(
    "overlay",
    SplitFlap,
    splitFlapSchema,
    {
      bg: "transparent",
      title: "Departures",
      messages: [
        { at: 0.3, rows: ["NOW BOARDING", "PART 2"] },
        { at: 2.4, rows: ["NEXT STOP", "PART 3"] },
      ],
    },
    4.5,
  ),
  "Template-OpinionSlider": entry(
    "overlay",
    OpinionSlider,
    opinionSliderSchema,
    {
      bg: "transparent",
      question: "Pineapple *on pizza*",
      left: "Overrated",
      right: "Underrated",
      from: 0.5,
      stops: [
        { at: 0.6, value: 0.18, say: "Hmm..." },
        { at: 2.0, value: 0.86, say: "Underrated!" },
      ],
    },
    4,
  ),
  "Template-Ticket": entry(
    "overlay",
    Ticket,
    ticketSchema,
    {
      bg: "transparent",
      kind: "Boarding pass",
      title: "LIS → TYO",
      subtitle: "Lisbon to Tokyo",
      fields: [
        { label: "Date", value: "12 MAR" },
        { label: "Gate", value: "B12" },
        { label: "Board", value: "09:40" },
      ],
      stub: { label: "Seat", value: "14A" },
      at: 0.2,
      tearAt: 2.4,
    },
    4,
  ),
  "Template-Celebrate": entry(
    "overlay",
    Celebrate,
    celebrateSchema,
    {
      bg: "transparent",
      kind: "confetti",
      bursts: [
        { at: 0.3, x: 200, y: 1450 },
        { at: 0.45, x: 880, y: 1450 },
      ],
      count: 70,
    },
    3.5,
  ),
  "Template-SpeedLines": entry(
    "overlay",
    SpeedLines,
    speedLinesSchema,
    { bg: "transparent", x: 540, y: 580, radius: 330, at: 0.3, seconds: 2, tone: "dark" },
    3,
  ),
  "Template-SpeechBubble": entry(
    "overlay",
    SpeechBubble,
    speechBubbleSchema,
    {
      bg: "transparent",
      kind: "think",
      text: "Is it Friday yet?",
      x: 850,
      y: 440,
      tail: { x: 690, y: 520 },
      width: 300,
      at: 0.3,
      typing: 1.2,
    },
    3.5,
  ),
  "Template-CreditsRoll": entry(
    "overlay",
    CreditsRoll,
    creditsRollSchema,
    {
      bg: "transparent",
      title: "Credits",
      credits: [
        { role: "Written by", name: "Me" },
        { role: "Camera", name: "My phone" },
        { role: "Lighting", name: "The window" },
        { role: "Catering", name: "Also me" },
        { role: "Special thanks", name: "You" },
      ],
      closing: "Thanks for *watching*",
    },
    6,
  ),
  "Template-TearCalendar": entry(
    "overlay",
    TearCalendar,
    tearCalendarSchema,
    { bg: "transparent", from: "2026-03-09", to: "2026-03-13", label: "Drops *Friday*", at: 0.5, seconds: 1.6 },
    4,
  ),
  "Template-NewsTicker": entry(
    "overlay",
    NewsTicker,
    newsTickerSchema,
    {
      bg: "transparent",
      tag: "Live",
      headlines: [
        { at: 0, text: "New videos *every Tuesday*" },
        { at: 2.4, text: "Part 2 drops *this Friday*" },
      ],
      crawl: ["Replace these lines with your own", "Follow for part 2", "Comment your questions below"],
      speed: 160,
    },
    4.5,
  ),
  "Template-QuestionJar": entry(
    "overlay",
    QuestionJar,
    questionJarSchema,
    {
      bg: "transparent",
      label: "Questions",
      questions: [
        { at: 0.4, text: "Paste a real question here" },
        { at: 2.4, text: "Word for word, as it was asked" },
        { at: 4.4, text: "Swap these for your own" },
      ],
      jar: { x: 860, y: 1250 },
      note: { x: 400, y: 940 },
    },
    6,
  ),

  // ── Overlays for the SPLIT panel (also readable straight over footage) ─────────────────────
  "Template-Checklist": entry(
    "overlay",
    Checklist,
    checklistSchema,
    {
      bg: "transparent",
      title: "What you get",
      items: [
        { at: 0.6, text: "Set up in *5 minutes*" },
        { at: 1.4, text: "Works on any phone" },
        { at: 2.2, text: "Cancel anytime" },
      ],
    },
    4.5,
  ),
  "Template-StatReveal": entry(
    "overlay",
    StatReveal,
    statRevealSchema,
    { bg: "transparent", to: 12000, suffix: "+", label: "hours saved by customers", source: SAMPLE_SOURCE },
    4,
  ),
  "Template-QuoteCard": entry(
    "overlay",
    QuoteCard,
    quoteCardSchema,
    { bg: "transparent", quote: "Paste a real review here, *word for word.* Short ones hit hardest.", name: "Customer name", detail: "Where it was posted", stars: 5 },
    5,
  ),
  "Template-Steps": entry(
    "overlay",
    Steps,
    stepsSchema,
    {
      bg: "transparent",
      title: "How it works",
      steps: [
        { at: 0.5, text: "Pick your plan" },
        { at: 1.7, text: "Answer *3 quick* questions" },
        { at: 2.9, text: "Get it at your door" },
      ],
    },
    5,
  ),
  "Template-ChatBubbles": entry(
    "overlay",
    ChatBubbles,
    chatBubblesSchema,
    {
      bg: "transparent",
      messages: [
        { at: 0.9, from: "them", text: "did you try it yet?" },
        { at: 2.0, from: "me", text: "yeah. took me 5 minutes" },
        { at: 3.4, from: "them", text: "wait, that's it??" },
        { at: 4.5, from: "me", text: "that's it." },
      ],
    },
    6,
  ),

  "Template-Notifications": entry(
    "overlay",
    Notifications,
    notificationsSchema,
    {
      bg: "transparent",
      app: "Your App",
      items: [
        { at: 0.3, title: "New sign-up", body: "Someone just joined from your link" },
        { at: 1.3, title: "New message", body: "Can you send me the link?" },
        { at: 2.3, title: "New order", body: "Swap these for your real ones" },
      ],
    },
    4.5,
  ),
  "Template-Poll": entry(
    "overlay",
    Poll,
    pollSchema,
    {
      bg: "transparent",
      question: "Which would you pick?",
      options: [
        { text: "Doing it by hand", percent: 24 },
        { text: "Letting the app do it", percent: 76 },
      ],
      revealAt: 2,
    },
    4.5,
  ),
  "Template-TagCloud": entry(
    "overlay",
    TagCloud,
    tagCloudSchema,
    { bg: "transparent", title: "What's inside", tags: ["Hooks", "*Scripts*", "Captions", "B-roll", "Thumbnails", "*Editing*", "Sound", "Posting times"], stagger: 0.18 },
    4.5,
  ),
  "Template-Terminal": entry(
    "overlay",
    Terminal,
    terminalSchema,
    {
      bg: "transparent",
      title: "terminal",
      lines: [
        { at: 0.4, text: "npm run build", kind: "command" },
        { at: 1.3, text: "Building 14 pages…", kind: "output" },
        { at: 2.1, text: "Done in 3.2s", kind: "success" },
        { at: 2.8, text: "npm run deploy", kind: "command" },
      ],
    },
    4.5,
  ),
  "Template-Gauge": entry(
    "overlay",
    Gauge,
    gaugeSchema,
    { bg: "transparent", label: "Difficulty", value: 72, reading: "Harder than it looks", low: "Easy", high: "Hard" },
    3.5,
  ),
  "Template-PriceBreakdown": entry(
    "overlay",
    PriceBreakdown,
    priceBreakdownSchema,
    {
      bg: "transparent",
      title: "What it costs to do it yourself",
      items: [
        { label: "Editing app", amount: 15 },
        { label: "Caption tool", amount: 10 },
        { label: "Stock music", amount: 17 },
      ],
      prefix: "$",
      suffix: "/mo",
      decimals: 0,
      totalLabel: "Total",
      stagger: 0.45,
    },
    4.5,
  ),
  "Template-StreakCalendar": entry(
    "overlay",
    StreakCalendar,
    streakCalendarSchema,
    { bg: "transparent", month: "March", days: 31, firstWeekday: 5, today: 18, missed: [9], label: "day streak" },
    5,
  ),
  "Template-RouteLine": entry(
    "overlay",
    RouteLine,
    routeLineSchema,
    {
      bg: "transparent",
      from: { name: "Lisbon", detail: "8:05 AM" },
      to: { name: "Porto", detail: "11:15 AM" },
      mode: "train",
      detail: "3h 10m by train",
      travel: 2.2,
    },
    4.5,
  ),
  "Template-Bento": entry(
    "overlay",
    Bento,
    bentoSchema,
    {
      bg: "transparent",
      title: "What's *inside*",
      cards: [
        { at: 0.4, title: "Made for vertical", big: "9:16", wide: true },
        { at: 1.1, title: "Edit any word", big: "", wide: false },
        { at: 1.7, title: "Export", big: "HD", wide: false },
        { at: 2.4, title: "Captions in *one tap*", big: "", wide: true },
      ],
    },
    4.5,
  ),
  "Template-SwipeDeck": entry(
    "overlay",
    SwipeDeck,
    swipeDeckSchema,
    {
      bg: "transparent",
      cards: [
        { src: "", label: "Standing desk", at: 0.9, verdict: "yes" },
        { src: "", label: "Smart mug", at: 1.9, verdict: "no" },
        { src: "", label: "Ring light", at: 2.9, verdict: "yes" },
      ],
    },
    4,
  ),
  "Template-PhotoMarquee": entry(
    "overlay",
    PhotoMarquee,
    photoMarqueeSchema,
    {
      bg: "transparent",
      items: Array.from({ length: 8 }, () => ({ src: "" })),
      direction: "rows",
      lanes: 2,
      shape: "portrait",
      speed: 90,
      title: "A year of *making things*",
    },
    5,
  ),
  "Template-BarrelReel": entry(
    "overlay",
    BarrelReel,
    barrelReelSchema,
    {
      bg: "transparent",
      items: ["Tacos", "Ramen", "Pizza", "Curry", "Salad", "Dumplings"].map((label) => ({ src: "", label })),
      spins: [
        { at: 0.6, item: 2 },
        { at: 2.6, item: 4 },
      ],
      seconds: 1.3,
    },
    4.5,
  ),
  "Template-Coverflow": entry(
    "overlay",
    Coverflow,
    coverflowSchema,
    {
      bg: "transparent",
      items: ["Living room", "Kitchen", "Bedroom", "Office", "Garden"].map((label, i) => ({ src: "", label, at: i * 1.1 })),
      shape: "portrait",
    },
    5.5,
  ),
  "Template-QuestionDeck": entry(
    "overlay",
    QuestionDeck,
    questionDeckSchema,
    {
      bg: "transparent",
      label: "Your questions",
      questions: [
        { at: 0.5, text: "Paste a real question here, word for word", from: "from @viewer_name" },
        { at: 2.3, text: "Then the next one you were asked", from: "" },
        { at: 4.1, text: "Only questions people really sent you", from: "from @viewer_name" },
      ],
    },
    5.8,
  ),
  "Template-FaqAccordion": entry(
    "overlay",
    FaqAccordion,
    faqAccordionSchema,
    {
      bg: "transparent",
      title: "FAQ",
      items: [
        { q: "How do I add my own questions?", a: "Type them into the items in Studio's right-hand panel.", at: 0.6 },
        { q: "When does each one open?", a: "At its time, in seconds into the clip. The one before closes.", at: 2.1 },
        { q: "How long can an answer be?", a: "A line or two, so it can be read before the next one opens.", at: 3.6 },
        { q: "Where does the list sit?", a: "In the SPLIT panel, or wherever top and bottom say.", at: 5.1 },
      ],
    },
    6.8,
  ),
  "Template-SearchBar": entry(
    "overlay",
    SearchBar,
    searchBarSchema,
    { bg: "transparent", query: "how to edit videos", suggestions: ["how to edit videos fast", "how to edit videos on your phone", "how to edit videos for shorts"] },
    4.5,
  ),

  // ── Transitions: solid at their midpoint, so a cut hides under them ────────────────────────
  "Template-BlockWipe": entry("overlay", BlockWipe, blockWipeSchema, { bg: "transparent", direction: "right" }, BLOCK_WIPE.frames / 30),
  "Template-IrisWipe": entry("overlay", IrisWipe, irisWipeSchema, { bg: "transparent", x: 540, y: 565 }, IRIS_WIPE.frames / 30),
  "Template-TextWall": entry("overlay", TextWall, textWallSchema, { bg: "transparent", word: CHANNEL_NAME }, TEXT_WALL.frames / 30),
  "Template-TileWipe": entry("overlay", TileWipe, tileWipeSchema, { bg: "transparent", x: 540, y: 565 }, TILE_WIPE.frames / 30),
  "Template-Blinds": entry("overlay", Blinds, blindsSchema, { bg: "transparent", direction: "horizontal" }, BLINDS.frames / 30),
  "Template-RingWipe": entry("overlay", RingWipe, ringWipeSchema, { bg: "transparent", x: 540, y: 565 }, RING_WIPE.frames / 30),
  "Template-ShutterWipe": entry("overlay", ShutterWipe, shutterWipeSchema, { bg: "transparent", x: 540, y: 565 }, SHUTTER_WIPE.frames / 30),
  "Template-PaperTear": entry("overlay", PaperTear, paperTearSchema, { bg: "transparent", direction: "right" }, PAPER_TEAR.frames / 30),
  "Template-ComicBurst": entry("overlay", ComicBurst, comicBurstSchema, { bg: "transparent", x: 540, y: 700, word: "Wait" }, COMIC_BURST.frames / 30),

  // ── Full-screen scenes ─────────────────────────────────────────────────────────────────────
  "Template-Headline": entry("insert", Headline, headlineSchema, { text: "Still doing it *by hand?*", sub: "There's a faster way" }, 3),
  "Template-Comparison": entry("insert", Comparison, comparisonSchema, COMPARE, 5),
  "Template-Offer": entry("insert", Offer, offerSchema, { ...OFFER, pressAt: 2.6 }, 4.5),
  "Template-BarChart": entry(
    "insert",
    BarChart,
    barChartSchema,
    {
      title: "Hours a week on *busywork*",
      bars: [
        { label: "Spreadsheets", value: 6.5 },
        { label: "Email", value: 4 },
        { label: "With Your Product", value: 1, highlight: true },
      ],
      suffix: " h",
      decimals: 1,
      source: SAMPLE_SOURCE,
    },
    4.5,
  ),
  "Template-ListicleNumber": entry("insert", ListicleNumber, listicleNumberSchema, { number: 3, total: 5, title: "The tool *nobody* talks about", sub: "Save this for later" }, 3.5),
  "Template-DonutChart": entry("insert", DonutChart, donutChartSchema, { title: "*Most* people get this wrong", percent: 68, label: "said they'd do it again", source: SAMPLE_SOURCE }, 4.5),
  "Template-LineChart": entry(
    "insert",
    LineChart,
    lineChartSchema,
    {
      title: "Sign-ups *took off*",
      points: [
        { label: "Jan", value: 120 },
        { label: "Feb", value: 180 },
        { label: "Mar", value: 260 },
        { label: "Apr", value: 410 },
        { label: "May", value: 640 },
        { label: "Jun", value: 980 },
      ],
      source: SAMPLE_SOURCE,
    },
    5,
  ),
  "Template-MythFact": entry(
    "insert",
    MythFact,
    mythFactSchema,
    { myth: "You need expensive gear to make good videos.", fact: "Your phone is enough. Good light matters more than the camera.", flipAt: 1.8 },
    5,
  ),
  "Template-Timeline": entry(
    "insert",
    Timeline,
    timelineSchema,
    {
      title: "How we *got here*",
      events: [
        { date: "2021", text: "Started in a spare room" },
        { date: "2023", text: "First 100 customers" },
        { date: "2025", text: "Launched the app" },
        { date: "Today", text: "Your next milestone" },
      ],
    },
    5,
  ),
  "Template-Ranking": entry(
    "insert",
    Ranking,
    rankingSchema,
    { title: "My top 5 *time savers*", items: ["Batch your filming", "Write the hook first", "Film in one take, cut later", "Reuse your best formats", "Caption everything"] },
    5,
  ),
  "Template-ChapterTitle": entry("insert", ChapterTitle, chapterTitleSchema, { label: "Part", number: 2, title: "The *setup*" }, 3),
  "Template-TiltedWall": entry(
    "insert",
    TiltedWall,
    tiltedWallSchema,
    {
      items: ["Morning light", "The studio", "First sketch", "Night walk", "Market day", "The *finished* piece", "Road trip", "Rainy window", "Desk setup", "Sunday cooking"].map((label) => ({ src: "", label })),
      columns: 4,
      tilt: -14,
      shape: "portrait",
      speed: 70,
      lifts: [
        { at: 1.4, item: 5, seconds: 1.8 },
        { at: 4.0, item: 2, seconds: 1.6 },
      ],
      title: "Things I *made* this year",
    },
    6.5,
  ),
  "Template-PhotoHelix": entry(
    "insert",
    PhotoHelix,
    photoHelixSchema,
    { items: Array.from({ length: 8 }, () => ({ src: "" })), perTurn: 9, speed: 1.2, shape: "portrait", title: "The year in *pictures*" },
    5,
  ),
};

// Each scene's length comes from catalog.json, so the gallery page's timeline always matches the ad.
const sceneSeconds = (key: string) => {
  const scene = catalog["Template-Ad15"].scenes.find((s) => s.key === key);
  if (!scene) throw new Error(`catalog.json's Template-Ad15 has no "${key}" scene`);
  return scene.seconds;
};

export const AD15_DEFAULTS: Ad15Props = {
  sfx: true,
  hook: { text: "Still doing it *by hand?*", sub: "There's a faster way", landed: true, seconds: sceneSeconds("hook") },
  compare: { ...COMPARE, seconds: sceneSeconds("compare") },
  proof: { to: 12000, suffix: "+", label: "hours saved by customers", source: SAMPLE_SOURCE, countSeconds: 1, seconds: sceneSeconds("proof") },
  offer: { ...OFFER, pressAt: 2.5, seconds: sceneSeconds("offer") },
  end: { cta: "Start free trial", sub: "Tap the button below", seconds: sceneSeconds("end") },
};

// ── Layouts ─────────────────────────────────────────────────────────────────────────────────
// Their samples are timed to the stand-ins: the starter's voice starts new sentences at 2.2s, 4.8s and
// 7.8s. With real files, set every time to the real moments (from cues, or the recording itself).

// The sample taps and zooms land on the stand-in recording (layouts/DemoStandIn.tsx): the field at
// 2.0s, the button at 4.3s, the results from 6.2s. With a real recording, set them to its moments.
export const DEMO_SPLIT_DEFAULTS: DemoSplitProps = {
  sfx: true,
  face: { src: "", focusY: 0.3, zoom: 1 },
  demo: { src: "", fit: "auto", title: "yourapp.example", start: 0, speed: 1, focusX: 0.5, focusY: 0.5, sound: false },
  seam: 1040,
  hook: { text: "Here's how it *actually works*", seconds: 2 },
  steps: [
    { at: 2.0, text: "Paste your link" },
    { at: 4.3, text: "Press generate" },
    { at: 6.3, text: "Pick a result" },
  ],
  zooms: [
    { at: 2.0, seconds: 1.9, x: 0.41, y: 0.4, scale: 1.45 },
    { at: 6.5, seconds: 3.2, x: 0.5, y: 0.73, scale: 1.4 },
  ],
  taps: [
    { at: 2.0, x: 0.35, y: 0.4 },
    { at: 4.3, x: 0.681, y: 0.4 },
  ],
  captions: "",
  seconds: 0,
};

// The same, with the recording filling the top edge to edge.
export const DEMO_FULL_DEFAULTS: DemoSplitProps = {
  ...DEMO_SPLIT_DEFAULTS,
  demo: { ...DEMO_SPLIT_DEFAULTS.demo, fit: "fill", title: "" },
  seam: 1100,
  zooms: [
    { at: 2.0, seconds: 1.9, x: 0.41, y: 0.4, scale: 1.35 },
    { at: 6.5, seconds: 3.2, x: 0.5, y: 0.73, scale: 1.3 },
  ],
};

export const GREEN_SCREEN_DEFAULTS: GreenScreenProps = {
  sfx: true,
  person: { cutout: "", footage: "", scale: 0.62, x: 0, y: 0 },
  background: { src: "", focusX: 0.5, focusY: 0, start: 0, speed: 1, dim: 0 },
  scroll: [
    { at: 2.2, y: 0.45, seconds: 1.2 },
    { at: 4.8, y: 0.85, seconds: 1.2 },
  ],
  zooms: [{ at: 7.8, seconds: 2.4, x: 0.5, y: 0.86, scale: 1.3 }],
  taps: [],
  hook: { text: "Read *this* first", seconds: 2 },
  captions: "",
  captionTop: 1330,
  seconds: 0,
};

export const FACE_BUBBLE_DEFAULTS: FaceBubbleProps = {
  sfx: true,
  face: { src: "", focusY: 0.3, zoom: 1.5 },
  content: { src: "", focusX: 0.5, focusY: 0, start: 0, speed: 1, sound: false },
  bubble: { size: 380, shape: "circle", corner: "bottom-left" },
  moves: [{ at: 7.8, corner: "top-right" }],
  scroll: [
    { at: 2.2, y: 0.45, seconds: 1 },
    { at: 4.8, y: 0.9, seconds: 1 },
  ],
  zooms: [],
  taps: [{ at: 6.0, x: 0.73, y: 0.84 }],
  steps: [],
  hook: { text: "Watch me *fix this page*", seconds: 2 },
  captions: "",
  captionTop: 1070,
  seconds: 0,
};

export const LANDSCAPE_CLIP_DEFAULTS: LandscapeClipProps = {
  clip: { src: "", shape: "auto", focusX: 0.5, focusY: 0.3, start: 0, speed: 1 },
  backdrop: "blur",
  y: 880,
  title: "The part *nobody* tells you",
  label: "Your show · Episode 12",
  progress: true,
  zooms: [{ at: 4.8, seconds: 3, x: 0.5, y: 0.3, scale: 1.25 }],
  captions: "",
  seconds: 0,
};

export const DUET_DEFAULTS: DuetProps = {
  face: { src: "", focusY: 0.3, zoom: 1.15 },
  side: "left",
  you: "Me",
  clip: { src: "", label: "@creator", focusX: 0.5, focusY: 0.3, zoom: 1.15, start: 0, speed: 1, sound: false },
  title: "Wait for *the ending*",
  captions: "",
  seconds: 0,
};

export const BEFORE_AFTER_DEFAULTS: BeforeAfterProps = {
  sfx: true,
  before: { src: "", label: "Before", focusX: 0.5, focusY: 0.5 },
  after: { src: "", label: "After", focusX: 0.5, focusY: 0.5 },
  start: 1,
  slides: [
    { at: 2.2, x: 0.5, seconds: 1.2 },
    { at: 4.8, x: 0, seconds: 1 },
    { at: 7.8, x: 0.5, seconds: 0.8 },
  ],
  voice: "",
  hook: { text: "Same room, *one weekend*", seconds: 2 },
  captions: "",
  captionTop: 1300,
  seconds: 0,
};

export const B_ROLL_DEFAULTS: BRollProps = {
  sfx: true,
  face: { src: "", focusY: 0.3, zoom: 1 },
  cutaways: [
    { at: 2.2, seconds: 2.4, src: "", style: "split", motion: "in", label: "Your B-roll here" },
    { at: 4.8, seconds: 2.6, src: "", style: "full", motion: "left", label: "" },
    { at: 7.8, seconds: 2.0, src: "", style: "split", motion: "out", label: "" },
  ],
  hook: { text: "How it *started*", seconds: 2 },
  captions: "",
  captionTop: 880,
  seconds: 0,
};

// The sample scroll and tap land on the stand-in page: its plans section is at the bottom.
export const PHONE_DEMO_DEFAULTS: PhoneDemoProps = {
  sfx: true,
  face: { src: "", focusY: 0.3, zoom: 1.4 },
  screen: { src: "", focusY: 0, start: 0, speed: 1, sound: false },
  shows: [{ from: 2.2, to: 7.6 }],
  side: "right",
  scroll: [
    { at: 3.6, y: 0.5, seconds: 1 },
    { at: 5.4, y: 1, seconds: 1 },
  ],
  zooms: [],
  taps: [{ at: 6.6, x: 0.73, y: 0.84 }],
  hook: { text: "The app I *can't stop using*", seconds: 2 },
  captions: "",
  captionTop: 1290,
  seconds: 0,
};

export const LISTICLE_DEFAULTS: ListicleProps = {
  sfx: true,
  face: { src: "", focusY: 0.3, zoom: 1 },
  title: "3 edits that *keep people watching*",
  titleSeconds: 2,
  items: [
    { at: 2.2, text: "Cut the first second" },
    { at: 4.8, text: "Caption everything" },
    { at: 7.8, text: "End on a question" },
  ],
  countdown: false,
  itemTop: 960,
  captions: "",
  captionTop: 1150,
  seconds: 0,
};

export const TWO_UP_DEFAULTS: TwoUpProps = {
  top: { src: "", name: "Host", focusX: 0.5, focusY: 0.3, zoom: 1 },
  bottom: { src: "", name: "Guest", focusX: 0.5, focusY: 0.3, zoom: 1 },
  sound: "top",
  seam: 960,
  speakers: [
    { at: 0, who: "top" },
    { at: 4.8, who: "bottom" },
    { at: 7.8, who: "top" },
  ],
  dim: 0.3,
  hook: { text: "The answer *nobody* expected", seconds: 2 },
  captions: "",
  seconds: 0,
};

const STAND_IN_FACE = { src: "", focusY: 0.3, zoom: 1 };

// The caption looks: the same stand-in clip, a different `look` each.
const captionsDefaults = (look: CaptionsProps["look"]): CaptionsProps => ({
  face: STAND_IN_FACE,
  look,
  hook: { text: "", seconds: 0 },
  captions: "",
  captionTop: 1000,
  seconds: 0,
});
export const CAPTIONS_DEFAULTS: Record<(typeof CAPTION_IDS)[number], CaptionsProps> = {
  "Template-CaptionsMarker": captionsDefaults("marker"),
  "Template-CaptionsPop": captionsDefaults("pop"),
  "Template-CaptionsBox": captionsDefaults("box"),
  "Template-CaptionsKaraoke": captionsDefaults("karaoke"),
  "Template-CaptionsSingle": captionsDefaults("single"),
  "Template-CaptionsBold": captionsDefaults("bold"),
};

export const FACELESS_STORY_DEFAULTS: FacelessStoryProps = {
  voice: "",
  background: { src: "", focusX: 0.5, focusY: 0.5, dim: 0.35 },
  post: { name: "Story time", handle: "@yourhandle", title: "The day I almost *quit*", seconds: 2.4 },
  look: "bold",
  captions: "",
  captionTop: 900,
  seconds: 0,
};

export const CHAT_STORY_DEFAULTS: ChatStoryProps = {
  sfx: true,
  contact: { name: "Sam", status: "online" },
  messages: [
    { from: "them", text: "are you up?", at: 0 },
    { from: "me", text: "yeah why", at: 1.8 },
    { from: "them", text: "ok don't freak out", at: 3.3 },
    { from: "them", text: "but I think I found it", at: 4.6 },
    { from: "me", text: "found WHAT", at: 5.6 },
    { from: "them", text: "the thing you lost in 2019", at: 7.2 },
    { from: "me", text: "no way.", at: 8.4 },
  ],
  typing: 0.9,
  voice: "",
  seconds: 0,
};

export const AUDIOGRAM_DEFAULTS: AudiogramProps = {
  audio: "",
  start: 0,
  cover: "",
  title: "The one edit that changed everything",
  subtitle: "Your Show · Episode 12",
  look: "karaoke",
  captions: "",
  bars: 40,
  seconds: 0,
};

export const TOP_CAPTION_DEFAULTS: TopCaptionProps = {
  clip: { src: "", focusX: 0.5, focusY: 0.3, zoom: 1, start: 0, speed: 1, sound: true },
  caption: "When the client says *\"just one small change\"*",
  band: "light",
  bandBottom: 640,
  look: "pop",
  captions: "",
  captionTop: 1200,
  seconds: 0,
};

export const PHOTO_DUMP_DEFAULTS: PhotoDumpProps = {
  sfx: true,
  photos: [
    { src: "", caption: "day one" },
    { src: "", caption: "the view" },
    { src: "", caption: "too much coffee" },
    { src: "", caption: "lost, again" },
    { src: "", caption: "worth it" },
    { src: "", caption: "home" },
  ],
  style: "stack",
  beats: [],
  every: 1.1,
  hook: { text: "My March, *in photos*", seconds: 2 },
  counter: true,
  music: "",
  seconds: 0,
};

export const DAY_IN_LIFE_DEFAULTS: DayInLifeProps = {
  sfx: true,
  clips: [
    { src: "", time: "6:45 AM", label: "Up before the alarm", seconds: 2, sound: false, motion: "in" },
    { src: "", time: "7:30 AM", label: "First coffee", seconds: 2, sound: false, motion: "right" },
    { src: "", time: "12:15 PM", label: "Deep work", seconds: 2, sound: false, motion: "out" },
    { src: "", time: "6:00 PM", label: "Gym", seconds: 2, sound: false, motion: "left" },
    { src: "", time: "10:30 PM", label: "Lights out", seconds: 2, sound: false, motion: "in" },
  ],
  hook: { text: "A day in my life as a *video editor*", seconds: 1.8 },
  voice: "",
  look: "pop",
  captions: "",
  captionTop: 1150,
  seconds: 0,
};

export const HOW_TO_DEFAULTS: HowToProps = {
  sfx: true,
  footage: STAND_IN_FACE,
  hook: { text: "The *5-minute* version", seconds: 1.6 },
  needs: {
    title: "You'll need",
    from: 1.8,
    seconds: 3.4,
    items: [
      { text: "Your phone", at: 2.4 },
      { text: "A window", at: 3.1 },
      { text: "One take", at: 3.8 },
    ],
  },
  steps: [
    { at: 5.4, text: "Face the light" },
    { at: 7.8, text: "Say it in one breath" },
  ],
  timers: [{ at: 6.2, label: "Rest", minutes: 10, seconds: 1.6 }],
  look: "box",
  captions: "",
  captionTop: 1150,
  seconds: 0,
};

export const WORKOUT_DEFAULTS: WorkoutProps = {
  sfx: true,
  footage: STAND_IN_FACE,
  hook: { text: "10 minutes, *no equipment*", seconds: 1.6 },
  start: 1.6,
  intervals: [
    { name: "Squats", seconds: 3.5, kind: "work" },
    { name: "Rest", seconds: 1.5, kind: "rest" },
    { name: "Push-ups", seconds: 3.5, kind: "work" },
  ],
  label: "Round 1 of 3",
  look: "bold",
  captions: "",
  captionTop: 1150,
  seconds: 0,
};

export const TIER_LIST_DEFAULTS: TierListProps = {
  sfx: true,
  face: STAND_IN_FACE,
  hook: { text: "Ranking every *editing app*", seconds: 1.5 },
  tiers: [
    { label: "S", tone: "highlight" },
    { label: "A", tone: "accent" },
    { label: "B", tone: "light" },
    { label: "C", tone: "muted" },
  ],
  items: [
    { at: 2.0, text: "Phone app", tier: "A" },
    { at: 3.8, text: "Desktop editor", tier: "S" },
    { at: 5.6, text: "Free online one", tier: "C" },
    { at: 7.4, text: "Templates", tier: "B" },
  ],
  hold: 0.9,
  shift: 680,
  look: "marker",
  captions: "",
  seconds: 0,
};

export const QUIZ_DEFAULTS: QuizProps = {
  sfx: true,
  face: STAND_IN_FACE,
  hook: { text: "Can you get *both* right?", seconds: 1.5 },
  questions: [
    { at: 1.6, question: "A 30 fps video: how many frames in 2 seconds?", options: ["30", "60", "90"], answer: 1, think: 2 },
    { at: 5.0, question: "What shape is a vertical video?", options: ["16:9", "1:1", "9:16", "4:3"], answer: 2, think: 2 },
  ],
  outro: { text: "How many did you *get?*", at: 8.6 },
  shift: 680,
  look: "marker",
  captions: "",
  seconds: 0,
};

export const FREEZE_FRAME_DEFAULTS: FreezeFrameProps = {
  sfx: true,
  face: STAND_IN_FACE,
  hook: { text: "", seconds: 0 },
  freezes: [{ at: 3.0, seconds: 2.2, label: "Yep. *That's me.*", sub: "3 hours into a 10-minute edit", x: 0.5, y: 0.3, zoom: 1.35, ring: true }],
  look: "pop",
  captions: "",
  captionTop: 1150,
  labelTop: 1050,
};

export const CLIP_CAROUSEL_DEFAULTS: ClipCarouselProps = {
  sfx: true,
  clips: [1, 2, 3, 4, 5, 6].map((n) => ({ src: "", label: `Take ${n}` })),
  shows: [
    { at: 2.2, clip: 2, seconds: 2.4, sound: false },
    { at: 5.6, clip: 4, seconds: 2.4, sound: false },
  ],
  hook: { text: "Six takes. *One keeper.*", seconds: 1.8 },
  voice: "",
  captions: "",
  look: "marker",
  captionTop: 1150,
  seconds: 0,
};

// The stand-in's words: "This is the starter video. It can split the screen, or take it over. Every graphic
// is timed to a spoken word. Copy this folder to start a real one."
export const BACKDROP_SWAP_DEFAULTS: BackdropSwapProps = {
  sfx: true,
  person: { cutout: "", footage: "", scale: 0.8, x: 0, y: 0, headY: 0.29 },
  worlds: [
    { at: 0, style: "rays", tone: "accent", word: "", bubble: "", src: "" },
    { at: 2.19, style: "comic", tone: "light", word: "", bubble: "It can split the screen!", src: "" },
    { at: 4.8, style: "plain", tone: "dark", word: "Timed", bubble: "", src: "" },
    { at: 7.78, style: "dots", tone: "dark", word: "Copy", bubble: "", src: "" },
  ],
  wordY: 690,
  hook: { text: "Same me. *New world.*", seconds: 2 },
  captions: "",
  look: "marker",
  captionTop: 1300,
  seconds: 0,
};

export const GRID_DIVE_DEFAULTS: GridDiveProps = {
  sfx: true,
  items: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ src: "", label: `Project ${n}` })),
  columns: 3,
  dives: [
    { at: 2.0, item: 4, seconds: 2.4, sound: false },
    { at: 5.4, item: 2, seconds: 2.4, sound: false },
  ],
  hook: { text: "A year of *work*", seconds: 1.8 },
  voice: "",
  captions: "",
  look: "marker",
  captionTop: 1150,
  seconds: 0,
};

export const PICK_ONE_DEFAULTS: PickOneProps = {
  sfx: true,
  face: STAND_IN_FACE,
  options: [
    { src: "", label: "", at: 2.4 },
    { src: "", label: "", at: 3.0 },
    { src: "", label: "", at: 3.6 },
    { src: "", label: "", at: 4.2 },
  ],
  gridAt: 2.19,
  spotlights: [
    { at: 5.2, option: 0, seconds: 1 },
    { at: 6.3, option: 2, seconds: 1 },
  ],
  ask: { text: "Which one? *Comment a number*", at: 7.8 },
  hook: { text: "Help me *pick one*", seconds: 1.8 },
  captions: "",
  look: "marker",
  captionTop: 1150,
  seconds: 0,
};

// The stand-in's words: "This is the starter video. It can split the screen, or take it over. Every graphic
// is timed to a spoken word. Copy this folder to start a real one."
export const NEWS_RECAP_DEFAULTS: NewsRecapProps = {
  sfx: true,
  face: STAND_IN_FACE,
  hook: { text: "This week, *in two minutes*", seconds: 2 },
  kicker: "This week",
  stories: [
    {
      at: 2.19,
      title: "The panel can *split the screen*",
      tag: "Layouts",
      src: "",
      points: [
        { at: 2.6, text: "A card on top" },
        { at: 3.02, text: "You, still talking below" },
        { at: 3.8, text: "Or it takes it *over*" },
      ],
    },
    {
      at: 4.8,
      title: "Every graphic is *timed to a word*",
      tag: "Timing",
      src: "",
      points: [
        { at: 5.23, text: "Cued off the transcript" },
        { at: 6.0, text: "Re-cut? It re-syncs" },
      ],
    },
  ],
  recap: { title: "In *short*", at: 7.78 },
  shift: 680,
  look: "marker",
  captions: "",
  seconds: 0,
};

export const ZOOM_THROUGH_DEFAULTS: ZoomThroughProps = {
  sfx: true,
  items: [
    { src: "", label: "January", at: 0, x: 0.5, y: 0.5 },
    { src: "", label: "March", at: 3.2, x: 0.62, y: 0.5 },
    { src: "", label: "May", at: 4.7, x: 0.4, y: 0.56 },
    { src: "", label: "August", at: 6.2, x: 0.6, y: 0.46 },
    { src: "", label: "October", at: 7.7, x: 0.42, y: 0.52 },
    { src: "", label: "December", at: 9.2, x: 0.58, y: 0.5 },
  ],
  window: 0.34,
  hook: { text: "My year in *six pictures*", seconds: 1.5 },
  voice: "",
  captions: "",
  look: "marker",
  captionTop: 1150,
  seconds: 0,
};

export const QNA_DEFAULTS: QnAProps = {
  face: { src: "", focusY: 0.3, zoom: 1 },
  questions: [
    { at: 0, text: "Paste a real question here, word for word", from: "" },
    { at: 3.6, text: "Then the next one you were asked", from: "" },
    { at: 7.0, text: "Only questions people really sent you", from: "" },
  ],
  top: 820,
  ask: { text: "Ask yours in the *comments*", at: 9.6 },
  captions: "",
  look: "marker",
  captionTop: 1150,
  seconds: 0,
};

// Facts about this template itself, so the samples are true. Replace them with yours, each with its source.
export const FACTS_REEL_DEFAULTS: FactsReelProps = {
  sfx: true,
  title: "This template, *by the numbers*",
  titleSeconds: 1.8,
  facts: [
    { at: 2.0, value: 30, decimals: 0, prefix: "", suffix: "fps", line: "frames in *every second* of video", source: "theme.ts", src: "" },
    { at: 4.6, value: 2073600, decimals: 0, prefix: "", suffix: "", line: "pixels in *every frame*, 1080 × 1920", source: "theme.ts", src: "" },
    { at: 7.2, value: 8, decimals: 0, prefix: "", suffix: "", line: "sound effects, *made from code*", source: "npm run starter", src: "" },
  ],
  dim: 0.55,
  voice: "",
  captions: "",
  look: "marker",
  captionTop: 1300,
  seconds: 0,
};

export const CATALOG = catalog;
