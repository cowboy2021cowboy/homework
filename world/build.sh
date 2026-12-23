#!/bin/sh
# Bundles src/ + Babylon.js (tree-shaken, no CDN) into out/world.js
cd "$(dirname "$0")" && npx esbuild src/main.js --bundle --minify --format=iife --target=es2019 --outfile=out/world.js --legal-comments=none --ignore-annotations
