#!/bin/sh
set -e

# Build the frontend for Vercel
npm run build

# Verify PWA files are generated
if [ ! -f "dist/manifest.json" ]; then
  echo "Warning: manifest.json not found in dist"
fi

if [ ! -d "dist/icons" ]; then
  echo "Warning: icons directory not found in dist"
fi

echo "Build completed successfully"