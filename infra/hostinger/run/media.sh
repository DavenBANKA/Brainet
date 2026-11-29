#!/bin/sh
# media-service Rust : outils système, compilation (cache dans le volume), lancement.
set -e
if ! command -v ffmpeg >/dev/null; then
  apt-get update -qq && apt-get install -y -qq --no-install-recommends ffmpeg ghostscript fonts-dejavu-core ca-certificates >/dev/null
fi
cd /src/repo/media-service
cargo build --release --locked 2>&1 | tail -n 3
exec /cache/target/release/media-service
