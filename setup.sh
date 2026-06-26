#!/usr/bin/env bash
# CodeVision AI — Quick Setup Script
set -e

echo "╔══════════════════════════════════════╗"
echo "║      CodeVision AI — Setup           ║"
echo "╚══════════════════════════════════════╝"
echo ""

# ── Backend ───────────────────────────────────────────────────────────────────
echo "📦 Setting up backend..."
cd backend

if [ ! -d "venv" ]; then
  python3 -m venv venv
fi
source venv/bin/activate 2>/dev/null || source venv/Scripts/activate 2>/dev/null

pip install --upgrade pip -q
pip install -r requirements.txt -q

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "⚠️  Created backend/.env — add your API keys!"
fi

# Init DB
export FLASK_APP=app.py
python3 -c "from app import create_app; from models import db; app=create_app(); app.app_context().push(); db.create_all(); print('✓ Database initialized')"

cd ..

# ── Frontend ──────────────────────────────────────────────────────────────────
echo ""
echo "📦 Setting up frontend..."
cd frontend

if [ ! -f ".env" ]; then
  cp .env.example .env
fi

npm install --silent
echo "✓ Frontend dependencies installed"

cd ..

# ── Docker sandbox ────────────────────────────────────────────────────────────
echo ""
echo "🐳 Building Docker sandbox (this may take a few minutes)..."
if command -v docker &> /dev/null; then
  cd backend/docker
  docker build -t codevision-sandbox . -q && echo "✓ Docker sandbox built"
  cd ../..
else
  echo "⚠️  Docker not found — code execution will use fallback mode (Python only)"
fi

echo ""
echo "╔══════════════════════════════════════╗"
echo "║         Setup Complete! 🎉           ║"
echo "╠══════════════════════════════════════╣"
echo "║  Start backend:                      ║"
echo "║    cd backend && source venv/bin/activate"
echo "║    flask run                         ║"
echo "║                                      ║"
echo "║  Start frontend:                     ║"
echo "║    cd frontend && npm run dev        ║"
echo "║                                      ║"
echo "║  Open: http://localhost:5173         ║"
echo "╚══════════════════════════════════════╝"
