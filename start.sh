#!/usr/bin/env bash

# AI-Based Hyperlocal Scheme Recommendation System
# Master Local Startup Script

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Ensure Node & NPM are in PATH (support local portable node)
if [ -d "$PROJECT_ROOT/.node/bin" ]; then
    export PATH="$PROJECT_ROOT/.node/bin:$PATH"
fi
if [ -d "$HOME/.local/node/bin" ]; then
    export PATH="$HOME/.local/node/bin:$PATH"
fi

echo "=========================================================="
echo "🌾 Starting AI-Based Hyperlocal Scheme Recommendation System"
echo "=========================================================="

cleanup() {
    echo -e "\n🛑 Stopping all services..."
    kill $(jobs -p) 2>/dev/null
    exit
}
trap cleanup SIGINT SIGTERM EXIT

# 1. Start Python AI Microservice (Port 8000)
echo "🚀 [1/3] Starting Python AI Microservice on http://localhost:8000..."
cd "$PROJECT_ROOT/ai-service"
if [ -d "venv" ]; then
    source venv/bin/activate
fi
python main.py &
PID_AI=$!

# Wait briefly for AI service to initialize
sleep 2

# 2. Start Node.js Express Backend (Port 5000)
echo "🚀 [2/3] Starting Node.js Backend on http://localhost:5000..."
cd "$PROJECT_ROOT/backend"
node server.js &
PID_BACKEND=$!

# Wait briefly for Backend to initialize
sleep 2

# 3. Start React Vite Frontend (Port 5173)
echo "🚀 [3/3] Starting React Vite Frontend on http://localhost:5173..."
cd "$PROJECT_ROOT/frontend"
npm run dev &
PID_FRONTEND=$!

echo "=========================================================="
echo "✅ All 3 services are running!"
echo "   - Frontend:    http://localhost:5173"
echo "   - Backend API: http://localhost:5000"
echo "   - AI Service:  http://localhost:8000"
echo "Press Ctrl+C to stop all services."
echo "=========================================================="

wait
