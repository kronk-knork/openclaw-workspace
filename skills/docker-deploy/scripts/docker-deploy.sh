#!/bin/bash
# Deploy Docker container to production

set -e

COMPOSE_FILE=${1:-"docker-compose.yml"}

echo "🚀 Deploying with ${COMPOSE_FILE}..."

# Pull latest images
docker-compose -f ${COMPOSE_FILE} pull

# Build if needed
docker-compose -f ${COMPOSE_FILE} build

# Start containers
docker-compose -f ${COMPOSE_FILE} up -d

# Cleanup old images
docker image prune -f

echo "✅ Deployment complete!"
echo ""
docker-compose -f ${COMPOSE_FILE} ps
