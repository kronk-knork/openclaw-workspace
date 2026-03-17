#!/bin/bash
# Production build script with optimizations

set -e

echo "🔧 Building for production..."

# Clean previous build
rm -rf dist

# Install dependencies
npm ci

# Build
npm run build

# Verify build output
if [ ! -d "dist" ]; then
  echo "❌ Build failed: dist directory not found"
  exit 1
fi

echo "✅ Build complete!"
echo "📦 Output: dist/"

# Optional: Show bundle size
if command -v du &> /dev/null; then
  echo "📊 Bundle size:"
  du -sh dist/
fi
