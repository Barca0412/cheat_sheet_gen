# Exam God Cheatsheet Generator

> AI-powered tool for transforming study materials into high-density, structured exam cheatsheets

[![Python](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![Node.js](https://img.shields.io/badge/node.js-18+-green.svg)](https://nodejs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104.1-009688.svg)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14.2.0-000000.svg)](https://nextjs.org/)

## Overview

Exam God is an intelligent cheatsheet generation system that uses LLMs to automatically extract, structure, and compress PDF study materials into printable A4 cheatsheets.

### Key Features

- **Multi-Source Upload**: Upload slides, past exams, and notes separately (exams get high priority)
- **5 Knowledge Block Types**: Text, Code, Table, Equation, and List
- **A4 Preview**: Real-time dual-page preview with CSS multi-column layout
- **Drag & Drop Reorder**: Tetris-mode block reordering with smooth animations
- **PDF Export**: XeLaTeX compilation to print-ready PDF
- **Overflow Detection**: Automatic content overflow analysis with compression suggestions
- **Configurable**: 2-4 columns, 3 font sizes, verbose/telegraphic modes

### Screenshots

```
┌─────────────────────────────────────────────────────────────┐
│  Upload Page                                                │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐           │
│  │   Slides    │ │    Exams    │ │    Notes    │           │
│  │   📄 +2     │ │   📄 +1     │ │   📄 +0     │           │
│  └─────────────┘ └─────────────┘ └─────────────┘           │
│                    [Start Analysis]                         │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  A4 Preview (Drag & Drop)                                   │
│  ┌─────────────────────┐  ┌─────────────────────┐          │
│  │ FRONT              │  │ BACK               │          │
│  │ ┌───┐ ┌───┐ ┌───┐  │  │                    │          │
│  │ │ 1 │ │ 4 │ │ 7 │  │  │   (overflow area)  │          │
│  │ ├───┤ ├───┤ ├───┤  │  │                    │          │
│  │ │ 2 │ │ 5 │ │ 8 │  │  │                    │          │
│  │ ├───┤ ├───┤ └───┘  │  │                    │          │
│  │ │ 3 │ │ 6 │        │  │                    │          │
│  │ └───┘ └───┘        │  │                    │          │
│  └─────────────────────┘  └─────────────────────┘          │
└─────────────────────────────────────────────────────────────┘
```

---

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- XeLaTeX (for PDF export): `brew install --cask mactex-no-gui`

### Installation

```bash
# Clone the repo
git clone https://github.com/Barca0412/cheat_sheet_gen.git
cd cheat_sheet_gen

# Backend setup
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Frontend setup
cd ../frontend
npm install
```

### Running

```bash
# Terminal 1 - Backend
cd backend
source venv/bin/activate
python -m uvicorn app.main:app --reload --port 8000

# Terminal 2 - Frontend
cd frontend
npm run dev
```

Open http://localhost:3000

### First Use

1. Click ⚙️ Settings (top-right)
2. Enter Demo Key: `qgh971605`
3. Save and start uploading PDFs!

---

## Architecture

```
┌─────────┐     ┌──────────┐     ┌─────────┐     ┌──────────┐     ┌─────────┐
│   PDF   │────▶│  PyMuPDF │────▶│   LLM   │────▶│   JSON   │────▶│  LaTeX  │
│  Input  │     │ Extractor│     │ (Doubao)│     │   (IR)   │     │   PDF   │
└─────────┘     └──────────┘     └─────────┘     └──────────┘     └─────────┘
                                                        │
                                               ┌────────▼────────┐
                                               │  React Editor   │
                                               │  (Drag & Drop)  │
                                               └─────────────────┘
```

### Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS, @dnd-kit |
| Backend | FastAPI, PyMuPDF, Pydantic |
| LLM | Doubao (OpenAI-compatible API) |
| Rendering | XeLaTeX, Jinja2 Templates |

---

## Project Structure

```
cheat_sheet_gen/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI endpoints
│   │   ├── models.py            # Pydantic schemas
│   │   ├── core/
│   │   │   ├── parser.py        # PDF extraction + LLM
│   │   │   ├── llm.py           # LLM client wrapper
│   │   │   ├── overflow.py      # Overflow detection
│   │   │   └── renderer.py      # LaTeX compilation
│   │   └── templates/
│   │       └── cheatsheet.tex.j2
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── app/
│   │   ├── page.tsx             # Main page
│   │   ├── layout.tsx           # Root layout
│   │   └── globals.css          # Styles
│   ├── components/
│   │   ├── MultiUploadZone.tsx  # File upload
│   │   ├── A4Preview.tsx        # A4 preview + DnD
│   │   ├── SortableBlock.tsx    # Draggable block
│   │   ├── AgentProcessingLog.tsx
│   │   ├── GlobalControls.tsx
│   │   ├── SettingsModal.tsx    # API settings
│   │   └── OverflowAlert.tsx
│   ├── lib/
│   │   └── api.ts               # API client
│   └── types/
│       └── index.ts             # TypeScript types
└── docs/
    └── DEVELOPMENT_CONTEXT.md   # Full dev history
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/parse-multi` | Parse categorized PDFs to JSON |
| POST | `/analyze-overflow` | Check content overflow |
| POST | `/apply-compression` | Apply compression actions |
| POST | `/export-pdf` | Compile to PDF |
| POST | `/preview-latex` | Get LaTeX source |
| GET | `/health` | Health check |

---

## Configuration

### Environment Variables (backend/.env)

```env
# LLM API (Doubao)
ARK_API_KEY=your-api-key
ARK_BASE_URL=https://ark.cn-beijing.volces.com/api/v3
ARK_MODEL_NAME=doubao-seed-1-6-251015

# Built-in Demo Key
BUILTIN_API_KEY=your-demo-api-key
BUILTIN_BASE_URL=https://ark.cn-beijing.volces.com/api/v3
BUILTIN_MODEL_NAME=doubao-seed-1-6-251015
```

### Frontend Settings (via UI)

- **Base URL**: OpenAI-compatible API endpoint
- **API Key**: Your API key
- **Model**: GPT-4o, Claude, DeepSeek, etc.
- **Demo Key**: `qgh971605` for built-in API

---

## Features Detail

### Multi-Source Upload
- **Slides**: Course materials
- **Exams**: Past papers (marked HIGH PRIORITY)
- **Notes**: Personal notes

### Block Types
1. **Text**: Markdown with bold/italic
2. **Code**: Syntax-highlighted snippets
3. **Table**: Structured data
4. **Equation**: LaTeX math
5. **List**: Bullet points

### Drag & Drop (Tetris Mode)
- Grab cursor on hover
- Real-time reflow in CSS columns
- GPU-accelerated animations

### PDF Export
- Portrait A4
- 2-4 columns
- 7-9pt font sizes
- Abbreviation footer

---

## Development

### Run Tests

```bash
# Backend tests
cd backend
pytest tests/ -v

# Frontend build check
cd frontend
npm run build
```

### Code Style

- Python: Black, isort
- TypeScript: ESLint, Prettier

---

## License

MIT License - See [LICENSE](LICENSE)

---

## Acknowledgments

- [Doubao](https://www.volcengine.com/product/doubao) - LLM API
- [@dnd-kit](https://dndkit.com/) - Drag and drop
- [PyMuPDF](https://pymupdf.readthedocs.io/) - PDF extraction
