#!/bin/bash
# Generates Do Digitals brand + seed images via z-ai CLI
set -u
OUT="public/seed"
mkdir -p "$OUT"

gen() {
  local prompt="$1" file="$2" size="$3"
  if [ -s "$OUT/$file" ]; then echo "skip $file"; return; fi
  echo "gen $file"
  z-ai image -p "$prompt" -o "$OUT/$file" -s "$size" || echo "FAILED $file"
}

STYLE="modern premium digital agency brand aesthetic, teal and emerald green color palette, clean composition, soft gradients, professional lighting, high quality, detailed, no text, no words, no letters"

gen "Abstract 3D illustration of a glowing digital workspace: floating dashboard panels, code editor window, growth chart going up, small rocket, geometric shapes, ${STYLE}" "hero.png" "1440x720"

gen "Creative team collaborating around laptops in a bright modern studio, illustration style, plants and posters on walls, warm atmosphere, ${STYLE}" "about.png" "1344x768"

gen "3D illustration of web development concept: browser window with code brackets, layers floating, laptop, neon teal accents on dark backdrop, ${STYLE}" "course-webdev.png" "1152x864"

gen "3D illustration of graphic design concept: color palette swatches, vector pen tool, designer canvas with abstract shapes, paint splash, ${STYLE}" "course-design.png" "1152x864"

gen "3D illustration of digital marketing concept: megaphone, rising bar chart, target with arrow, social engagement icons floating, ${STYLE}" "course-marketing.png" "1152x864"

gen "3D illustration of social media growth: smartphone with like and follower bubbles rising, play button, heart and share symbols, ${STYLE}" "course-social.png" "1152x864"

gen "3D illustration of video editing concept: film clapperboard, timeline editor with clips, play button, color grading wheels, ${STYLE}" "course-video.png" "1152x864"

gen "3D illustration of freelancing success: laptop with five star rating, coins and briefcase, world map dotted background, handshake icon, ${STYLE}" "course-freelance.png" "1152x864"

gen "Wide premium banner illustration of digital agency collage: website mockup, design tools, marketing funnel, code, on deep teal background with emerald glow, ${STYLE}" "og.png" "1440x720"

echo "ALL DONE"
