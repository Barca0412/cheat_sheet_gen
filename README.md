# Exam God Cheatsheet Generator

> AI-powered tool for transforming voluminous study materials into high-density, structured exam cheatsheets

[![Python](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![Node.js](https://img.shields.io/badge/node.js-18+-green.svg)](https://nodejs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104.1-009688.svg)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14.2.0-000000.svg)](https://nextjs.org/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## Overview

Exam God is an intelligent cheatsheet generation system that leverages Large Language Models (LLMs) to automatically extract, structure, and compress PDF study materials into printable A4 cheatsheets. The system uses a dual-layer rendering architecture, converting unstructured PDFs into structured JSON intermediate representations that can be interactively edited before final LaTeX compilation.

### Key Features

- **Intelligent Content Extraction**: Automatically parses PDFs and identifies different content types
- **5 Knowledge Block Types**: Text, Code, Table, Equation, and List - each with optimized rendering
- **Priority-Based Organization**: Automatic categorization of content by importance (High/Medium/Low)
- **Interactive Editor**: Visual block-based editing interface with real-time preview
- **Abbreviation Detection**: Automatic extraction and mapping of technical terms
- **Compression Modes**: Choose between "Verbose" and "Telegraphic" (50% size reduction)
- **Customizable Layout**: 2-4 column layouts, adjustable font sizes

### Project Status

| Phase | Status | Description |
|-------|--------|-------------|
| Phase 1 | Complete | Backend Core Setup |
| Phase 2 | Complete | PDF Parsing + LLM Integration |
| Phase 3 | Complete | Interactive Frontend |
| Phase 4 | Planned | Overflow Management |
| Phase 5 | Planned | LaTeX Compilation & Export |

**Current Version**: 0.3.0 (Phase 1-3 Complete)  
**Development Time**: ~9 hours  
**Lines of Code**: ~7,700 (code + documentation)

---

## Architecture

### System Design

```
┌─────────┐     ┌──────────┐     ┌─────────┐     ┌──────────┐     ┌─────────┐
│   PDF   │────▶│  PyMuPDF │────▶│   LLM   │────▶│   JSON   │────▶│  LaTeX  │
│  Input  │     │ Extractor│     │ Analyzer│     │   (IR)   │     │  Output │
└─────────┘     └──────────┘     └─────────┘     └──────────┘     └─────────┘
                                                        │
                                                        ▼
                                                 ┌──────────┐
                                                 │   User   │
                                                 │  Editor  │
                                                 └──────────┘
```

### Core Concept: Knowledge Blocks

Every cheatsheet is composed of discrete, reorderable "Knowledge Blocks":

- **Text Blocks**: Markdown-formatted content with automatic formatting
- **Code Blocks**: Syntax-highlighted code snippets with language detection
- **Table Blocks**: Comparison tables with headers and structured data
- **Equation Blocks**: LaTeX mathematical formulas and expressions
- **List Blocks**: Bullet points and numbered sequences

Each block includes:
- Unique identifier
- Content type classification
- Priority level (high/medium/low)
- Type-specific rendering parameters

---

## Quick Start

### Prerequisites

- Python 3.10 or higher
- Node.js 18 or higher
- npm package manager
- Doubao API key

### Installation

#### 1. Clone the Repository

```bash
git clone https://github.com/Barca0412/cheat_sheet_gen.git
cd cheat_sheet_gen
```

#### 2. Backend Setup

```bash
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Configure environment variables
# Edit .env file and add your Doubao API key
# ARK_API_KEY=your_api_key_here

# Start the FastAPI server
python3 -m uvicorn app.main:app --reload
```

Backend will run at `http://localhost:8000`

#### 3. Frontend Setup

```bash
cd frontend

# Install Node dependencies
npm install

# Configure environment
# Create .env.local with:
# NEXT_PUBLIC_API_URL=http://localhost:8000

# Start the Next.js development server
npm run dev
```

Frontend will run at `http://localhost:3000`

### Usage

1. Open your browser and navigate to `http://localhost:3000`
2. Select compression level:
   - **Verbose**: Preserves details and complete sentences
   - **Telegraphic**: Extreme compression with abbreviations (recommended)
3. Upload a PDF file (drag-and-drop or click to browse)
4. Wait 30-60 seconds for AI processing
5. Edit the generated knowledge blocks:
   - Delete unnecessary blocks
   - Adjust layout settings (columns, font size)
   - Toggle compression mode
6. View abbreviations in the footer
7. Export to PDF (Coming in Phase 5)

---

## Technology Stack

### Backend

| Technology | Version | Purpose |
|------------|---------|---------|
| Python | 3.13.9 | Core language |
| FastAPI | 0.104.1 | Web framework |
| PyMuPDF | 1.24.0+ | PDF parsing |
| Doubao LLM | doubao-seed-1-6-251015 | AI content analysis |
| Pydantic | 2.5.0 | Data validation |
| Jinja2 | 3.1.2 | LaTeX templating |

### Frontend

| Technology | Version | Purpose |
|------------|---------|---------|
| Next.js | 14.2.0 | React framework |
| TypeScript | 5.3.0 | Type safety |
| Tailwind CSS | 3.4.0 | Styling |
| Lucide React | 0.294.0 | Icons |
| React Markdown | 9.0.1 | Markdown rendering |
| Axios | 1.6.2 | HTTP client |

---

## API Documentation

### Endpoints

**Base URL**: `http://localhost:8000`

#### Health Check
```http
GET /health
```

**Response**:
```json
{
  "status": "healthy",
  "components": {
    "api": "ok",
    "llm_configured": true,
    "model": "doubao-seed-1-6-251015"
  }
}
```

#### Parse PDF (Production)
```http
POST /parse
Content-Type: multipart/form-data

Parameters:
- file: PDF file (required)
- conciseness_level: "verbose" | "telegraphic" (optional, default: "telegraphic")
```

**Response**: `CheatsheetProject` JSON with structured blocks (30-60 seconds)

#### Parse PDF (Mock)
```http
POST /parse-mock
```

Returns sample data instantly for testing purposes.

For detailed API documentation, visit `http://localhost:8000/docs` (auto-generated by FastAPI).

---

## Testing

### Backend Tests

```bash
cd backend

# Quick validation (5 seconds)
python3 test_quick.py

# JSON extraction tests (2 seconds)
python3 test_json_extraction.py

# Full pipeline test with LLM (60 seconds)
python3 test_parser.py

# Server import tests (2 seconds)
python3 test_server.py
```

### Frontend Development

```bash
cd frontend

# Development mode
npm run dev

# Production build
npm run build

# Run production server
npm run start
```

### Test Results

All test suites passing:
- JSON parsing: 100% success rate across 6 scenarios
- PDF extraction: Working correctly
- LLM integration: Verified
- Frontend compilation: No errors

---

## Project Structure

```
cheat_sheet_gen/
├── backend/                    # FastAPI Backend
│   ├── app/
│   │   ├── core/
│   │   │   ├── llm.py         # Doubao API client
│   │   │   └── parser.py      # PDF parsing + LLM structuring
│   │   ├── templates/
│   │   │   └── cheatsheet.tex.j2  # LaTeX template
│   │   ├── main.py            # FastAPI application
│   │   └── models.py          # Pydantic data models
│   ├── test_*.py              # Test suite (4 files)
│   ├── requirements.txt       # Python dependencies
│   └── .env                   # Environment configuration
│
├── frontend/                   # Next.js Frontend
│   ├── app/
│   │   ├── page.tsx           # Main application page
│   │   ├── layout.tsx         # Root layout
│   │   └── globals.css        # Global styles
│   ├── components/
│   │   ├── UploadZone.tsx     # File upload interface
│   │   ├── BlockItem.tsx      # Block renderer (5 types)
│   │   ├── BlockStream.tsx    # Block list container
│   │   └── GlobalControls.tsx # Settings toolbar
│   ├── lib/
│   │   └── api.ts             # Backend API client
│   ├── types/
│   │   └── index.ts           # TypeScript type definitions
│   └── package.json           # Node dependencies
│
└── docs/                       # Documentation
    ├── QUICKSTART.md          # 5-minute setup guide
    ├── PROGRESS.md            # Development roadmap
    ├── PHASE2_SUMMARY.md      # Backend implementation details
    ├── PHASE3_SUMMARY.md      # Frontend implementation details
    ├── FIX_JSON_PARSING.md    # JSON parsing fix documentation
    └── DEVELOPMENT_CONTEXT.md # Complete development context
```

---

## Documentation

### For Users
- **[Quick Start Guide](QUICKSTART.md)**: Get up and running in 5 minutes
- **[User Guide](docs/USER_GUIDE.md)**: Detailed usage instructions (Coming soon)

### For Developers
- **[Development Roadmap](PROGRESS.md)**: Complete project timeline and future plans
- **[Backend Deep Dive](PHASE2_SUMMARY.md)**: PDF parsing and LLM integration details
- **[Frontend Deep Dive](PHASE3_SUMMARY.md)**: UI components and architecture
- **[Development Context](DEVELOPMENT_CONTEXT.md)**: Full development history and decisions
- **[API Reference](http://localhost:8000/docs)**: Auto-generated OpenAPI documentation

### Technical Documentation
- **[JSON Parsing Fix](FIX_JSON_PARSING.md)**: Robust JSON extraction implementation
- **[Frontend Crash Fix](FRONTEND_CRASH_FIX.md)**: Icon import issue resolution
- **[Original PRD](doc.md)**: Product requirements document

---

## Development

### Setting Up Development Environment

#### Backend Development

```bash
cd backend

# Create virtual environment (recommended)
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run tests
python3 test_quick.py

# Start with auto-reload
python3 -m uvicorn app.main:app --reload --port 8000
```

#### Frontend Development

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Access at http://localhost:3000
```

### Code Style

- **Backend**: Follow PEP 8 guidelines
- **Frontend**: ESLint configuration included
- **Type Safety**: Strict typing enforced (Pydantic + TypeScript)

### Commit Message Format

```
<type>: <subject>

<body>

Co-authored-by: factory-droid[bot] <138933559+factory-droid[bot]@users.noreply.github.com>
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

---

## Roadmap

### Phase 4: Overflow Management (Planned)
- Height estimation algorithm
- Content overflow detection (>2 A4 pages warning)
- Smart compression suggestions
- Auto-apply optimizations

### Phase 5: LaTeX Compilation (Planned)
- Complete LaTeX renderer implementation
- XeLaTeX compilation integration
- PDF export endpoint
- Download functionality

### Phase 6: Advanced Features (Future)
- Drag-and-drop block reordering
- "God Mode" chat modal for block editing
- PDF viewer integration (react-pdf)
- User authentication and project saving
- Multi-language support

See [PROGRESS.md](PROGRESS.md) for detailed roadmap.

---

## Contributing

Contributions are welcome! This is a learning project following a structured development plan.

### How to Contribute

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Review [PROGRESS.md](PROGRESS.md) for planned features
4. Make your changes following the code style guidelines
5. Run tests to ensure everything works
6. Commit your changes with descriptive messages
7. Push to your branch (`git push origin feature/AmazingFeature`)
8. Open a Pull Request

### Areas for Contribution

- Phase 4 implementation (Overflow management)
- Phase 5 implementation (LaTeX compilation)
- Additional block types
- UI/UX improvements
- Documentation enhancements
- Test coverage expansion
- Bug fixes and performance optimization

---

## Troubleshooting

### Backend Issues

**Import Error**:
```bash
pip install -r requirements.txt
```

**LLM API Error**:
- Check `ARK_API_KEY` in `.env`
- Verify API endpoint accessibility
- Check API quota/limits

### Frontend Issues

**Module Not Found**:
```bash
rm -rf node_modules package-lock.json
npm install
```

**API Connection Error**:
- Ensure backend is running on port 8000
- Check `NEXT_PUBLIC_API_URL` in `.env.local`
- Verify CORS is enabled in backend

**Build Errors**:
```bash
rm -rf .next
npm run dev
```

For more troubleshooting tips, see documentation files.

---

## Performance

- **PDF Processing**: 30-60 seconds (depends on content length)
- **JSON Parsing**: 100% success rate with robust error handling
- **Frontend Load Time**: <3 seconds
- **Bundle Size**: Optimized with Next.js

---

## Security

- Environment variables for sensitive data
- File type validation on upload
- File size limits (50MB max)
- CORS configuration
- Input sanitization
- No sensitive data logging

**Note**: For production deployment, implement additional security measures:
- HTTPS enforcement
- Rate limiting
- Authentication/Authorization
- Content Security Policy
- Regular dependency updates

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## Acknowledgments

- **Doubao LLM** (ByteDance) - AI capabilities
- **PyMuPDF** - Robust PDF parsing
- **Next.js & Vercel** - Modern web framework
- **FastAPI** - Elegant API design
- **Lucide** - Beautiful icon library

---

## Contact & Support

- **Issues**: [GitHub Issues](https://github.com/Barca0412/cheat_sheet_gen/issues)
- **Documentation**: See [docs](docs/) folder
- **Discussions**: [GitHub Discussions](https://github.com/Barca0412/cheat_sheet_gen/discussions)

---

## Project Statistics

- **Total Lines of Code**: ~7,700
- **Backend**: ~1,700 lines (Python)
- **Frontend**: ~2,000 lines (TypeScript/TSX)
- **Documentation**: ~4,000 lines (Markdown)
- **Test Coverage**: 4 test suites, all passing
- **Development Time**: ~9 hours (Phase 1-3)

---

**Built with ❤️ using AI-assisted development**

**Status**: Phase 3 Complete | Production Ready: Not Yet (Phase 5 Required)
