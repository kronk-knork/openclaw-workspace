#!/bin/bash

# Credit tracker - append to CREDITS.md after each session
# Usage: log-credit.sh "description"

CREDITS_FILE="$HOME/.openclaw/workspace/CREDITS.md"
DATE=$(date +%Y-%m-%d)
TIME=$(date +%H:%M)

echo "| $DATE | $TIME | - | - | - | - | $1 |" >> "$CREDITS_FILE"
echo "Logged: $1"