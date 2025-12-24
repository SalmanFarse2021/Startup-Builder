# 🚀 Agentic Startup Builder

**An autonomous multi-agent AI system that designs, builds, and prepares SaaS products from a single prompt.**

This platform orchestrates a team of AI Agents (CEO, PM, UI/UX, Developer, Marketing) to autonomously generate:
1.  **Product Strategy & Roadmap**
2.  **Product Requirements (PRD)**
3.  **Design System & Wireframes** (Figma Integration)
4.  **Full-Stack Codebase** (React + FastAPI)
5.  **Marketing Launch Plan**

---

## 🏗 System Architecture

### High-Level Data Flow
1. **User Prompt** -> **FastAPI** -> **Firebase (Project Created)**
2. **FastAPI** -> **CrewAI Workflow** -> **LLM (Processing)**
3. **CrewAI** -> **Streaming Logs (SSE)** -> **Next.js UI**
4. **Final Artifacts** -> **Firebase Storage/Firestore** & **GitHub/Figma APIs**

### Directory Structure
```text
.
├── backend/                # FastAPI Application
│   ├── agents/            # Specialized Agent definitions
│   ├── services/          # Firebase, GitHub, Figma, etc.
│   ├── workflows/         # CrewAI workflow orchestration
│   ├── utils/             # Security and helpers
│   └── main.py            # API entry point
├── frontend/               # Next.js Application
│   ├── src/
│   │   ├── app/           # Pages (Dashboard, Projects)
│   │   ├── components/    # Reusable UI elements
│   │   └── lib/           # API and Firebase clients
└── docs/                   # PRD, Architecture, Specs
```

---

## 🛠 Local Development Setup

### Prerequisites
*   Node.js 18+
*   Python 3.10+
*   Firebase Project (Firestore enabled)
*   OpenAI API Key (for Agents)

### 1. Backend Setup
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Create .env file
cp .env.example .env
```

**Environment Variables (.env)**:
```ini
OPENAI_API_KEY=sk-...
FIREBASE_SERVICE_ACCOUNT_PATH=serviceAccountKey.json
# Optional Integrations
GITHUB_TOKEN=ghp_...
FIGMA_API_KEY=...
```

Run the server:
```bash
uvicorn main:app --reload --port 8000
```
Swagger Docs: `http://localhost:8000/docs`

### 2. Frontend Setup
```bash
cd frontend
npm install

# Create .env.local
cp .env.local.example .env.local 
# OR manually add:
# NEXT_PUBLIC_FIREBASE_API_KEY=...
# NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
```

Run the client:
```bash
npm run dev
```
Dashboard: `http://localhost:3000/dashboard`

---

## ☁️ Deployment Guide

### Frontend (Vercel)
1.  Push code to GitHub.
2.  Import project into Vercel.
3.  Set Root Directory to `frontend`.
4.  Add Environment Variables:
    *   `NEXT_PUBLIC_FIREBASE_API_KEY`
    *   `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
5.  Deploy!

### Backend (Render / Railway)
1.  **Dockerfile provided** (ensure a Dockerfile exists, otherwise use Python environment).
2.  **Platform Config**:
    *   Root Directory: `backend`
    *   Build Command: `pip install -r requirements.txt`
    *   Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
    *   **Environment Variables**:
        *   `OPENAI_API_KEY`
        *   `FIREBASE_SERVICE_ACCOUNT_PATH` (Note: specific handling required for file paths in cloud)
        *   `GITHUB_TOKEN`
        *   `FIGMA_API_KEY`

---

## 🛡 Security Guardrails
*   **Input Validation**: Strict sanitization of user prompts.
*   **Secret Redaction**: Middleware automatically scrubs API keys from logs.
*   **Rate Limiting**: Protects against abuse.

---

## 🤖 Agent Workflow
1.  **CEO**: Defines Vision & Roadmap.
2.  **PM**: detailed PRD & User Stories.
3.  **UI/UX**: Design System & Wireframes.
4.  **Developer**: Full Stack Architecture & Code Generation.
5.  **Marketing**: Launch Copy & Social Plan.

---

© 2025 Startup Builder. Built with ❤️ and AI.
