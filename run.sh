#!/usr/bin/env bash
# SIH26122 Intelligent Schedule-Linking Layer
# Safe to run via `./run.sh` OR by copy-pasting directly into an interactive terminal.

_run_sih26122_stack() {
    echo "====================================================================="
    echo "SIH26122 - Intelligent Data Capture & Schedule-Linking Layer"
    echo "Real-Time Actual Progress Tracking for Infrastructure Management"
    echo "====================================================================="

    local _sih_source="${BASH_SOURCE[0]:-}"
    local SCRIPT_DIR=""
    if [ -n "$_sih_source" ] && [ -f "$_sih_source" ]; then
        SCRIPT_DIR="$(cd "$(dirname "$_sih_source")" && pwd)"
    elif [ -f "$PWD/backend/app/main.py" ]; then
        SCRIPT_DIR="$PWD"
    elif [ -d "/home/loopholend/CLI/major/backend" ]; then
        SCRIPT_DIR="/home/loopholend/CLI/major"
    else
        echo "ERROR: Could not locate project directory (backend/app/main.py missing)."
        return 1
    fi

    cd "$SCRIPT_DIR" || return 1

    if [ "${1:-}" = "--docker" ] || [ "${1:-}" = "-d" ]; then
        echo "Starting full stack via Docker Compose (PostgreSQL 16 + FastAPI + React/Nginx)..."
        docker compose up --build
        return $?
    fi

    local PY_BIN=""
    local UVICORN_BIN=""
    for venv_dir in ".venv_py315" ".venv"; do
        if [ -x "$SCRIPT_DIR/$venv_dir/bin/python3" ] && "$SCRIPT_DIR/$venv_dir/bin/python3" -c "import fastapi, uvicorn" >/dev/null 2>&1; then
            PY_BIN="$SCRIPT_DIR/$venv_dir/bin/python3"
            UVICORN_BIN="$SCRIPT_DIR/$venv_dir/bin/uvicorn"
            echo "Using Python environment: $venv_dir"
            break
        fi
    done

    if [ -z "$PY_BIN" ]; then
        echo "ERROR: No virtual environment with fastapi & uvicorn found (.venv_py315 or .venv)."
        return 1
    fi

    export PYTHONPATH="$SCRIPT_DIR"

    echo "Initializing database and verifying seeds..."
    if ! "$PY_BIN" -c "from backend.app.seed_data import seed_project_data; seed_project_data()"; then
        echo "ERROR: Database initialization failed."
        return 1
    fi

    echo "Ensuring React frontend production bundle exists..."
    if [ ! -d "$SCRIPT_DIR/frontend/dist" ] || [ ! -f "$SCRIPT_DIR/frontend/dist/index.html" ]; then
        echo "Building React frontend..."
        (cd "$SCRIPT_DIR/frontend" && npm run build) || {
            echo "ERROR: Frontend build failed."
            return 1
        }
    fi

    # Stop any stale project backend/frontend instances before starting fresh
    pkill -f "uvicorn backend.app.main:app" >/dev/null 2>&1 || true
    pkill -f "$SCRIPT_DIR/frontend/node_modules/.bin/vite" >/dev/null 2>&1 || true
    sleep 0.5

    local _BACKEND_PID=""
    local _FRONTEND_PID=""

    _cleanup_sih26122() {
        echo ""
        echo "Stopping SIH26122 servers..."
        if [ -n "$_FRONTEND_PID" ]; then
            pkill -P "$_FRONTEND_PID" >/dev/null 2>&1 || true
            kill "$_FRONTEND_PID" >/dev/null 2>&1 || true
        fi
        if [ -n "$_BACKEND_PID" ]; then
            pkill -P "$_BACKEND_PID" >/dev/null 2>&1 || true
            kill "$_BACKEND_PID" >/dev/null 2>&1 || true
        fi
        wait $_BACKEND_PID $_FRONTEND_PID 2>/dev/null || true
        trap - INT TERM
    }

    trap '_cleanup_sih26122; return 0' INT TERM

    echo "Starting FastAPI backend server on http://127.0.0.1:8000..."
    "$UVICORN_BIN" backend.app.main:app --host 127.0.0.1 --port 8000 --reload < /dev/null &
    _BACKEND_PID=$!

    sleep 1
    if ! kill -0 "$_BACKEND_PID" >/dev/null 2>&1; then
        echo "ERROR: FastAPI server failed to start on port 8000."
        _cleanup_sih26122
        return 1
    fi

    if [ -d "$SCRIPT_DIR/frontend" ] && command -v npm >/dev/null 2>&1; then
        echo "Starting React Vite frontend server on http://localhost:3000..."
        (cd "$SCRIPT_DIR/frontend" && npm run dev) < /dev/null &
        _FRONTEND_PID=$!
    fi

    sleep 1
    echo "====================================================================="
    echo "SIH26122 Local Servers Running:"
    if [ -n "$_FRONTEND_PID" ]; then
        echo "  -> Frontend UI (Vite Live) : http://localhost:3000"
    fi
    echo "  -> Backend UI + API        : http://127.0.0.1:8000"
    echo "  -> OpenAPI Docs            : http://127.0.0.1:8000/docs"
    echo "Press Ctrl+C to stop both servers without closing your terminal."
    echo "====================================================================="

    if [ -n "$_FRONTEND_PID" ]; then
        wait "$_BACKEND_PID" "$_FRONTEND_PID" 2>/dev/null || true
    else
        wait "$_BACKEND_PID" 2>/dev/null || true
    fi

    trap - INT TERM
}

_run_sih26122_stack "$@"
