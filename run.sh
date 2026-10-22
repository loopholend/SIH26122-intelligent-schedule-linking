#!/usr/bin/env bash
set -e

# SIH26122 Intelligent Schedule-Linking Layer
echo "====================================================================="
echo "SIH26122 - Intelligent Data Capture & Schedule-Linking Layer"
echo "Real-Time Actual Progress Tracking for Infrastructure Management"
echo "====================================================================="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ -d ".venv" ]; then
    echo "Activating virtual environment (.venv)..."
    source .venv/bin/activate
fi

export PYTHONPATH="$SCRIPT_DIR"

echo "Initializing database and verifying seeds..."
python3 -c "from backend.app.seed_data import seed_project_data; seed_project_data()"

echo "Ensuring React frontend is built..."
if [ ! -d "frontend/dist" ] || [ ! -f "frontend/dist/index.html" ]; then
    echo "Building React frontend..."
    (cd frontend && npm run build)
fi

echo "Starting FastAPI Application Server on http://0.0.0.0:8000..."
exec uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
