Project PRD: Exam God Cheatsheet Agent
1. Executive Summary
Goal: Build an AI-powered web application that compresses voluminous study materials (PDFs, Slides) into a high-density, A4 printable exam cheatsheet. Core Philosophy: "Dual-Layer Rendering". The system converts unstructured PDFs into a structured JSON Intermediate Representation (IR). Users interact/edit this JSON via a UI, and the final output is rendered via LaTeX for maximum density and stability. Target Audience: CS/Fintech students who need distinct handling of code snippets, mathematical formulas, and comparison tables.

2. Tech Stack & Environment
Frontend: Next.js 14 (App Router), React, Tailwind CSS, Lucide Icons, react-markdown (for preview), react-pdf (for source viewing).

Backend: FastAPI (Python 3.10+).

Database/Storage: In-memory (for MVP) or Redis (for session state). Local file storage for uploads/generated PDFs.

AI/LLM: OpenAI API (GPT-4o) or Claude 3.5 Sonnet (via API).

Core Libraries:

PyMuPDF (fitz): For PDF text extraction.

Jinja2: For injecting JSON data into LaTeX templates.

pydantic: For strict JSON schema validation.

latex: System-level installation (TeXLive) with xelatex binary for compiling.

3. System Architecture
3.1 Data Flow
Ingestion: User uploads PDF -> Backend extracts text -> LLM cleans & structures data into CheatsheetJSON.

Interaction: Frontend receives CheatsheetJSON -> Renders "Knowledge Blocks" -> User edits/refines blocks -> Frontend updates CheatsheetJSON.

Compilation: User clicks "Export" -> Backend receives updated CheatsheetJSON -> Jinja2 fills .tex template -> XeLaTeX compiles PDF -> User downloads.

3.2 The "Knowledge Block" Concept
The cheatsheet is not a single text blob. It is a list of discrete blocks. This allows for drag-and-drop reordering and specific editing.

4. Data Schema (Crucial)
The entire application state is defined by this Pydantic model structure. All AI generation must strictly adhere to this schema.

Python

from typing import List, Literal, Optional
from pydantic import BaseModel

class ContentBlock(BaseModel):
    id: str  # UUID
    type: Literal["text", "code", "table", "equation", "list"]
    title: Optional[str] = None
    priority: Literal["high", "medium", "low"] = "medium"
    
    # For 'text' type
    content_markdown: Optional[str] = None 
    
    # For 'code' type
    code_language: Optional[str] = None # e.g., "python", "cpp"
    code_content: Optional[str] = None
    
    # For 'table' type
    table_headers: Optional[List[str]] = None
    table_rows: Optional[List[List[str]]] = None
    
    # For 'equation' type
    latex_equation: Optional[str] = None # e.g., "E=mc^2"

    # UI State (not sent to LaTeX)
    is_flagged_for_deletion: bool = False
    suggestion_note: Optional[str] = None

class CheatsheetConfig(BaseModel):
    layout_columns: Literal[2, 3, 4] = 3
    font_size: Literal["small", "medium", "large"] = "small"
    conciseness_level: Literal["verbose", "telegraphic"] = "telegraphic" # User Q1 Choice

class CheatsheetProject(BaseModel):
    project_id: str
    title: str
    config: CheatsheetConfig
    blocks: List[ContentBlock]
    abbreviation_map: dict[str, str] = {} # e.g., {"Convolutional Neural Network": "CNN"}
5. Functional Requirements (MVP)
5.1 Phase 1: Ingestion & Parsing
Input: Single or multiple PDF files.

Processing:

Use LLM to segment text into logical topics.

Logic: If a topic contains code > 5 lines, create a code block. If a topic compares two concepts (e.g., "vs"), create a table block.

Output: Return a CheatsheetProject JSON object.

5.2 Phase 2: The Interactive Editor (Frontend)
Layout: Split screen. Left: Original PDF Viewer. Right: "Block Stream" (The editable cheatsheet).

Global Settings:

Conciseness Toggle (User Q1): A slider/button group: "Normal" vs "Extreme Compression". Changing this triggers an LLM re-write of text blocks.

Block Interaction:

Click to Edit: Clicking a block opens a "God Mode" chat modal.

User: "Shorten this." -> Agent: Updates content_markdown.

User: "Make this a table." -> Agent: Changes type to table and reformats data.

Manual Delete: User can delete blocks directly.

5.3 Phase 3: Overflow Management (User Q2)
Logic: Backend calculates estimated height based on character count and layout config.

Trigger: If estimated_height > page_height * 2 (assuming front/back A4).

UI Action: Show an "Overflow Alert" Modal.

Content: "You are 20% over the limit. Suggestions:"

List:

[Checkbox] Shorten Block #4 (History of AI) - Save 5cm.

[Checkbox] Convert Block #8 (Code) to Pseudo-code - Save 3cm.

[Checkbox] Remove low priority Block #12.

Action: User selects checkboxes -> System applies changes.

5.4 Phase 4: LaTeX Rendering
Templates: Create base_template.tex. It must support:

Multi-column (using multicol package).

Code highlighting (using minted or listings package).

Tight spacing (minimize margins/padding).

Injection: Python uses Jinja2 to iterate over blocks.

If type == 'table': Generate LaTeX tabular environment.

If type == 'code': Generate \begin{lstlisting}...

Compilation: Execute xelatex output.tex. Return PDF buffer to frontend.

6. Detailed User Stories & Edge Cases
Story 1: The CS Student
Context: Uploads slides on "Computer Networks".

Expectation: The system creates a Comparison Table for "TCP vs UDP" automatically. Code examples for socket.bind() are preserved but font-sized down.

Feature Check: The type detection logic in Python must prioritize structured formats over plain text.

Story 2: The "Abbreviation" Workflow
Action: User highlights "Support Vector Machine" in the editor and clicks "Abbreviate".

System Response:

Add "Support Vector Machine": "SVM" to abbreviation_map.

Scan all blocks, replace full string with "SVM".

Add a footer in the generated LaTeX: Legends: SVM = Support Vector Machine.

Story 3: Latex Compilation Failure
Edge Case: LLM generates invalid LaTeX characters (e.g., unescaped % or $).

Handling: The Jinja2 renderer must utilize a latex_escape filter for all text content to prevent compile crashes.

7. File Structure Plan (Suggestion)
Plaintext

/cheatsheet-agent
  /backend (FastAPI)
    /app
      /core
        llm.py        # OpenAI/Claude Wrappers
        parser.py     # PDF to JSON logic
        renderer.py   # JSON to LaTeX logic
      /templates
        cheatsheet.tex.j2  # The master LaTeX template
      main.py
      models.py       # Pydantic schemas
  /frontend (Next.js)
    /components
      /editor
        BlockStream.tsx
        BlockItem.tsx # Handles different render types (Table, Code, Text)
        EditModal.tsx
      /preview
        PDFViewer.tsx
    /lib
      api.ts
    page.tsx
8. Implementation Prompt (Copy this to start)
"I want to start building the 'Backend Core' first. Please setup the FastAPI project structure. Create the models.py using the Pydantic schema defined in Section 4. Then, create a mock endpoint /parse that accepts a PDF file and returns a DUMMY CheatsheetProject JSON with one of each block type (text, code, table) so I can test the data structure. Do not implement the LLM yet."