#!/bin/bash
# Build Docker image with proper tagging

set -e

IMAGE_NAME=${1:-"myapp"}
VERSION=${2:-"latest"}

echo "🔨 Building Docker image: ${IMAGE_NAME}:${VERSION}"

docker build -t ${IMAGE_NAME}:${VERSION} -t ${IMAGE_NAME}:latest .

echo "✅ Build complete!"
echo ""
echo "To run:"
echo "  docker run -p 3000:3000 ${IMAGE_NAME}:${VERSION}"
