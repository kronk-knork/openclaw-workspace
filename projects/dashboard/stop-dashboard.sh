#!/bin/bash

# Stop OpenClaw Dashboard

echo "Stopping Dashboard..."

pkill -f "node $HOME/.openclaw/workspace/projects/dashboard/server/index.js" 2>/dev/null
pkill -f "vite" 2>/dev/null
pkill -f "esbuild" 2>/dev/null

echo "Dashboard stopped"
echo "Logs preserved at: /tmp/dashboard-*.log"