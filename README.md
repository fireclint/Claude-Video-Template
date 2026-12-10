# Claude Video Template

Turn a selfie video and a script into a finished vertical video, with animated graphics, captions, sound effects, light background music and a thumbnail. Use it for TikToks, Reels and YouTube Shorts, or for ads.

You film yourself reading your script and cut out the mistakes in any editor. [Claude Code](https://claude.com/claude-code) does the rest. It transcribes your words, pitches you a plan, then builds everything on top as code with [Remotion](https://www.remotion.dev), each graphic timed to the exact word you say it on. If you re-cut the video later, everything re-syncs itself.

## What's inside

- **Word-level transcription** with Whisper, run on your own computer. No uploads, no accounts.
- **Three layouts** a video switches between: you full-screen, a split screen with a graphic panel above you, and full-screen inserts such as screen recordings.
- **A kit of animated pieces:** huge hook words, number counters, fact cards, source lines, an end card with your call to action, screen-recording inserts, captions that highlight the word you're saying, scribble wipes that hide your cuts, and hand-drawn circles that sit *behind* you.
- **Light background music** that dips while you talk and comes up in the pauses. Three tracks come with it, made on your computer so they're free to use, or bring your own.
- **A starter video** that shows every piece, using a generated silhouette instead of real footage.
- **`AGENTS.md`**, the step-by-step instructions your AI agent follows, from your script to the finished render, including the checks it runs before it calls a video done. `CLAUDE.md` points Claude Code to the same file.

## What you need

- **A Mac.** Cutting you out of the background and finding your face use Apple's Vision framework, and the starter's demo voice uses macOS's `say`.
- **Node.js** 20.19 or later: [nodejs.org](https://nodejs.org)
- **ffmpeg:** `brew install ffmpeg` (if you don't have Homebrew, get it at [brew.sh](https://brew.sh))
- **Xcode Command Line Tools:** `xcode-select --install`
- **[Claude Code](https://claude.com/claude-code)**, or another AI coding agent: see [Using another AI agent](#using-another-ai-agent)
- About **2 GB of free disk** for Whisper's speech model, which downloads the first time you transcribe a video.

## Install

1. Download `claude-video-template.zip` and unzip it, or clone this repo.
2. Open Terminal in that folder. For example, if it's in Downloads:

   ```bash
   cd ~/Downloads/claude-video-template
   ```

3. Install and try the starter:

   ```bash
   npm install
   npm run starter   # builds the starter's demo footage, its eight sound effects and three music tracks
   npm run dev       # opens Remotion Studio in your browser
   ```

In Studio, open the `starter` folder and play `Starter-Final`. That's the 10-second demo every new video is built from.

## One-time setup: your colors and fonts

The template ships with placeholder colors, fonts and name, all in `src/shared/theme.ts`. In the same folder, start Claude Code by typing `claude`, then paste this:

```text
Set up this template with my look. Ask me these one at a time, and wait for each answer:

1. The name to show on the end card (mine, my brand's or my channel's).
2. My colors, as hex codes (or describe them and suggest hex codes):
   - background, for panels and cards
   - text on that background
   - accent: the word being spoken and anything emphasized. White text sits on it, so it must be dark enough for that.
   - a lighter accent, for small labels on the background
   - a highlight color I'll use rarely, for wins
3. My fonts, both from Google Fonts: one for headlines and captions, and a monospace one for numbers
   and labels. If I'm not sure, suggest three pairs.

Then update src/shared/theme.ts: replace every PLACEHOLDER, swap the two font imports for mine with
weights each font actually has, and remove the PLACEHOLDER markers. Warn me if any text won't be
readable on its background. Run npm run lint, render the starter with ./render.sh starter final, and
show me the thumbnail so I can see the new look.
```

## Make your first video

1. **Write your script,** or ask Claude Code to help you write one. Short and spoken: one idea, a strong first line, a clear ask at the end.
2. **Film it** on your phone, vertical (9:16) at 30 fps, at eye level, with your face in the upper half of the frame.
3. **Cut out mistakes and long pauses** in any editor (CapCut, DaVinci Resolve, iMovie…) and export one file **at 30 fps** into this folder's `inbox/`, for example `inbox/my-first-video.mp4`. If you have a screen recording for it, put it beside it as `inbox/my-first-video-screen.mov`.
4. **Open Claude Code** in this folder (`claude`) and paste this, filled in:

```text
New video: <short name, e.g. my-first-video>
Footage: inbox/<file>
Screen recording: inbox/<file> (or: none)
Is it an ad? <no / yes: the product, the offer, who it's for, and where it will run>
End card call to action: <one line, e.g. "Follow for more" or "Book a free call">
My script:
<paste the script you read>

Follow AGENTS.md. Load the footage with ./sync.sh, check the transcript against my script, look at
the footage, and pitch me the concept before you build anything. Once I approve it, build it from
src/starter, hide every cut between takes, run the checks, render it, and tell me what to watch and
listen for.
```

Re-cut a video later? Export it again to `inbox/` and tell Claude Code: `I re-cut <name>: inbox/<file>. Re-sync it and fix anything that moved.`

## Templates

`src/templates/` holds ready-made graphics and formats for TikToks, Reels, Shorts and ads, all in your theme:

- **Overlays** that sit on your footage: a lower third, a sticker, a call-to-action button, a callout, a word slam, a spotlight, a day counter, a stopwatch, a checklist, a stat that counts up, a quote card, "how it works" steps, chat bubbles, a notification stack, a poll, a search bar, a comment reply, a follow prompt, a price tag, a star rating, a hand-drawn arrow, a rubber stamp, a loading bar, a tag cloud, a 3-2-1 countdown, a terminal, a location pin, a link-in-bio sticker, an A-vs-B slam, a gauge, a price breakdown, an achievement toast, a burst of hearts or stars, a "next part" teaser, a street-interview question banner, an "ask me" question sticker, a progress bar with chapters, a streak calendar crossed off in marker, a travel route line, a status pill that morphs from button to spinner to check, a word that slams down with echoes stacked around it, a collectible profile card framing you with stat bars, a cursor that glides and clicks, a mode switch that flips ON, a bento grid of feature cards, a tower of words that builds as you say them, a counter that rolls to your number like an odometer, a wheel of words that rolls to the next one as you say it, a departures board whose tiles flip onto your words, a slider with a face that glides to your verdict, a ticket whose stub tears off, confetti or rising hearts, anime speed lines, a comic speech bubble, end credits rolling up, a tear-off calendar landing on your date, a news ticker, a deck of cards you swipe yes or no, lanes of your pictures sliding past forever, a slot-machine reel of your pictures, a coverflow row, a deck of question cards that flip over one by one, a jar your questions fly out of on paper slips, and an FAQ list that opens one answer at a time.
- **Transitions** that hide a cut between two clips: a block wipe, an iris wipe, a wall of your name in sliding rows, popping tiles, closing blinds, bursting rings, a camera shutter, a paper tear and a comic burst.
- **Full-screen scenes:** a headline, old way vs new way, an offer with its price, a bar chart, a countdown number, a donut chart, a line chart, myth vs fact, a timeline, a top-5 ranking, a chapter title, a tilted wall of your pictures that lifts one out at a time, and your pictures spiralling up a turning helix.
- **A complete 15-second ad** built from them, with no filming: hook, comparison, proof, offer and call to action.
- **Layouts for your own footage**, each with a hook, captions and zooms, sized to the files you give it:
  - your screen recording on top and you below, in a window or full bleed;
  - you cut out in front of a screenshot or video (a green screen without one);
  - your recording full screen with you in a corner bubble;
  - a horizontal clip made vertical, with a title;
  - two people stacked, for podcasts and interviews;
  - you and another video side by side, for duets and reactions;
  - a before/after slider;
  - your own B-roll cutting in while you talk;
  - a phone that pops up beside you with your screen recording;
  - a "top 5" list with a header, progress bar and numbered items;
  - a faceless story: your voiceover over a background clip, with big captions;
  - a story told as a text-message thread;
  - an audiogram for podcast clips, with cover art and a moving waveform;
  - the meme format: a caption band on top, the clip below;
  - a photo dump that lands prints on the beat;
  - a day in my life, with a clock that rolls forward to each clip's time;
  - a how-to or recipe, with a "you'll need" list, steps and timers;
  - a workout with interval timers;
  - a tier list you fill in as you talk;
  - a quiz with a countdown and the answer reveal;
  - a freeze frame that stops on a moment with a label, for comedy;
  - a carousel of your clips on a turning ring, each swinging out to play full screen;
  - you cut out while the world behind you changes: a sunburst, a comic panel, halftone dots, a huge word behind you;
  - a wall of your pictures and clips that the camera dives into, one at a time;
  - "which one?": your options in a numbered grid, with you in a bubble asking viewers to vote;
  - a news recap: each story as a card above you, with its picture and points, then a recap of every headline;
  - a facts reel: big numbers rolling up over your pictures, each with its source, a heartbeat line between them;
  - an endless zoom through your pictures, each one a little window inside the last;
  - a plain Q&A: the question you were sent sits in a simple box while you answer it, then the next one replaces it.
- **Six caption styles** (marker, pop, box, karaoke, one big word, bold), and every layout with captions can use any of them.

Open them in Studio (`npm run dev`, then the `templates` folder), change the words in the right-hand panel and press Render. Or ask Claude Code to use one in a video, on the words you say. `./render.sh templates` exports them all as files for CapCut, Premiere or Resolve, and `node scripts/template-gallery.mjs` builds a page of looping previews you can publish as an artifact. Their words and numbers are samples: put in your own real ones before you post.

Every finished video, from the starter's to the templates', has a music setting: the calm, lo-fi or bright track, your own (tell Claude Code `use inbox/my-song.mp3 as the music`, and it evens out its loudness first), or none. It's quiet by default, about 20 dB under your voice. Only use songs you have the rights to: an ad needs a licensed track, and a popular song can get a post muted.

## Using another AI agent

The template was built around Claude Code, but its instructions are in `AGENTS.md`, a plain-text file that most AI coding agents read on their own. To use a different one, open it in this folder and paste the same prompts:

- **OpenAI Codex** (you can sign in with a ChatGPT plan): type `codex` in this folder instead of `claude`.
- **Cursor, GitHub Copilot and other agents that read `AGENTS.md`:** open this folder and paste the prompts into the agent's chat.

The agent has to run commands on your computer, so the ChatGPT website or app can't do this on its own. Use a coding agent that works in this folder.

## Render

```bash
./render.sh <video>              # the finished video, a version without captions, the thumbnail, and every graphic on its own
./render.sh <video> final        # just the finished video, the version without captions, and the thumbnail
./render.sh <video> <GraphicId>  # one graphic, by its id in Studio
```

Try it now with `./render.sh starter final`. Everything lands in `out/<video>/`:

- `<Name>-FINAL.mp4` and `<Name>-thumbnail.png`: ready to post.
- `<Name>-FINAL-nocaptions.mp4`: for platforms that add their own captions.
- `overlays-alpha/`: each graphic as ProRes 4444 with transparency, to stack on your footage in an editor.
- `overlays-greenscreen/`: the same graphics on green, for editors that can't read transparency.
- `inserts/`: full-screen cutaways.

The first render downloads Remotion's headless browser, so it takes a little longer.

## What stays on your machine

`.gitignore` keeps your footage, audio, renders and any `.env` file out of git, so you can put your copy on GitHub without publishing your videos. This template needs no API keys. If you add something that does, copy `.env.example` to `.env` and keep the key there.

## Licenses

The code in this template is MIT licensed: see [LICENSE](LICENSE).

**Remotion has its own license.** It's free for individuals and for companies of up to 3 people. Bigger companies need a company license from Remotion. Read [remotion.dev/license](https://www.remotion.dev/license) before you use this for a business.

Whisper and its model download the first time you transcribe a video, under their own licenses. Fonts come from Google Fonts. The starter's sound effects and music tracks are synthesized on your machine by `npm run starter`. If you add your own sounds or music, check each one's license before you publish, especially in an ad.

This is a community template. It isn't made or endorsed by Anthropic (the makers of Claude) or by Remotion.

---

Made by Clint · CodeCommerce

Skool: https://www.skool.com/codecommerce-builders-7248
YouTube: https://www.youtube.com/@codecommerce
