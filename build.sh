#!/bin/bash
# Copies frontend files into frontend_dist/ for Docker to serve
set -e
mkdir -p frontend_dist
cp index.html style.css app.js data.js ocr.js frontend_dist/
echo "✅ Frontend files copied to frontend_dist/"
echo "Now run: docker compose up --build -d"
