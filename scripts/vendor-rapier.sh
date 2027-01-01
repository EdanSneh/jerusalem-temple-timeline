#!/bin/sh
# Keep the browser build self-contained, including Rapier's inline WASM.
set -eu
cd "$(dirname "$0")/.."
pkg=node_modules/@dimforge/rapier3d-compat
{
  echo '/*! Rapier 3D by Dimforge. Source map reference omitted.'
  cat "$pkg/LICENSE"
  echo '*/'
  sed '/^\/\/# sourceMappingURL=/d' "$pkg/dist/rapier.mjs"
} > src/vendor/rapier.js
