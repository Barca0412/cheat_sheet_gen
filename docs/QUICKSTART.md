# Quick Start Guide

## Prerequisites

- Python 3.10+
- Node.js 18+
- XeLaTeX (optional, for PDF export)

## Installation

```bash
# Backend
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Frontend
cd ../frontend
npm install
```

## Running

**Terminal 1 - Backend:**
```bash
cd backend
source venv/bin/activate
python -m uvicorn app.main:app --reload --port 8000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

Open http://localhost:3000

## First Use

1. Click ⚙️ Settings (top-right corner)
2. Enter Demo Key: `qgh971605`
3. Click Save Settings
4. Upload PDF files and click "Start Analysis"

## Features

- **Upload**: Drag & drop PDFs into Slides/Exams/Notes categories
- **Preview**: Real-time A4 dual-page preview
- **Reorder**: Drag blocks to rearrange
- **Export**: Download as PDF or LaTeX

## Troubleshooting

**Backend not starting?**
- Check Python version: `python --version`
- Ensure venv is activated

**PDF export fails?**
- Install XeLaTeX: `brew install --cask mactex-no-gui`
- Restart terminal after installation

**API errors?**
- Check Settings → Demo Key is entered correctly
- Or configure your own OpenAI-compatible API
