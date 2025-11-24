# Exam God Cheatsheet - Backend

FastAPI backend for AI-powered cheatsheet generation.

## Setup

1. **Install dependencies**:
```bash
pip install -r requirements.txt
```

2. **Configure environment**:
- Copy `.env` and configure your API keys
- Ensure `ARK_API_KEY` is set for Doubao LLM

3. **Run the server**:
```bash
# Development mode with auto-reload
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Or directly
python app/main.py
```

## API Endpoints

### `POST /parse`
Parse PDF and return structured CheatsheetProject JSON.

**Request**:
- `file`: PDF file (multipart/form-data)
- `conciseness_level`: "verbose" or "telegraphic" (optional)

**Response**: CheatsheetProject JSON with structured blocks

### `GET /health`
Health check with component status

### `GET /`
Basic service info

## Project Structure

```
backend/
├── app/
│   ├── core/
│   │   ├── llm.py          # Doubao API wrapper
│   │   ├── parser.py       # PDF parsing logic (TODO)
│   │   └── renderer.py     # LaTeX rendering (TODO)
│   ├── templates/
│   │   └── cheatsheet.tex.j2  # LaTeX template
│   ├── models.py           # Pydantic schemas
│   └── main.py            # FastAPI app
├── .env                    # Environment config
└── requirements.txt
```

## Current Status: Phase 2 Complete ✅

### Phase 1 (Complete)
- [x] FastAPI project structure
- [x] Pydantic models (ContentBlock, CheatsheetConfig, CheatsheetProject)
- [x] Doubao LLM client wrapper with OpenAI-compatible interface
- [x] LaTeX template (Jinja2)

### Phase 2 (Complete)
- [x] PDF text extraction with PyMuPDF
- [x] LLM integration for content structuring
- [x] Intelligent block type detection (text, code, table, equation, list)
- [x] Abbreviation extraction and mapping
- [x] `/parse` endpoint with real LLM-powered parsing
- [x] `/parse-mock` endpoint for testing without LLM calls

## API Endpoints

### `POST /parse`
**Real parsing with LLM** - Extracts and structures PDF content using AI.

**Request:**
```bash
curl -X POST "http://localhost:8000/parse" \
  -F "file=@document.pdf" \
  -F "conciseness_level=telegraphic"
```

**Response:** Complete CheatsheetProject JSON with structured blocks

**Note:** This endpoint calls Doubao LLM and may take 30-60 seconds for large PDFs.

### `POST /parse-mock`
**Mock endpoint** - Returns sample data without LLM (instant response for testing).

### `GET /health`
Health check with component status.

### `GET /`
Service information.

## Testing

### Quick Validation Test
```bash
python3 test_quick.py
```
Tests: PDF extraction, prompt generation, LLM connectivity (~5 seconds)

### Full Parser Test
```bash
python3 test_parser.py
```
Tests: Complete parsing pipeline with LLM structuring (~60 seconds)

### Server Test
```bash
python3 test_server.py
```
Tests: All imports, models, and health endpoints (~2 seconds)

## Next Steps (Phase 3)

- [ ] Build Next.js frontend
- [ ] Implement interactive block editor
- [ ] Add drag-and-drop reordering
- [ ] Create "God Mode" chat modal for block editing
- [ ] Implement conciseness toggle with re-write
- [ ] PDF viewer integration
