# Quick Start Guide - Exam God Cheatsheet

## 🚀 Get Up and Running in 5 Minutes

### Step 1: Start the Backend (Terminal 1)

```bash
cd /Users/barca/Dev/some_ideas/Cheat_sheet_gen/backend

# Backend should already have dependencies installed
# If not: pip install -r requirements.txt

# Start the server
python3 -m uvicorn app.main:app --reload
```

**Expected Output**:
```
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
```

**Test Backend**:
Open http://localhost:8000/health in your browser. You should see:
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

---

### Step 2: Start the Frontend (Terminal 2)

```bash
cd /Users/barca/Dev/some_ideas/Cheat_sheet_gen/frontend

# Dependencies should already be installed
# If not: npm install

# Start the development server
npm run dev
```

**Expected Output**:
```
  ▲ Next.js 14.2.0
  - Local:        http://localhost:3000
  - Environments: .env.local

 ✓ Ready in 2.5s
```

---

### Step 3: Test the Application

1. **Open Frontend**:
   - Navigate to http://localhost:3000
   - You should see the upload interface

2. **Upload a Test PDF**:
   - Create a simple test PDF or use any study material PDF
   - Select conciseness level: **"Telegraphic"** (recommended)
   - Drag and drop the PDF or click to browse

3. **Wait for Processing**:
   - You'll see "Processing PDF... This may take 30-60 seconds"
   - Watch the backend terminal for progress logs:
     ```
     📄 Extracting text from document.pdf...
     ✓ Extracted 1234 characters
     🤖 Calling LLM to structure content...
     ✓ LLM response received
     📋 Parsing structured data...
     ✓ Created 8 knowledge blocks
     ✅ Cheatsheet project created
     ```

4. **Edit Your Cheatsheet**:
   - View all generated knowledge blocks
   - Delete unnecessary blocks (trash icon)
   - Change layout settings (columns, font size)
   - Toggle conciseness level
   - See abbreviations at the bottom

---

## 📋 Quick Test Checklist

- [ ] Backend health check returns "healthy"
- [ ] Frontend loads at localhost:3000
- [ ] Can upload a PDF file
- [ ] Processing completes without errors
- [ ] Blocks appear in the editor
- [ ] Can delete a block
- [ ] Can change layout columns
- [ ] Can change font size
- [ ] Abbreviations display correctly

---

## 🎯 Example Test Scenarios

### Scenario 1: Computer Science PDF
**Sample Content**: TCP vs UDP, Socket code, OSI Model

**Expected Blocks**:
- Table: "TCP vs UDP Comparison"
- Code: "Python Socket Example"
- List: "OSI Model Layers"
- Text: Explanatory paragraphs

### Scenario 2: Math/Physics PDF
**Sample Content**: Equations, formulas, derivations

**Expected Blocks**:
- Equation: Mathematical formulas (LaTeX)
- Text: Definitions and concepts
- List: Steps in derivations

### Scenario 3: Business/Finance PDF
**Sample Content**: Concepts, comparisons, frameworks

**Expected Blocks**:
- Text: Definitions
- Table: Feature comparisons
- List: Key points

---

## 🐛 Common Issues & Solutions

### Issue: "Connection Refused" Error

**Solution**:
```bash
# Make sure backend is running
cd backend
python3 -m uvicorn app.main:app --reload
```

### Issue: "LLM API Error"

**Solution**:
```bash
# Check .env file has correct API key
cd backend
cat .env | grep ARK_API_KEY
# Should show: ARK_API_KEY=9d15ffca-1e12-4edb-899a-06a984e576e3
```

### Issue: Frontend Won't Start

**Solution**:
```bash
cd frontend
rm -rf node_modules .next
npm install
npm run dev
```

### Issue: PDF Processing Times Out

**Solution**:
- Try a smaller PDF (< 20 pages for testing)
- Use "Mock" endpoint for instant testing:
  - Backend code: Change endpoint in api.ts from `/parse` to `/parse-mock`
  - This returns sample data without calling LLM

---

## 📊 Verify Everything Works

### Quick Backend Test
```bash
cd backend
python3 test_quick.py
```

**Expected Output**:
```
Quick Backend Validation Test
============================================================
1. Testing PDF text extraction...
✓ Extracted: ...
2. Testing prompt generation...
✓ Prompt created (3162 chars)
3. Testing LLM with simple request...
✓ LLM Response: TEST OK
============================================================
✅ All validation tests passed!
```

### Check API Endpoints
```bash
# Health check
curl http://localhost:8000/health

# Service info
curl http://localhost:8000/

# API documentation (in browser)
open http://localhost:8000/docs
```

---

## 🎨 What You Should See

### 1. Upload Page
![Upload Interface]
- Large drag-and-drop zone
- Conciseness level selector
- File type validation

### 2. Processing State
![Processing]
- Spinning loader
- "Processing PDF..." message
- Progress indication

### 3. Editor View
![Editor]
- **Left**: PDF viewer (placeholder)
- **Right**: Knowledge blocks list
- **Top**: Global controls toolbar
- **Bottom**: Abbreviations footer

### 4. Block Types
- **Text Block**: Markdown formatting, text content
- **Code Block**: Dark theme, syntax highlighting
- **Table Block**: Headers, rows, borders
- **Equation Block**: Mathematical notation
- **List Block**: Bullet points, numbered items

---

## 🎯 Next: Test Different PDFs

Try uploading different types of content:

1. **Technical Documentation** (code-heavy)
2. **Academic Papers** (equation-heavy)
3. **Study Guides** (mixed content)
4. **Textbook Chapters** (structured content)

Watch how the AI:
- Detects code blocks automatically
- Identifies comparison tables
- Extracts equations
- Prioritizes information
- Creates abbreviations

---

## 📞 Need Help?

If you encounter issues:

1. Check both terminal outputs for error messages
2. Verify backend is on port 8000, frontend on port 3000
3. Ensure `.env` files are configured correctly
4. Try the test scripts in `/backend`
5. Check browser console (F12) for frontend errors

---

## 🎉 Success!

If you can:
- ✅ Upload a PDF
- ✅ See it process successfully
- ✅ View generated blocks
- ✅ Delete and edit blocks
- ✅ Change settings

**You're ready!** The system is working perfectly.

---

## 🚀 What's Next?

You have a fully functional cheatsheet generator! Coming soon:

**Phase 4**:
- Overflow detection
- Smart compression
- Drag-and-drop reordering
- PDF viewer integration

**Phase 5**:
- LaTeX compilation
- PDF export
- High-density formatting

---

**Pro Tip**: Start with small PDFs (< 10 pages) for faster testing!

**Last Updated**: 2025-11-24
