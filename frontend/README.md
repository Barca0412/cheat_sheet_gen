# Exam God Cheatsheet - Frontend

Next.js 14 frontend for the AI-powered cheatsheet generator.

## Setup

1. **Install dependencies**:
```bash
npm install
```

2. **Configure environment**:
- Copy `.env.local` and set `NEXT_PUBLIC_API_URL` to your backend URL
- Default: `http://localhost:8000`

3. **Run development server**:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Features

### Phase 3 Complete ✅
- ✅ PDF upload with drag-and-drop
- ✅ Conciseness level selector (verbose/telegraphic)
- ✅ Split-screen layout (PDF viewer + Block editor)
- ✅ Block rendering for all 5 types:
  - Text blocks with markdown support
  - Code blocks with syntax highlighting
  - Tables with proper formatting
  - Mathematical equations
  - Bullet point lists
- ✅ Priority indicators (high/medium/low)
- ✅ Block deletion
- ✅ Global controls (columns, font size, conciseness)
- ✅ Abbreviation display
- ✅ Loading states and error handling
- ✅ Full backend integration

### Upcoming (Phase 4)
- [ ] Drag-and-drop block reordering
- [ ] "God Mode" chat modal for block editing
- [ ] PDF viewer integration (react-pdf)
- [ ] Overflow detection and warnings
- [ ] LaTeX compilation and PDF export

## Project Structure

```
frontend/
├── app/
│   ├── page.tsx           # Main application page
│   ├── layout.tsx         # Root layout
│   └── globals.css        # Global styles
├── components/
│   ├── UploadZone.tsx     # File upload interface
│   ├── BlockItem.tsx      # Individual block renderer
│   ├── BlockStream.tsx    # Block list container
│   └── GlobalControls.tsx # Settings toolbar
├── lib/
│   └── api.ts             # Backend API client
├── types/
│   └── index.ts           # TypeScript type definitions
└── package.json
```

## API Integration

The frontend communicates with the FastAPI backend:

- `POST /parse` - Real PDF parsing with LLM (30-60s)
- `POST /parse-mock` - Mock endpoint for testing (instant)
- `GET /health` - Health check

## Development

### Start Backend First
```bash
cd ../backend
python3 -m uvicorn app.main:app --reload
```

### Then Start Frontend
```bash
cd frontend
npm run dev
```

### Test Upload
1. Navigate to http://localhost:3000
2. Select conciseness level
3. Upload a PDF file
4. Wait for processing (30-60 seconds)
5. Edit and manage knowledge blocks

## Technologies

- **Next.js 14** - App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Lucide React** - Icons
- **React Markdown** - Markdown rendering
- **Axios** - HTTP client

## Build for Production

```bash
npm run build
npm run start
```

## Environment Variables

- `NEXT_PUBLIC_API_URL` - Backend API endpoint (required)

---

**Status**: Phase 3 Complete ✅
**Next**: Phase 4 - Overflow Management & LaTeX Export
