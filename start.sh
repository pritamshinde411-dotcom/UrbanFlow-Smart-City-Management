#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Node.js 18+ is required."; exit 1; }
command -v python3 >/dev/null || { echo "Python 3 is required."; exit 1; }
command -v javac >/dev/null || { echo "JDK 17+ is required."; exit 1; }
mkdir -p services/java/out
javac -d services/java/out services/java/MunicipalWorkflowService.java
python3 services/python/analytics.py & PY_PID=$!
java -cp services/java/out MunicipalWorkflowService & JAVA_PID=$!
node server.js & NODE_PID=$!
trap 'kill "$PY_PID" "$JAVA_PID" "$NODE_PID" 2>/dev/null || true' EXIT INT TERM
wait
