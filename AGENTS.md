# Vertical videos and ads from a selfie

This project turns a selfie video and its script into a finished vertical video or ad (1080×1920, 30 fps) for TikTok, Reels, Shorts or a paid placement. The user films and cuts the footage in any editor. Everything on top of it (graphics, captions, sound effects, transitions, the thumbnail) is code, built with Remotion and timed to the words they speak.

The user may be new to code. Explain what you're doing in plain words, run the commands yourself, and show them results (stills, contact sheets, the render) rather than code.

## First time: their look

If `src/shared/theme.ts` still contains `PLACEHOLDER`, the look hasn't been set up. Before building a video, offer to do it: ask for the name for the end card, their colors (background, text, accent, a lighter accent, a rare highlight) and two Google Fonts (headlines and a monospace). Then replace every `PLACEHOLDER` in `theme.ts`, keep only font weights each font actually has, check text stays readable on its background, run `npm run lint`, render the starter and show them its thumbnail.

## Step by step: selfie + script → finished video

1. **The script.** The user pastes the script they'll read, or asks you to help write one. For an ad, see "Ads" below. Keep it: it's the source of every word on screen, and it shows where Whisper misheard.
2. **Filming.** Vertical, 30 fps, phone at eye level, face in the upper half with a little headroom, a plain background. Short takes are fine. They cut out mistakes and long pauses in any editor (CapCut, DaVinci Resolve, iMovie…) and export **one file at 30 fps** into `inbox/`, with any screen recording beside it (`inbox/my-video.mp4`, `inbox/my-video-screen.mov`).
3. **Load it** with `./sync.sh <video> inbox/<file>`. This converts the footage into `public/<video>/` and writes a word-level transcript to `src/<video>/data/`. Then check the frame rate (`ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate inbox/<file>`): if it isn't 30, ask for a 30 fps re-export before building. Compare the transcript with the script and fix any misheard words (see "Things to watch for").
4. **Look at the footage** with `scripts/contact-sheet.mjs`, and find the face with `node scripts/track-face.mjs <video>`. Then **pitch the concept before building**: each beat with its time, its layout, its graphic, the words on screen (taken from the script), the sound effects, the background music (one of the three light tracks, the user's own, or none) and a thumbnail idea. Wait for a yes, unless the user's prompt says the concept is already approved.
5. **Start the video from the starter.** Copy `src/starter/` to `src/<video>/`, leaving out `data/` (sync already wrote that). Rename the `Starter` ids and names (`Starter-Hook` → `MyVideo-Hook`, `StarterFinal` → `MyVideoFinal`…) and the `starter/cutout.webm` path, add a line to `src/Root.tsx`, and add a case to `render.sh`.
6. **Find the cuts between takes** with `node scripts/find-cuts.mjs <video>`, and land layout switches or scribble wipes on them so the jumps don't show.
7. **Drawings behind the speaker** (optional, macOS only): run `node scripts/cutout.mjs <video>`, then `node scripts/track-scene.mjs <video> <bottom px> [shot cuts…]`. Without them, delete the starter's `Ring` graphic, the `SCENE` line in `cues.ts`, and the `PersonOnTop` layer and cutout in `<Name>Final.tsx` and `Thumbnail.tsx`.
8. **Build the plan** in `src/<video>/plan.ts`: layouts, graphics, camera moves, captions and sound effects, all hung off spoken words. Then the thumbnail.
9. **Check, render, review.** Run the checks below, render with `./render.sh <video>`, and have the user watch and listen. Re-cuts go back through step 3: `./sync.sh` again, and everything re-syncs to the words.

## Commands

```bash
npm run dev                                      # Remotion Studio: one sidebar folder per video
npm run lint                                     # eslint and tsc
npm run starter                                  # builds the starter's stand-in footage, sound effects and music
./sync.sh <video> inbox/my-video.mp4             # load a new or re-edited cut and transcribe it
./render.sh <video>                              # finished video, thumbnail and every separate graphic
./render.sh <video> final                        # just the finished video and thumbnail
./render.sh <video> <GraphicId>                  # one graphic
node scripts/find-cuts.mjs <video>               # where the cut jumps between takes
node scripts/cutout.mjs <video>                  # the person cut out of the background (macOS, Apple Vision)
node scripts/track-scene.mjs <video> <px> [cuts] # how the background moves. Keep the person below <px>
node scripts/track-face.mjs <video>              # where the face is (macOS), for placing graphics
node scripts/sharpest-frames.mjs <video>         # crispest frames, for thumbnails
node scripts/prep-music.mjs <file> [name]        # the user's own background track, into public/music/ at the right loudness
node scripts/contact-sheet.mjs <file> <out.png> <columns> <width> <seconds…>  # grid of frames
node scripts/capture-page.mjs <url> <out.png>    # screenshot of a web page, for on-screen sources
./render.sh templates [<id>]                     # the template library: the 15-second ad, the layouts, every overlay and scene
node scripts/template-gallery.mjs [<id>|--page]  # preview videos of the templates and a gallery page, in out/templates/gallery/
```

## Layout

One name per video, used everywhere:

- `inbox/`: the user's exports and screen recordings, as they drop them
- `public/<video>/`: footage (`aroll.mp4`, `aroll-last.png`, `cutout.webm`, a converted `screen.mp4`)
- `src/<video>/`: `plan.ts` (timing, layouts, graphics, camera, sound effects), `graphics/`, `data/` (generated)
- `out/<video>/`: finished files
- `public/sfx/`: sound effects
- `public/music/`: background tracks (`calm.wav`, `lofi.wav`, `bright.wav`, and the user's own)
- `src/templates/`: ready-made templates for ads, Shorts and Reels (see "Templates")
- `src/shared/`: `theme.ts` (the look), `layout.tsx` (FACE/SPLIT/FULL), the pieces below, `fx.tsx` (camera moves, footage, cutout layer), `cues.ts`, `MarkerCaptions.tsx` (and the other caption looks in `CaptionStyles.tsx`), `Kinetic.tsx`, `cover.tsx`, `faces.tsx`, and the paint-pen kit in `ink.tsx` and `ScribbleWipe.tsx`

`src/starter/` is the template: a 10-second video that shows every piece and all three layouts. Its footage is a generated silhouette (with the macOS `say` voice), made by `npm run starter`, so it holds nothing real. `render.sh` makes it if it's missing.

## The look

One consistent look on every video, set in `src/shared/theme.ts`. Use its role names (`C.bg`, `C.text`, `C.accent`, `C.accentLight`, `C.highlight`), never raw hex values in a graphic, so changing the theme changes everything.

- **Colors:** `bg` for panels and cards, `text` on top of it, `accent` for emphasis and the word being spoken, `accentLight` for small text on `bg`. `highlight` is rare: only "it worked" or money moments. Red, green and amber are for states such as errors and success.
- **Type:** the headline font (`fontFamily`) for headlines and captions, `MONO` for numbers, code and labels.
- **Style:** flat color by default: no gradients, glows or stock "AI" imagery. Motion is fast and crisp: entrances settle with little overshoot, exits take 6-8 frames (`EXIT` in `anim.ts`), and nothing floats idly. Most graphics are flat cards and type. If the user wants a different style, follow them.
- **Paint pen:** an accent only. Scribble wipes hide cuts, plus the occasional hand-drawn circle (`sketchRing`) or underline.
- **No real company logos.** Name companies in text.

The pieces, all in `src/shared/`:

- `HookText`: one to three huge words that slam in on a cue, with an optional mono line under them.
- `NumberCounter`: counts between values with an ease-out, with thousands separators and an optional prefix or suffix.
- `TextCard`: a short fact on a dark panel with an accent rule and an optional label or list. `TextCards` stacks several, one at a time.
- `Kinetic`: word-by-word headline text. `*word*` boxes a word in the accent, `!word!` in red, `+word+` in green.
- `SourceTag`: a small "Source: …" line at the bottom-left of the safe area. It moves to the panel's top-left during SPLIT.
- `EndCard`: the name from `theme.ts` plus a one-line call to action.
- `ScreenInsert`: a full-screen screen recording, muted and sped up to fit, with a label.
- `Receipts`: two cropped screenshots (from `capture-page.mjs`) with an underline and highlights, for showing a source.
- `ScribbleWipe`: a marker scribble that covers the frame, to hide a cut.

## Templates

`src/templates/` is a library of ready-made graphics and formats for TikToks, Reels, Shorts and ads, in Studio's `templates` folder. Each has a zod schema, so its words and numbers can be edited in Studio's right-hand panel and rendered with its Render button. They all read `theme.ts`.

- **Overlays** (transparent, with a `bg` prop like the pieces above): `LowerThird`, `Sticker`, `CtaButton`, `Callout`, `WordSlam`, `Spotlight`, `DayCounter`, `Stopwatch`, `CommentReply`, `FollowPrompt`, `PriceTag`, `Rating`, `ArrowPoint` (a hand-drawn marker arrow from a label to a point), `Stamp`, `LoadingBar`, `Countdown`, `LocationPin`, `LinkSticker`, `Versus`, `Achievement`, `IconBurst`, `NextPart` (a teaser for a series' next part), `QuestionBanner` (the street-interview question across the top), `AskMe` (a viewer's question as a sticker), `VideoProgress` (a bar across the whole video with chapter marks; render it as long as the video), `StatusMorph` (one pill that morphs on each cue: a button, a spinner, a check, a status line), `EchoWord` (a word slamming down with outline copies stacking around it), `ProfileCard` (the speaker framed as a collectible card, seen through its `window`, with stat bars), `CursorClick` (a pointer or fingertip dot gliding between points and clicking, timed to the recording under it), `ModeToggle` ("Honest mode" with a switch that flips ON), `WordStack` (a line built into a tight tower of same-width words, each slamming in at the bottom as it's said), `Odometer` (a number rolling into place digit by digit like a mechanical counter), `WordWheel` (a drum of words under a lead line, rolling to the next on each cue: "By day I'm a → designer / editor / runner"), `SplitFlap` (a departures board whose flap tiles flip through the alphabet onto each message), `OpinionSlider` (a knob with a face gliding between two verdicts, frowning on the left and grinning on the right, with a word over it), `Ticket` (a ticket or boarding pass sliding up, its stub tearing off on cue), `Celebrate` (confetti bursting up and fluttering down, or hearts rising like live-stream likes, from one or more points), `SpeedLines` (anime focus lines rushing in toward the face on a cue), `SpeechBubble` (a comic bubble by the head, `say`, `think` or `shout`, its words typing in), `CreditsRoll` (end credits rolling up over the speaker, then a closing line), `TearCalendar` (a desk calendar tearing off pages faster and faster until it lands on a date), `NewsTicker` (a band with a tag, a headline that changes on cues and a crawling strip) and `QuestionJar` (a jar of paper slips: on each cue one flies out and unfolds into a note with a question on it) sit over the speaker. `Checklist`, `StatReveal`, `QuoteCard`, `Steps`, `ChatBubbles`, `Notifications`, `Poll`, `SearchBar`, `TagCloud`, `Terminal`, `Gauge`, `PriceBreakdown`, `StreakCalendar` (a month crossed off in marker), `RouteLine` (a plane, car or train between two places), `Bento` (feature cards snapping into a grid of slots as they're named) `SwipeDeck` (a deck of picture cards, each swiped right with a heart or left with a cross on its cue), `PhotoMarquee` (lanes of pictures sliding past forever, rows sideways or columns up and down, each lane the opposite way), `BarrelReel` (a slot-machine drum of pictures that rolls and lands on the one named, with its label) `Coverflow` (a sideways row whose middle picture faces the camera, stepping along on each cue), `QuestionDeck` (a deck of question cards, the top one flipping over on each cue and tossed aside on the next) and `FaqAccordion` (a list of questions opening one at a time to show each short answer) fill the SPLIT panel (mark them `split: true` in a plan) and stay readable straight over footage too. `Spotlight` dims only on transparent renders; its green-screen version is just the ring and label.
- **Transitions** (overlays, in `transitions/`): `BlockWipe`, `IrisWipe`, `TextWall` (rows of one word sliding in from alternate sides), `TileWipe` (squares popping in from a point), `Blinds` (slats closing across or down), `RingWipe` (rings in the theme's colors bursting from a point), `ShutterWipe` (camera aperture blades turning shut and open again), `PaperTear` (a sheet with ragged torn edges sweeping across, any direction) and `ComicBurst` (a jagged comic starburst with a word in it exploding from a point) run one second and cover the frame completely at frame 15, so a cut between two clips placed there can't be seen. Start one 0.5 s before the cut. Each exports its covered frames (`TEXT_WALL`, `TILE_WIPE`, `BLINDS`, `RING_WIPE`, `SHUTTER_WIPE`, `PAPER_TEAR`, `COMIC_BURST`…).
- **Scenes** (full-screen inserts): `Headline`, `Comparison`, `Offer`, `BarChart`, `ListicleNumber`, `DonutChart`, `LineChart`, `MythFact`, `Timeline`, `Ranking`, `ChapterTitle`, `TiltedWall` (an endless tilted wall of pictures panning slowly; on each cue one lifts out big with its label) and `PhotoHelix` (pictures spiralling up a turning helix, for intro and recap montages). The galleries take the user's pictures or clips (a clip shows a still, and plays once it's the one landed or lifted) and share `picture.tsx`. Their text stays inside `ZONE` in `kit.tsx`, the platforms' safe area.
- **`Ad15`** (`Template-Ad15`): a complete 15-second ad with no footage, built from the same pieces: hook (on screen at frame 0) → old way vs new way → proof → offer → the ask, each scene swiping up into the next. Each scene's length is a prop, and the composition's length follows. It plays `music/bright.wav` underneath.
- **Layouts** (`templates-Layouts`): the user's own footage, framed, as a finished video. Each takes file paths in `public/` and its `calculateMetadata` reads their length and shape, so the video runs as long as the main footage (or `seconds`). With empty paths they use stand-ins (the starter's footage and cutout, `DemoStandIn`, `PageStandIn`), and their sample times are timed to those. They share `layouts/kit.tsx`: a `hook` on screen at frame 0, numbered `steps`, `zooms` and `taps` whose `x`/`y` run 0-1 across the picture (so they hold however it's cropped), `scroll` for tall screenshots, and `captions`, a word-timed `.json` in `public/` (copy the video's checked `captions.json` there). Take times from cues, and zoom and tap times from the recording itself. Check any screen recording for secrets before it goes in `public/`. Every full video (the layouts, the caption looks and `Ad15`) also takes `music`, background music that dips under the voice (see "Background music" below); the ones that bring their own sound (`LandscapeClip`, `TwoUp`, `Duet`, `Audiogram`, `TopCaption`) start with none, and `PhotoDump` has its own `music` for a song to cut to.
  - `DemoSplit` (`Template-DemoSplit`): a screen recording on top in a browser-style window, the speaker below. A phone recording fills the top instead (`fit: "auto"`).
  - `DemoFull` (`Template-DemoFull`): the same component with `fit: "fill"`: the recording fills the top edge to edge, cropped; `demo.focusX`/`focusY` pick which part stays.
  - `GreenScreen` (`Template-GreenScreen`): the speaker's cutout (`person.cutout`, from `scripts/cutout.mjs`) over a picture or video (`background.src`), with `person.footage` for the voice and length. `scale`, `x` and `y` place the person; `scroll` moves a tall screenshot as they talk. macOS only, since the cutout is.
  - `FaceBubble` (`Template-FaceBubble`): a recording or picture fills the frame (`content.src`) and the speaker talks from a round (or rounded) bubble in a corner; `moves` glides it to another corner on a cue so it doesn't cover what's being shown.
  - `LandscapeClip` (`Template-LandscapeClip`): a horizontal clip full width in the middle over a blurred copy of itself, a `title` and `label` above (the title is the hook, landed at frame 0), captions below, a progress bar, and `zooms` as punch-ins. For podcast, interview and YouTube clips. Only clips the user owns or has the rights to.
  - `TwoUp` (`Template-TwoUp`): two people stacked with name tags; `speakers` says who's talking from when, and the other dims. Two camera files, or one wide shot of both with the same `src` in each half and different `focusX` and `zoom`. `sound` picks whose recording's audio plays.
  - `Duet` (`Template-Duet`): the speaker and another video side by side, a title above and captions across both. Only a clip the user has the rights to.
  - `BeforeAfter` (`Template-BeforeAfter`): two pictures or videos with a slider that wipes between them on cue (`start`, then `slides`), over the user's `voice` (a video or audio file, which also sets the length). Ad platforms restrict before/after images for health, weight and beauty.
  - `BRoll` (`Template-BRoll`): the speaker full frame, with the user's own pictures and clips cutting in on cue (`cutaways`), either `full` screen or `split` (the picture fills the top half while the speaker slides down), each with a slow push. A clip plays from its start when it cuts in. Hide jumps in the speaker's footage under a full cutaway.
  - `PhoneDemo` (`Template-PhoneDemo`): a plain phone pops up beside the speaker (`shows`) playing a phone screen recording or a tall screenshot, while the speaker slides aside (a `face.zoom` above 1 leaves room). The recording starts each time the phone comes up; `scroll`, `zooms` and `taps` run on the video's clock.
  - `Listicle` (`Template-Listicle`): the "top 5" format. The `title` is big at frame 0, shrinks into a header with a progress bar at `titleSeconds`, and each of the `items` slams in with its number on its cue (`countdown` numbers them down).
  - `FacelessStory` (`Template-FacelessStory`): no face on camera: the `voice` (which sets the length) over a looping `background` clip or picture, darkened by `dim`, with big captions and a `post` card (name, handle, the story's title) on screen at frame 0.
  - `ChatStory` (`Template-ChatStory`): a story told as a text thread. `messages` (`me` or `them`) pop in at their times, with typing dots before theirs, and the thread scrolls as it fills. Only a real chat shared with permission (names and numbers removed), or one that's clearly made up.
  - `Audiogram` (`Template-Audiogram`): an audio clip with no video, from `start` seconds in: `cover` art, title, a waveform drawn from the sound, captions and a progress bar. Its captions are a transcript of the whole audio.
  - `TopCaption` (`Template-TopCaption`): the meme format: one line in a light or dark `band` across the top and the `clip` below it.
  - `PhotoDump` (`Template-PhotoDump`): `photos` (pictures or short clips) land on a pile like prints (`stack`) or fill the frame (`full`), each on a beat of the song (`beats`, or one every `every` seconds), with a handwritten caption and a shutter click. Check the rights to any song.
  - `DayInLife` (`Template-DayInLife`): `clips` one after another, each with its `time` of day; a clock in the corner rolls forward to it, a bar shows how far through the day it is, and a label says what's happening.
  - `HowTo` (`Template-HowTo`): recipes and tutorials over the user's footage: a `needs` card ticks each thing off as it's named, `steps` show "Step 2 of 4" at the top, and `timers` run a long wait (`minutes`) down in a few `seconds`.
  - `Workout` (`Template-Workout`): `intervals` from `start`, one after another: the exercise, a ring counting down (work in the accent, rest in green), what's next, and the whole workout as a bar across the top.
  - `TierList` (`Template-TierList`): the board fills the SPLIT panel after the hook; each of the `items` pops up big at its cue and flies into its `tier` row after `hold` seconds.
  - `Quiz` (`Template-Quiz`): each question and its options fill the SPLIT panel, a ring counts down `think` seconds, then the `answer` lights up green; an `outro` line asks for comments. Check every answer.
  - `FreezeFrame` (`Template-FreezeFrame`): at each of the `freezes` the footage stops, goes grey and punches in on `x`/`y`, with a ring and a label, then carries on from the same frame. The video grows by the freezes, and its captions shift to match. Times are seconds into the footage.
  - `ClipCarousel` (`Template-ClipCarousel`): the user's vertical `clips` stand on a turning ring; at each of the `shows` the ring turns that clip to the front and it swings out to fill the frame and plays from its start, then drops back. An optional `voice` (a voiceover, which then sets the length) with `captions`. Only customers' clips shown with their permission.
  - `BackdropSwap` (`Template-BackdropSwap`): the speaker's cutout over `worlds` drawn in code, each from its cue, opening in a circle from behind the head (`person.headY`): `rays`, `comic` (the speaker turns black and white, with speed lines), `dots`, `grid`, `plain` or the user's own `picture`. Each can put a huge `word` behind the speaker (at `wordY`) and a speech `bubble` by the head. macOS only, since the cutout is.
  - `GridDive` (`Template-GridDive`): a wall of the user's pictures and clips (`items`, in `columns`); at each of the `dives` the camera dives into one until it fills the frame (a clip plays from its start, with its `label` at the top), then pulls back out. An optional `voice` and `captions`.
  - `PickOne` (`Template-PickOne`): the speaker full frame, then at `gridAt` shrinking into a bubble at the top while the `options` land in a numbered grid at their cues; `spotlights` light one up while the rest dim, and the `ask` ("Which one? *Comment a number*") replaces the captions under the bubble at the end.
  - `NewsRecap` (`Template-NewsRecap`): "this week in…": after the hook each of the `stories` fills the SPLIT panel as a card (its number, a `tag`, the headline, a picture or clip, and up to three `points` ticking in on their cues) with a progress bar across the top, then the `recap` lists every headline. Only real news, checked.
  - `FactsReel` (`Template-FactsReel`): the facts format: the `title` is big at frame 0 and shrinks into a header, then each of the `facts` rolls its number up huge over a picture or clip, with a line and its `source`, and a heartbeat line sweeps in the next. An optional `voice` (which sets the length) and `captions`. Only real facts, each with its source.
  - `ZoomThrough` (`Template-ZoomThrough`): an endless zoom through the user's pictures and clips (`items`): each waits as a small framed window (`window`, a share of the frame's width, placed at its `x`/`y`) inside the one before, and the camera zooms through it to land on its `at`, with its label and a count. A clip plays from when the zoom into it starts. An optional `voice` (which sets the length) and `captions`.
  - `QnA` (`Template-QnA`): a plain Q&A, for answering followers' questions. The question being answered sits word for word in a simple box (`top`, under the chin by default) with `from` under it (who asked, only if they're happy to be named; empty = none). Each of the `questions` replaces the one before at its `at`, with no motion beyond a quick fade; put the first at 0 so it's on screen at frame 0. Captions run under it, and the `ask` line ("Ask yours in the *comments*") takes the box at the end.
- **Caption looks** (`templates-Captions`, `CaptionStyles.tsx`): `marker` (the default `MarkerCaptions`), `pop` (word by word), `box` (an accent box behind the word being said), `karaoke` (the line fills as it's said), `single` (one big word at a time) and `bold` (three uppercase words). Every layout with captions has a `look` prop; `Template-Captions<Look>` shows each over the stand-in. In a video, swap `MarkerCaptions` for `StyledCaptions` with a `look` to use another.

Using them:

- **In a video,** a template goes in that video's `plan.ts` like any graphic: its component, schema and props. Times inside props (`items[].at`, `steps[].at`, `messages[].at`, `pressAt`) are seconds into the clip, so take them from cues: `at("phrase") - start`.
- **Their props in `registry.ts` are samples** that only show what fits. Replace every word and number with the user's own before rendering anything to post: their script, their real figures with a source, real reviews quoted word for word in `QuoteCard`. Never invent a review, a previous price (`Offer`'s `was`), a statistic, a poll result (`Poll`'s percentages), a notification (`Notifications`), a time (`Stopwatch`), a comment (`CommentReply`), a rating (`Rating`), a previous price (`PriceTag`'s `was`), a cost (`PriceBreakdown`), a milestone (`Achievement`), a viewer's question (`AskMe`, `QnA`, `QuestionDeck`, `QuestionJar`: only questions the user was really asked, word for word, and a handle only with that person's OK), a streak (`StreakCalendar`), a quiz answer (`Quiz`) or a stat on a `ProfileCard` (its bars are the user's own playful self-ratings, never presented as measured), a number on an `Odometer`, a fact or its source in `FactsReel`, a credit in `CreditsRoll` (only the people and things that really made the video) or a headline in `NewsTicker` (only real news or the user's own updates, never styled as a real news channel). `FaqAccordion`'s answers must be accurate. A text story (`ChatStory`) is a real chat shared with permission or clearly made up. `Terminal` shows only real commands, never a key, token or private path.
- **Adding or changing one:** `catalog.json` holds each template's name, kind, description and preview layout (`face`, `split` or `transition`; kinds are `overlay`, `insert`, `layout`, `captions` and `ad`) (and the ad's scene lengths); `registry.ts` lists the same ids with their components, which `tsc` checks. Add a new template to both, then run `node scripts/template-gallery.mjs <id>`.
- **The gallery** (`node scripts/template-gallery.mjs`) renders a half-size preview of each template, overlays and layouts over the starter's stand-in footage, and builds `out/templates/gallery/index.html` in the theme's colors and fonts. To share or view it as an artifact, publish that folder's files (`index.html`, `video/`, `poster/`), republishing to the same artifact after changes.

## How a video is put together

- **Timing hangs off spoken words.** Everything in `plan.ts` comes from `at("phrase")`, so a re-edited cut re-syncs itself. If a phrase goes missing, the render stops and names it. Cuts come from `find-cuts.mjs` and go through `cutBefore`, which stops the render if a re-edit has moved them.
- **Three layouts,** listed in a plan's `LAYOUT` and switched on a cue: FACE (the speaker full-frame), SPLIT (a panel over the top half while the footage slides down), and FULL (a full-screen insert while the speaker's audio keeps playing). Mark a graphic `split: true` to draw it on the panel.
- **Layers, bottom to top:** footage, "behind" drawings, the speaker's cutout, the SPLIT panel and its graphics, "front" overlays, captions, full-screen inserts, then the "top" layer: source lines, wipes, and any split graphic that must stay up while an insert comes in under it. See `StarterFinal.tsx`. The cutout takes the same camera moves and SPLIT slide as the footage, or the two come apart.
- **Hide every cut between takes.** Land a layout switch on it, start an insert just before it, or put a scribble wipe there. The frame is solid at a wipe's midpoint, so anything that changes there can't be seen. Trimmed pauses leave small jumps mid-sentence too; a wipe there would cover the face, so make those zoom cuts (a punch change on the cut frame). Punch in on alternate FACE beats. In SPLIT keep punches to about 4%, grown from the face, so the head stays below the panel.
- **Fit the graphics to the user's framing.** Check each new cut with `track-face.mjs` and a contact sheet. Captions go just under the chin (`CAPTION_TOP` in the plan). In SPLIT the footage slides down by the shift passed to `SplitShift`: set it per video so the top of the head lands just under the panel (about `SPLIT.panel` + 40 minus the y where the head starts). The end card sits on the chest (`EndCard`'s `y`).
- **Background music** is `MUSIC` in the plan: `{ src, volume }`, played by `MusicBed` in `shared/Music.tsx` and turned off with the final composition's `music` prop. It's light by default (`volume: 0.2`, about 20 dB under the voice), loops if the track is shorter than the video, fades in and out, and dips while the speaker talks, using the transcript, coming up a little in pauses and under the end card. `npm run starter` makes three tracks with no license to worry about: `calm.wav` (soft chords), `lofi.wav` (keys over a lazy beat) and `bright.wav` (a light plucked pattern). For the user's own track, run `node scripts/prep-music.mjs`, which evens it out to the same loudness (-20 LUFS) so `volume` means the same on every track. Only music the user has the rights to: an ad needs a licensed or commercial-library track, and a popular song can get a post muted. If the user will add a sound in the app instead, set `src` to `""`.
- **Captions** sit on the chest in FACE and inside the panel in SPLIT. They step aside when the same words are already big on screen, during full-screen inserts and under the end card.
- **Drawings stick to the background** with `useSticky` and `scene.json`. A clip using it must stay inside one shot.
- **Frame 0 is what feeds and covers often show.** Have the hook on screen by then: start the first hook a moment before 0 (a negative `start`) so it has landed on frame 0, and check frame 0 on a still.

## Ads

When the video is an ad, ask for the product, the offer, who it's for, the call to action and where it will run. Then:

- **Hook in the first two seconds:** the problem or the payoff, big on screen from frame 0. One idea per ad.
- **Proof before the ask:** a number, a demo (a screen recording) or a result the user can stand behind. Every claim needs a source the user has given you; put a `SourceTag` under any statistic. Never invent testimonials, reviews, prices, results or urgency ("only 3 left").
- **End on the call to action:** the `EndCard` line matches the offer and the button the platform shows, in a few words.
- **Safe zones:** ad placements cover even more of the frame than organic posts. Keep anything people must read between `SAFE_TOP` and `SAFE_BOTTOM`, and between y 285 and 1635 if it may run as a 4:5 feed crop.
- **Captions on by default** (most people watch muted). `render.sh` also makes a version without captions, for platforms that add their own.
- **Platform rules:** ad platforms restrict before/after images, health and income claims, and copy that implies the viewer has a personal trait ("Are you in debt?"). Don't use logos or trademarks the user doesn't own. When unsure, tell the user what to check in the platform's ad policy.

## Before calling a video done

- Look at contact sheets of every beat. Check nothing important is hidden by the head, especially during a zoom, and that no text sits outside the safe area.
- Measure the audio with `ffmpeg -hide_banner -nostats -i <file> -af ebur128=peak=true -f null -`. Aim for about -14 LUFS with peaks under -1 dBFS. A sound effect over a loud word can clip, so check peaks after adding any. Music at its default volume barely moves the total.
- You can't hear audio. Say so, and ask the user to listen, especially to any new sound effect and to how the music sits under the voice.
- Run `npm run lint`.

## Working with the user

- **No words beyond the script:** on-screen text comes from what the user says or from their prompt.
- **Plain words for anyone scrolling:** short on-screen text must not be misreadable out of context. Check it against what's in the frame.
- **Accuracy:** check facts before they go on screen. When a real product appears, use real screens or an accurate rebuild, and never imply features it doesn't have. A source line only sits under the facts it's the source for.
- **Keep it moving.** A static stretch loses viewers. Keep the speaker on screen (SPLIT, with the panel building word by word as it's said) and save FULL for inserts that move on their own, such as screen recordings. Something on screen should change every couple of seconds.
- **Thumbnails:** find sharp frames with `sharpest-frames.mjs`, then look at them, because sharpness says nothing about the expression. Pauses between sentences give the best faces: a relaxed or closed mouth, eyes on the lens. Render a thumbnail as a one-frame composition (see `src/starter/Compositions.tsx`). The face sits in the top third, so thumbnail type goes below the chin. Offer a couple of alternates.

## Things to watch for

- **Whisper mishears names and brand words.** Correct them in `src/<video>/data/fixes.json` (`[{ "from": ["cloud"], "to": ["Claude"] }]`), then rerun `node scripts/clean-captions.mjs <video>`. A fix with the same number of words keeps each word's timing; `"to": []` deletes a word. Ask the user when unsure of a name.
- **Whisper adds stray marks.** After every sync, scan `captions.json` for quote marks, `[BLANK_AUDIO]` and anything else that isn't a spoken word, and fix them the same way.
- **24 fps exports.** Some editors export at 24 fps from 30 fps footage, which judders. The fix is a 30 fps timeline and a fresh export; frames the editor dropped can't be recovered.
- **A black last frame.** Some exports end on a near-black frame, which `find-cuts.mjs` reports as a huge cut at the very end. Clamp `FOOTAGE.durationSec` in the video's `cues.ts` to just before it.
- **Soft screen recordings.** A recording that went through a different-shaped canvas can arrive large but blurry. Look at a 1:1 crop before converting. A soft recording can't be sharpened back, and cropping in makes it worse: ask for the original capture, or an export on a 9:16 canvas.
- **Secrets in screen recordings.** Watch for API keys, tokens, emails and private details. Trim them away, or erase them with ffmpeg's `delogo` while converting to `public/<video>/screen.mp4`, so they never enter the project. If a spot moves, hide it with a full-screen cover from `cover.tsx` and use `assertCovered` so the render stops if the range isn't fully covered.
- **Renders that time out** with `A delayRender() "Waiting for root component to load"`: the browser's GPU process has stalled. `scripts/chrome.sh` works around it and `render.sh` already uses it. Direct `npx remotion render`, `still` or `compositions` commands need `--browser-executable=$PWD/scripts/chrome.sh`. A one-off `Timeout … Fetching … aroll.mp4` usually goes away on a second run. Don't pipe `render.sh` through `tail`: that hides its exit code.
- **`<Still>` runs at 1 fps,** which turns `trimBefore` frame numbers into seconds. Use a one-frame `<Composition>` instead.
- **Footage must go through `OffthreadVideo`.** Chrome's hardware decoder fails on macOS during renders.
- **Sound effects and music.** The starter's eight sound effects (`marker`, `whip`, `whoosh`, `scribble`, `ding`, `pop`, `tick`, `shutter`) and three music tracks are synthesized by `npm run starter`, so they carry no license. Check the license of any sound or music the user adds before it goes in a public video or an ad.
- **macOS-only parts.** `cutout.mjs` and `track-face.mjs` use Apple's Vision framework, and the starter's voice uses `say`. Elsewhere, skip drawings behind the speaker and place graphics from contact sheets.

## Not supported yet

- **Horizontal video.** Everything is vertical, at 1080×1920. `prep-footage.mjs` crops other shapes and warns. A 16:9 version would need `theme.ts` and the many layouts that assume 1080×1920 to change.
