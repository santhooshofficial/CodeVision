# CodeVision AI 🚀

**Universal Code Execution Visualizer, Flowchart Generator, and Learning Platform**

---

## Overview

CodeVision AI is a full-stack web application that allows users to write, upload, and execute source code in multiple programming languages while visually showing exactly how the code runs step-by-step.

## Features

- 🔍 **Step-by-Step Execution** — Line-by-line debugger-style visualization
- 📊 **Variable Tracker** — Live variable state updates
- 🧠 **Memory Visualization** — Memory address/value blocks
- 📚 **Call Stack Visualization** — Function push/pop animations
- 🌳 **Recursion Tree** — Interactive recursive call trees
- 🔁 **Loop Visualizer** — Iteration-by-iteration animation
- 🔀 **Flowchart Generator** — Auto-generate Mermaid flowcharts
- 🤖 **AI Explanations** — Beginner / Intermediate / Expert modes
- 🐛 **Error Detection** — Syntax, runtime, and logic errors
- ⏱ **Complexity Analyzer** — Big-O time/space analysis
- 🎬 **Code-to-Video** — MP4 generation with FFmpeg
- 🎙 **Voice Narration** — AI audio explanations
- 📄 **PDF Reports** — Exportable execution reports
- 🎓 **Learning Mode** — Auto-generate notes, MCQs, interview questions
- 🔧 **Debug Mode** — Breakpoints, step into/over
- 📦 **Algorithm Library** — 18+ pre-built visualizations

## Tech Stack

### Frontend
- React 18 + TypeScript + Vite
- Tailwind CSS
- Monaco Editor
- React Flow
- Framer Motion
- Redux Toolkit

### Backend
- Python Flask
- Flask-JWT-Extended
- SQLAlchemy
- SQLite (dev) / PostgreSQL (prod)

### AI
- OpenAI GPT-4 / Google Gemini
- Natural language explanations
- Bug detection & optimization

### Execution
- Docker containers (isolated sandboxes)
- 12 supported languages

## Supported Languages

Python, C, C++, Java, JavaScript, TypeScript, C#, PHP, Go, Rust, Kotlin, Swift

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.10+
- Docker
- Git

### 1. Clone & Setup

```bash
git clone <repo-url>
cd codevision
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your API keys
flask db init
flask db migrate
flask db upgrade
flask run
```

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env with your backend URL
npm run dev
```

### 4. Docker Execution Engine

```bash
cd backend/docker
docker build -t codevision-sandbox .
```

## Environment Variables

### Backend (.env)
```
SECRET_KEY=your-secret-key
JWT_SECRET_KEY=your-jwt-secret
OPENAI_API_KEY=your-openai-key
GEMINI_API_KEY=your-gemini-key
DATABASE_URL=sqlite:///codevision.db
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000
VITE_APP_NAME=CodeVision AI
```

## Project Structure

```
codevision/
├── frontend/               # React + Vite frontend
│   ├── src/
│   │   ├── components/     # UI components
│   │   ├── store/          # Redux store
│   │   ├── hooks/          # Custom hooks
│   │   ├── utils/          # Utilities
│   │   └── types/          # TypeScript types
│   └── package.json
├── backend/                # Flask backend
│   ├── routes/             # API routes
│   ├── models/             # DB models
│   ├── services/           # Business logic
│   ├── utils/              # Helpers
│   ├── docker/             # Sandbox Dockerfile
│   └── app.py
└── docker-compose.yml      # Full stack compose
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login |
| GET | /api/auth/profile | Get profile |
| POST | /api/execute | Execute code |
| POST | /api/execute/step | Step execution |
| POST | /api/flowchart | Generate flowchart |
| POST | /api/ai/explain | AI explanation |
| POST | /api/ai/complexity | Complexity analysis |
| POST | /api/ai/quiz | Generate quiz |
| POST | /api/video/generate | Generate video |
| POST | /api/pdf/generate | Generate PDF |
| GET | /api/projects | List projects |
| POST | /api/projects | Create project |
| GET | /api/admin/users | Admin: list users |

## License

MIT License — CodeVision AI
