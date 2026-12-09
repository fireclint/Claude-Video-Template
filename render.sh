#!/usr/bin/env bash
# Renders one video into out/<video>/.
#
#   ./render.sh starter               everything for that video
#   ./render.sh starter final         just the finished video and its thumbnail
#   ./render.sh starter Starter-Hook  one graphic (any id in that video's Studio folder)
#   ./render.sh templates            the template library: the 15-second ad, the layouts, every overlay and scene
#
# out/<video>/<Name>-FINAL.mp4       the finished video, ready to post (plus a version without captions)
# out/<video>/<Name>-thumbnail.png   the thumbnail
# out/<video>/overlays-alpha/        each graphic as .mov ProRes 4444 with transparency, to stack on footage in an editor
# out/<video>/overlays-greenscreen/  the same graphics on #00FF00, for editors that show a black box instead
# out/<video>/inserts/               full-screen cutaways (.mp4)
set -euo pipefail
cd "$(dirname "$0")"

VIDEO="${1:?Which video? e.g. ./render.sh starter}"
ONLY="${2:-}"
OUT="out/$VIDEO"

BROWSER="--browser-executable=$PWD/scripts/chrome.sh"
render() { echo "→ $2"; npx remotion render build "$@" "$BROWSER" --log=error; }
still() { echo "→ $2"; npx remotion still build "$@" "$BROWSER" --log=error; }

# Each video adds a case here: its graphics (the ids in its Studio folder) and its finished files.
case "$VIDEO" in
  starter)
    # The starter's stand-in footage and sound effects are generated on your machine, not shipped.
    if [[ ! -f public/starter/aroll.mp4 || ! -f public/music/bright.wav ]]; then
      node scripts/make-starter.mjs
    fi
    OVERLAYS=(Starter-Ring Starter-Hook Starter-Count Starter-Source Starter-WipeIn Starter-WipeOut Starter-End)
    INSERTS=(Starter-Card)
    finals() {
      render Starter-Final "$OUT/Starter-FINAL.mp4" --crf=16
      render Starter-Final "$OUT/Starter-FINAL-nocaptions.mp4" --props='{"captions":false}' --crf=16
      still Starter-Thumbnail "$OUT/Starter-thumbnail.png"
    }
    ;;
  templates)
    # The template library (src/templates), with whatever props it has in registry.ts. To render one
    # with your own words, edit them in Studio's right-hand panel and press Render there, or ask Claude
    # to change them in registry.ts first.
    if [[ ! -f public/music/bright.wav ]]; then
      node scripts/make-starter.mjs
    fi
    ids() { node -p "Object.entries(require('./src/templates/catalog.json')).filter(([, t]) => t.kind === '$1').map(([id]) => id).join(' ')"; }
    read -r -a OVERLAYS <<< "$(ids overlay)"
    read -r -a INSERTS <<< "$(ids insert)"
    read -r -a LAYOUTS <<< "$(ids layout) $(ids captions)"
    finals() {
      render Template-Ad15 "$OUT/Template-Ad15.mp4" --crf=16
      render Template-Ad15 "$OUT/Template-Ad15-nosfx.mp4" --props='{"sfx":false}' --crf=16
      for id in ${LAYOUTS[@]+"${LAYOUTS[@]}"}; do render "$id" "$OUT/$id.mp4" --crf=16; done
    }
    # One full video on its own (./render.sh templates Template-DemoSplit) renders just that one.
    for id in Template-Ad15 ${LAYOUTS[@]+"${LAYOUTS[@]}"}; do
      if [[ "$ONLY" == "$id" ]]; then
        PICK="$id"
        finals() { render "$PICK" "$OUT/$PICK.mp4" --crf=16; }
        ONLY=final
      fi
    done
    ;;
  *)
    echo "Unknown video: $VIDEO. Add a case for it in render.sh (copy the starter's)." >&2
    exit 1
    ;;
esac

npx remotion browser ensure --log=error >/dev/null

echo "Bundling…"
npx remotion bundle --log=error >/dev/null
mkdir -p "$OUT/overlays-alpha" "$OUT/overlays-greenscreen" "$OUT/inserts"

if [[ -z "$ONLY" || "$ONLY" == "final" ]]; then
  finals
fi

# The odd-looking expansions keep an empty list from stopping the script on macOS's older bash.
for id in ${OVERLAYS[@]+"${OVERLAYS[@]}"}; do
  [[ -n "$ONLY" && "$ONLY" != "$id" ]] && continue
  render "$id" "$OUT/overlays-alpha/$id.mov" --codec=prores --prores-profile=4444 --pixel-format=yuva444p10le --image-format=png
  render "$id" "$OUT/overlays-greenscreen/$id-GREEN.mp4" --props='{"bg":"green"}' --crf=12
done

for id in ${INSERTS[@]+"${INSERTS[@]}"}; do
  [[ -n "$ONLY" && "$ONLY" != "$id" ]] && continue
  render "$id" "$OUT/inserts/$id.mp4" --crf=14
done

echo "Done. Files are in $OUT/"
