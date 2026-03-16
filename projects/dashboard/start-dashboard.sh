#!/bin/bash

# OpenClaw Dashboard Startup Script
# Usage: ./start-dashboard.sh [local|remote]

MODE=${1:-local}
DASHBOARD_DIR="$HOME/.openclaw/workspace/projects/dashboard"

echo "Starting OpenClaw Dashboard..."
echo "Mode: $MODE"
echo ""

# Kill existing processes
pkill -f "node $DASHBOARD_DIR/server/index.js" 2>/dev/null
pkill -f "vite" 2>/dev/null
sleep 1

if [ "$MODE" == "network" ]; then
    echo "NETWORK MODE: Dashboard will be accessible on your LAN"
    echo "Use: http://$(hostname -I | awk '{print $1}'):3000"
    echo ""
elif [ "$MODE" == "remote" ]; then
    echo "REMOTE MODE: Dashboard will be accessible via SSH tunnel"
    echo "Run this on your local machine: ssh -L 3000:localhost:3000 -L 3001:localhost:3001 user@your-server"
    echo ""
fi

# Start API server
echo "Starting API server on port 3001..."
cd "$DASHBOARD_DIR/server"
nohup node index.js > /tmp/dashboard-server.log 2>&1 &
SERVER_PID=$!
echo "Server PID: $SERVER_PID"

# Wait for server to be ready
sleep 2

# Start React client
echo "Starting React client on port 3000..."
cd "$DASHBOARD_DIR/client"

if [ "$MODE" == "network" ]; then
    # Bind to all interfaces for LAN access
    echo "NETWORK MODE: Dashboard accessible at http://$(hostname -I | awk '{print $1}'):3000"
    nohup npx vite --host 0.0.0.0 > /tmp/dashboard-client.log 2>&1 &
elif [ "$MODE" == "remote" ]; then
    # Bind to localhost only (SSH tunnel required)
    nohup npx vite --host 127.0.0.1 > /tmp/dashboard-client.log 2>&1 &
else
    nohup npm run dev > /tmp/dashboard-client.log 2>&1 &
fi

CLIENT_PID=$!
echo "Client PID: $CLIENT_PID"

echo ""
echo "Dashboard starting..."
sleep 3

# Check if running
if curl -s http://localhost:3001/api/health > /dev/null 2>&1; then
    echo "✅ API Server: http://localhost:3001"
else
    echo "❌ API Server failed to start"
fi

if curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 | grep -q "200\|000"; then
    echo "✅ React Client: http://localhost:3000"
else
    echo "❌ React Client failed to start"
fi

echo ""
echo "To stop: ./stop-dashboard.sh"
echo "Logs: tail -f /tmp/dashboard-*.log"