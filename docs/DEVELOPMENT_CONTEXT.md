# Development Context - Exam God Cheatsheet Generator

> Complete development record for AI-assisted full-stack project
> 
> **Last Updated**: 2025-11-27
> **Status**: ✅ Fully Functional (All Phases Complete)

---

## Project Summary

**What We Built**: AI-powered PDF cheatsheet generator that transforms study materials into high-density, structured knowledge blocks with drag-and-drop editing.

**Tech Stack**:
- Backend: FastAPI + PyMuPDF + Doubao/OpenAI LLM
- Frontend: Next.js 14 + TypeScript + Tailwind CSS + @dnd-kit
- Rendering: XeLaTeX + Jinja2

---

## Development Phases

### Phase 1-3: Core System (Complete)
- FastAPI backend with Pydantic models
- PDF text extraction with PyMuPDF
- LLM integration (Doubao) for content structuring
- Next.js frontend with block-based editor
- Real-time A4 preview

### Phase 4: Overflow Management (Complete)
- Height estimation per block type
- Overflow detection algorithm
- Compression suggestions (truncate, abbreviate, delete)
- Visual overflow percentage indicator

### Phase 5: LaTeX Export (Complete)
- Jinja2 template matching frontend A4 preview
- XeLaTeX compilation with auto-detection of TeX paths
- Portrait A4, multi-column layout
- Dark code blocks, styled tables

### Phase 6: Multi-Source Upload (Complete)
- Three category upload: Slides, Exams, Notes
- Exam papers marked as HIGH PRIORITY
- Agent processing log with animations
- Blue gradient UI matching upload page

### Phase 7: API Settings (Complete)
- Settings modal with demo key support
- Custom API base URL, key, model selection
- Demo key: `qgh971605` for built-in Doubao API
- Settings persisted in localStorage

### Phase 8: Tetris Mode - Drag & Drop (Complete)
- @dnd-kit integration for block reordering
- Grab/grabbing cursor feedback
- GPU-accelerated transforms (no text distortion)
- Real-time reflow in CSS columns

---

## Key Technical Decisions

### 1. CSS Multi-Column Layout
```css
column-count: 3;
column-fill: auto;  /* Top-to-bottom flow */
break-inside: avoid; /* No block splitting */
```

### 2. Drag Without Distortion
```typescript
// Only translate, no scale/rotate
transform: `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
transition: undefined; // Disable during drag
will-change: transform;
backface-visibility: hidden;
```

### 3. XeLaTeX Path Detection
```python
XELATEX_PATHS = [
    'xelatex',
    '/Library/TeX/texbin/xelatex',  # macOS
    '/usr/bin/xelatex',              # Linux
]
```

### 4. Demo Key Architecture
```
Frontend Settings → HTTP Headers → Backend
  ↓
X-Use-Builtin-Key: true
X-Model-Name: gpt-4o-mini
  ↓
Backend uses BUILTIN_API_KEY from .env
```

---

## File Structure

```
backend/
├── app/
│   ├── main.py           # 7 API endpoints
│   ├── models.py         # Pydantic schemas
│   └── core/
│       ├── parser.py     # PDF → LLM → JSON
│       ├── llm.py        # OpenAI-compatible client
│       ├── overflow.py   # Height estimation
│       └── renderer.py   # LaTeX compilation
└── .env                  # API keys

frontend/
├── components/
│   ├── MultiUploadZone.tsx      # 3-category upload
│   ├── A4Preview.tsx            # DnD context + preview
│   ├── SortableBlock.tsx        # Draggable block
│   ├── AgentProcessingLog.tsx   # Processing animation
│   ├── SettingsModal.tsx        # API config
│   ├── GlobalControls.tsx       # Layout controls
│   └── OverflowAlert.tsx        # Compression modal
└── lib/
    └── api.ts                   # Axios client
```

---

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/parse-multi` | POST | Parse categorized PDFs |
| `/analyze-overflow` | POST | Check content overflow |
| `/apply-compression` | POST | Apply compression |
| `/export-pdf` | POST | Compile to PDF |
| `/preview-latex` | POST | Get LaTeX source |
| `/health` | GET | Health check |

---

## Environment Setup

### Backend (.env)
```env
ARK_API_KEY=your-key
ARK_BASE_URL=https://ark.cn-beijing.volces.com/api/v3
ARK_MODEL_NAME=doubao-seed-1-6-251015

BUILTIN_API_KEY=demo-key
BUILTIN_BASE_URL=https://ark.cn-beijing.volces.com/api/v3
BUILTIN_MODEL_NAME=doubao-seed-1-6-251015
```

### Required Software
- Python 3.10+
- Node.js 18+
- XeLaTeX: `brew install --cask mactex-no-gui`

---

## Running the App

```bash
# Backend
cd backend && python -m uvicorn app.main:app --reload --port 8000

# Frontend
cd frontend && npm run dev
```

Open http://localhost:3000

---

## Git History Highlights

```
af805b4 feat: Grab cursor for entire block
efc32db fix: Prevent text distortion during drag
7e7c3d5 feat: Add Tetris Mode - drag and drop
9bfd45c fix: Auto-detect XeLaTeX paths
529b512 fix: Use Doubao API for demo key
d9966e7 feat: Add Settings modal for API configuration
c3b7b63 feat: Match LaTeX PDF output to frontend styling
0e8091a feat: Match processing page colors to upload page
e25e5b5 fix: CSS multi-column newspaper flow layout
```

---

## Known Issues / TODOs

- [ ] PDF viewer integration for source files
- [ ] Block content editing (inline)
- [ ] Export to Overleaf (base64 URL method)
- [ ] Mobile responsive design
- [ ] User authentication

---

## Credits

- Doubao LLM API
- @dnd-kit for drag and drop
- PyMuPDF for PDF extraction
- XeLaTeX for PDF compilation
