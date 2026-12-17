#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
R="${VIDEO_STUDIO_HOME:-$HOME/Library/Application Support/Video Studio/v1}"
[[ "$R" = /* && ! -L "$R" ]] || { echo "Choose an absolute private runtime directory." >&2; exit 1; }
for t in node npm uv; do command -v "$t" >/dev/null || { echo "Missing $t" >&2; exit 1; }; done
node -e 'const [a,b]=process.versions.node.split(".").map(Number);if(a<22 || (a===22&&b<19)) throw Error("Node 22.19+ required")'
unset ELEVENLABS_API_KEY HEYGEN_API_KEY HEYGEN_ACCESS_TOKEN HYPERFRAMES_API_KEY
mkdir -p "$R"
if [[ ! -f "$R/.video-studio" && -n "$(ls -A "$R")" ]]; then
  echo "Refusing to replace an unrelated directory at $R." >&2; exit 1
fi
touch "$R/.video-studio"
cp runtime/{package.json,package-lock.json,requirements.txt} "$R/"
(
  cd "$R"
  npm ci --ignore-scripts --no-fund --no-audit
  if [[ ! -x .venv/bin/python ]]; then uv venv --python 3.12 .venv; fi
  uv pip install --only-binary :all: --python .venv/bin/python -r requirements.txt
  if [[ -e node_modules/@ffprobe-installer/darwin-arm64/ffprobe ]]; then
    chmod u+x node_modules/@ffprobe-installer/darwin-arm64/ffprobe
  fi
)
echo "Runtime ready at $R"
