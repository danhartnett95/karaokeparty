#!/bin/bash
# Build the demo preview from the real game files. Game files are copied unchanged; only index.html gets the demo hookup.
set -e
SRC="$(cd "$(dirname "$0")/.." && pwd)"; OUT="${1:-/tmp/kp-demo-site}"
rm -rf "$OUT"; mkdir -p "$OUT"
cp "$SRC/script.js" "$SRC/style.css" "$SRC/design-preview/demo.js" "$OUT/"; [ -f "$SRC/club-lights.js" ] && cp "$SRC/club-lights.js" "$OUT/" || true
# sound effects left out: the preview plays no audio
python3 - "$SRC/index.html" "$OUT/index.html" <<'PY'
import sys,re
s=open(sys.argv[1]).read()
s=re.sub(r'\s*<script src="https://sdk\.scdn\.co/spotify-player\.js"></script>','',s)
s=re.sub(r'<script src="script\.js\?v=(\d+)"[^>]*></script>', r'<script src="demo.js"></script>\n    <script src="script.js?v=\1"></script>', s)
s=re.sub(r'<title>[^<]*</title>','<title>Karaoke Party design preview</title>',s)
s=s.replace('</title>','</title>\n    <meta name="claude:search" content="Design preview of the Karaoke Party music party game, running in demo mode with made-up songs and lyrics instead of Spotify. A small panel jumps to any screen: title, teams, categories, game board, song card, karaoke lyrics and winner screen.">',1)
assert 'demo.js' in s and 'sdk.scdn.co/spotify-player' not in s
open(sys.argv[2],'w').write(s)
PY
ls "$OUT"
