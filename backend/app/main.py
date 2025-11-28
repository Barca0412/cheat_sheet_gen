from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles
from typing import Optional, List, Literal
from pydantic import BaseModel
import os
from dotenv import load_dotenv

from app.models import (
    CheatsheetProject, ContentBlock, CheatsheetConfig,
    OverflowAnalysisResponse, HeightEstimateResponse, CompressionSuggestionResponse
)
from app.core.parser import parse_pdf_to_cheatsheet, parse_multi_pdfs_to_cheatsheet
from app.core.overflow import analyze_overflow, apply_compression_action
from app.core.renderer import compile_pdf, render_preview_latex, check_xelatex_available
from app.core.knowledge_base import (
    ingest_bytes, query_knowledge_base, get_knowledge_base_stats, clear_knowledge_base
)
from app.core.llm import create_llm_client
from app.core.pipeline_streaming import processing_pipeline_generator

load_dotenv()

# Built-in API for demo access (Doubao)
BUILTIN_API_KEY = os.getenv("BUILTIN_API_KEY", os.getenv("ARK_API_KEY", ""))
BUILTIN_BASE_URL = os.getenv("BUILTIN_BASE_URL", os.getenv("ARK_BASE_URL", "https://ark.cn-beijing.volces.com/api/v3"))
BUILTIN_MODEL_NAME = os.getenv("BUILTIN_MODEL_NAME", os.getenv("ARK_MODEL_NAME", "doubao-seed-1-6-251015"))

app = FastAPI(
    title="Exam God Cheatsheet API",
    description="AI-powered cheatsheet generation from PDF materials",
    version="1.0.0"
)

# CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving for extracted images (Formula Snip)
STATIC_DIR = os.path.join(os.path.dirname(__file__), "..", "static")
os.makedirs(os.path.join(STATIC_DIR, "media"), exist_ok=True)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "ok",
        "service": "Exam God Cheatsheet API",
        "version": "1.0.0"
    }


@app.post("/parse", response_model=CheatsheetProject)
async def parse_pdf(
    file: UploadFile = File(...),
    conciseness_level: Optional[str] = "telegraphic"
):
    """
    Parse PDF and return structured CheatsheetProject JSON using LLM
    
    This endpoint:
    1. Extracts text from the uploaded PDF
    2. Uses Doubao LLM to structure content into Knowledge Blocks
    3. Returns a complete CheatsheetProject with blocks and abbreviations
    
    Args:
        file: PDF file upload
        conciseness_level: 'verbose' or 'telegraphic' (controls compression level)
    
    Returns:
        CheatsheetProject with AI-structured knowledge blocks
    """
    # Validate file type
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")
    
    # Validate conciseness level
    if conciseness_level not in ["verbose", "telegraphic"]:
        raise HTTPException(
            status_code=400, 
            detail="conciseness_level must be 'verbose' or 'telegraphic'"
        )
    
    try:
        # Read PDF file content
        file_content = await file.read()
        
        if len(file_content) == 0:
            raise HTTPException(status_code=400, detail="Uploaded file is empty")
        
        # Parse PDF to CheatsheetProject
        project = await parse_pdf_to_cheatsheet(
            pdf_bytes=file_content,
            filename=file.filename,
            conciseness_level=conciseness_level
        )
        
        return project
        
    except ValueError as e:
        # Handle parsing/validation errors
        raise HTTPException(status_code=422, detail=str(e))
    
    except Exception as e:
        # Handle unexpected errors
        raise HTTPException(
            status_code=500, 
            detail=f"Failed to process PDF: {str(e)}"
        )


@app.post("/parse-mock", response_model=CheatsheetProject)
async def parse_pdf_mock(
    file: UploadFile = File(...),
    conciseness_level: Optional[str] = "telegraphic"
):
    """
    Mock endpoint that returns sample data without calling LLM (for testing)
    
    Args:
        file: PDF file upload (only validated, not parsed)
        conciseness_level: 'verbose' or 'telegraphic'
    
    Returns:
        CheatsheetProject with sample blocks
    """
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")
    
    return CheatsheetProject(
        title=f"Cheatsheet: {file.filename.replace('.pdf', '')}",
        config=CheatsheetConfig(
            layout_columns=3,
            font_size="small",
            conciseness_level=conciseness_level
        ),
        blocks=[
            ContentBlock(
                type="text",
                title="What is Machine Learning?",
                priority="high",
                content_markdown="**Machine Learning** is a subset of AI that enables systems to learn from data without explicit programming. Key paradigms: *Supervised*, *Unsupervised*, *Reinforcement Learning*."
            ),
            ContentBlock(
                type="code",
                title="Python Socket Example",
                priority="medium",
                code_language="python",
                code_content="import socket\n\ns = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\ns.bind(('localhost', 8080))\ns.listen(5)\nconn, addr = s.accept()"
            ),
            ContentBlock(
                type="table",
                title="TCP vs UDP",
                priority="high",
                table_headers=["Feature", "TCP", "UDP"],
                table_rows=[
                    ["Connection", "Connection-oriented", "Connectionless"],
                    ["Speed", "Slower", "Faster"]
                ]
            ),
        ],
        abbreviation_map={
            "Machine Learning": "ML",
            "Transmission Control Protocol": "TCP",
            "User Datagram Protocol": "UDP"
        }
    )


@app.post("/parse-multi", response_model=CheatsheetProject)
async def parse_multi_pdfs(
    slides: List[UploadFile] = File(default=[]),
    exams: List[UploadFile] = File(default=[]),
    notes: List[UploadFile] = File(default=[]),
    conciseness_level: str = Form(default="telegraphic"),
    x_use_builtin_key: Optional[str] = Header(default=None, alias="X-Use-Builtin-Key"),
    x_openai_base_url: Optional[str] = Header(default=None, alias="X-OpenAI-Base-URL"),
    x_openai_api_key: Optional[str] = Header(default=None, alias="X-OpenAI-API-Key"),
    x_model_name: Optional[str] = Header(default=None, alias="X-Model-Name"),
):
    """
    Parse multiple categorized PDF files into a single CheatsheetProject.
    
    Args:
        slides: Course slides/PPTs (PDF format)
        exams: Past exam papers (marked high priority)
        notes: Personal notes/summaries
        conciseness_level: 'verbose' or 'telegraphic'
        x_use_builtin_key: If 'true', use built-in API key
        x_openai_base_url: Custom OpenAI-compatible API base URL
        x_openai_api_key: Custom API key
        x_model_name: Model to use
    
    Returns:
        CheatsheetProject with AI-structured knowledge blocks
    """
    # Validate conciseness level
    if conciseness_level not in ["verbose", "telegraphic"]:
        raise HTTPException(
            status_code=400,
            detail="conciseness_level must be 'verbose' or 'telegraphic'"
        )
    
    # Determine API settings
    if x_use_builtin_key == 'true' and BUILTIN_API_KEY:
        api_base_url = BUILTIN_BASE_URL
        api_key = BUILTIN_API_KEY
        model_name = BUILTIN_MODEL_NAME  # Use built-in model for demo
        print(f"🔑 Using built-in API (Doubao): {model_name}")
    elif x_openai_api_key:
        api_base_url = x_openai_base_url or "https://api.openai.com/v1"
        api_key = x_openai_api_key
        model_name = x_model_name or "gpt-4o-mini"
        print(f"🔑 Using custom API: {api_base_url}, model: {model_name}")
    else:
        # Fall back to environment variables
        api_base_url = os.getenv("ARK_BASE_URL", "https://ark.cn-beijing.volces.com/api/v3")
        api_key = os.getenv("ARK_API_KEY", "")
        model_name = os.getenv("ARK_MODEL_NAME", "doubao-seed-1-6-251015")
        print(f"🔑 Using environment API: {model_name}")
    
    if not api_key:
        raise HTTPException(
            status_code=400,
            detail="No API key configured. Please set up API key in Settings or use a demo key."
        )
    
    # Collect all valid PDF files
    slides_data = []
    exams_data = []
    notes_data = []
    
    async def read_pdf_files(files: List[UploadFile], category: str) -> List[tuple]:
        result = []
        for f in files:
            if f.filename and f.filename.endswith('.pdf'):
                content = await f.read()
                if len(content) > 0:
                    result.append((f.filename, content))
                    print(f"📁 [{category}] {f.filename} ({len(content)} bytes)")
        return result
    
    slides_data = await read_pdf_files(slides, "SLIDES")
    exams_data = await read_pdf_files(exams, "EXAMS")
    notes_data = await read_pdf_files(notes, "NOTES")
    
    total_files = len(slides_data) + len(exams_data) + len(notes_data)
    
    if total_files == 0:
        raise HTTPException(
            status_code=400,
            detail="No valid PDF files were uploaded"
        )
    
    print(f"📚 Processing {total_files} files: {len(slides_data)} slides, {len(exams_data)} exams, {len(notes_data)} notes")
    print(f"🤖 Model: {model_name}")
    
    try:
        project = await parse_multi_pdfs_to_cheatsheet(
            slides=slides_data,
            exams=exams_data,
            notes=notes_data,
            conciseness_level=conciseness_level,
            api_base_url=api_base_url,
            api_key=api_key,
            model_name=model_name
        )
        return project
        
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to process PDFs: {str(e)}"
        )


@app.post("/parse-multi-stream")
async def parse_multi_pdfs_stream(
    slides: List[UploadFile] = File(default=[]),
    exams: List[UploadFile] = File(default=[]),
    notes: List[UploadFile] = File(default=[]),
    conciseness_level: str = Form(default="telegraphic"),
    use_rag: str = Form(default="true"),
    pdf_parser: str = Form(default="paddle"),
    x_use_builtin_key: Optional[str] = Header(default=None, alias="X-Use-Builtin-Key"),
    x_openai_base_url: Optional[str] = Header(default=None, alias="X-OpenAI-Base-URL"),
    x_openai_api_key: Optional[str] = Header(default=None, alias="X-OpenAI-API-Key"),
    x_model_name: Optional[str] = Header(default=None, alias="X-Model-Name"),
):
    """
    Parse multiple PDFs with real-time streaming progress.
    
    Returns NDJSON stream of processing events:
    - {"type": "phase", "agent": "vision|logic|layout"}
    - {"type": "log", "message": "..."}
    - {"type": "stat_update", "key": "pages_scanned", "value": 5}
    - {"type": "file_progress", "filename": "...", "status": "completed"}
    - {"type": "result", "data": {...}}
    """
    # Validate conciseness level
    if conciseness_level not in ["verbose", "telegraphic"]:
        raise HTTPException(
            status_code=400,
            detail="conciseness_level must be 'verbose' or 'telegraphic'"
        )
    
    # Determine API settings
    if x_use_builtin_key == 'true' and BUILTIN_API_KEY:
        api_base_url = BUILTIN_BASE_URL
        api_key = BUILTIN_API_KEY
        model_name = BUILTIN_MODEL_NAME
    elif x_openai_api_key:
        api_base_url = x_openai_base_url or "https://api.openai.com/v1"
        api_key = x_openai_api_key
        model_name = x_model_name or "gpt-4o-mini"
    else:
        api_base_url = os.getenv("ARK_BASE_URL", "https://ark.cn-beijing.volces.com/api/v3")
        api_key = os.getenv("ARK_API_KEY", "")
        model_name = os.getenv("ARK_MODEL_NAME", "doubao-seed-1-6-251015")
    
    if not api_key:
        raise HTTPException(
            status_code=400,
            detail="No API key configured"
        )
    
    # Read all PDF files
    async def read_pdf_files(files: List[UploadFile]) -> List[tuple]:
        result = []
        for f in files:
            if f.filename and f.filename.endswith('.pdf'):
                content = await f.read()
                if len(content) > 0:
                    result.append((f.filename, content))
        return result
    
    slides_data = await read_pdf_files(slides)
    exams_data = await read_pdf_files(exams)
    notes_data = await read_pdf_files(notes)
    
    total_files = len(slides_data) + len(exams_data) + len(notes_data)
    
    if total_files == 0:
        raise HTTPException(
            status_code=400,
            detail="No valid PDF files were uploaded"
        )
    
    return StreamingResponse(
        processing_pipeline_generator(
            slides=slides_data,
            exams=exams_data,
            notes=notes_data,
            conciseness_level=conciseness_level,
            api_base_url=api_base_url,
            api_key=api_key,
            model_name=model_name,
            use_rag=(use_rag.lower() == "true"),
            pdf_parser=pdf_parser
        ),
        media_type="application/x-ndjson",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no"
        }
    )


@app.post("/project/{project_id}/add-files-stream")
async def add_files_to_project(
    project_id: str,
    slides: List[UploadFile] = File(default=[]),
    exams: List[UploadFile] = File(default=[]),
    notes: List[UploadFile] = File(default=[]),
    conciseness_level: str = Form(default="telegraphic"),
    pdf_parser: str = Form(default="paddle"),
    existing_block_titles: str = Form(default=""),
    x_use_builtin_key: Optional[str] = Header(default=None, alias="X-Use-Builtin-Key"),
    x_openai_base_url: Optional[str] = Header(default=None, alias="X-OpenAI-Base-URL"),
    x_openai_api_key: Optional[str] = Header(default=None, alias="X-OpenAI-API-Key"),
    x_model_name: Optional[str] = Header(default=None, alias="X-Model-Name"),
):
    """
    Add additional files to an existing project (incremental upload).
    
    Returns NDJSON stream with only NEW blocks (delta mode).
    Uses existing block titles to avoid generating duplicate content.
    """
    # Validate conciseness level
    if conciseness_level not in ["verbose", "telegraphic"]:
        raise HTTPException(
            status_code=400,
            detail="conciseness_level must be 'verbose' or 'telegraphic'"
        )
    
    # Determine API settings
    if x_use_builtin_key == 'true' and BUILTIN_API_KEY:
        api_base_url = BUILTIN_BASE_URL
        api_key = BUILTIN_API_KEY
        model_name = BUILTIN_MODEL_NAME
    elif x_openai_api_key:
        api_base_url = x_openai_base_url or "https://api.openai.com/v1"
        api_key = x_openai_api_key
        model_name = x_model_name or "gpt-4o-mini"
    else:
        api_base_url = os.getenv("ARK_BASE_URL", "https://ark.cn-beijing.volces.com/api/v3")
        api_key = os.getenv("ARK_API_KEY", "")
        model_name = os.getenv("ARK_MODEL_NAME", "doubao-seed-1-6-251015")
    
    if not api_key:
        raise HTTPException(
            status_code=400,
            detail="No API key configured"
        )
    
    # Parse existing block titles
    block_titles = [t.strip() for t in existing_block_titles.split("|||") if t.strip()] if existing_block_titles else []
    
    # Read all PDF files
    async def read_pdf_files(files: List[UploadFile]) -> List[tuple]:
        result = []
        for f in files:
            if f.filename and f.filename.endswith('.pdf'):
                content = await f.read()
                if len(content) > 0:
                    result.append((f.filename, content))
        return result
    
    slides_data = await read_pdf_files(slides)
    exams_data = await read_pdf_files(exams)
    notes_data = await read_pdf_files(notes)
    
    total_files = len(slides_data) + len(exams_data) + len(notes_data)
    
    if total_files == 0:
        raise HTTPException(
            status_code=400,
            detail="No valid PDF files were uploaded"
        )
    
    return StreamingResponse(
        processing_pipeline_generator(
            slides=slides_data,
            exams=exams_data,
            notes=notes_data,
            conciseness_level=conciseness_level,
            api_base_url=api_base_url,
            api_key=api_key,
            model_name=model_name,
            use_rag=False,  # Skip RAG for delta mode
            pdf_parser=pdf_parser,
            delta_mode=True,
            existing_block_titles=block_titles
        ),
        media_type="application/x-ndjson",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no"
        }
    )


@app.post("/analyze-overflow", response_model=OverflowAnalysisResponse)
async def analyze_project_overflow(project: CheatsheetProject):
    """
    Analyze whether the cheatsheet content exceeds page capacity.
    
    Returns:
        OverflowAnalysisResponse with:
        - Total estimated height vs capacity
        - Per-block height breakdown
        - Compression suggestions if overflowing
    """
    try:
        analysis = analyze_overflow(project)
        
        return OverflowAnalysisResponse(
            total_estimated_height=analysis.total_estimated_height,
            capacity=analysis.capacity,
            overflow_percentage=analysis.overflow_percentage,
            is_overflowing=analysis.is_overflowing,
            block_heights=[
                HeightEstimateResponse(
                    block_id=bh.block_id,
                    block_title=bh.block_title,
                    block_type=bh.block_type,
                    estimated_height=bh.estimated_height,
                    char_count=bh.char_count,
                    priority=bh.priority
                )
                for bh in analysis.block_heights
            ],
            suggestions=[
                CompressionSuggestionResponse(
                    block_id=s.block_id,
                    block_title=s.block_title,
                    action=s.action,
                    description=s.description,
                    estimated_savings=s.estimated_savings,
                    priority=s.priority
                )
                for s in analysis.suggestions
            ]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to analyze overflow: {str(e)}")


class CompressionRequest(BaseModel):
    project: CheatsheetProject
    actions: List[dict]


@app.post("/apply-compression", response_model=CheatsheetProject)
async def apply_compression_suggestions(request: CompressionRequest):
    """
    Apply selected compression actions to blocks.
    
    Args:
        request: Contains project and list of actions to apply
    
    Returns:
        Updated CheatsheetProject with compressions applied
    """
    try:
        project = request.project
        actions = request.actions
        
        # Create a lookup for blocks
        block_lookup = {block.id: block for block in project.blocks}
        
        # Apply each action
        for action_item in actions:
            block_id = action_item.get('block_id')
            action = action_item.get('action')
            
            if block_id in block_lookup:
                block_lookup[block_id] = apply_compression_action(
                    block_lookup[block_id], 
                    action
                )
        
        # Filter out deleted blocks and rebuild list
        updated_blocks = [
            block for block in block_lookup.values()
            if not block.is_flagged_for_deletion
        ]
        
        project.blocks = updated_blocks
        return project
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to apply compression: {str(e)}")


@app.post("/export-pdf")
async def export_pdf(project: CheatsheetProject):
    """
    Export CheatsheetProject to PDF.
    
    Renders the project using LaTeX and compiles to PDF.
    Requires XeLaTeX to be installed on the system.
    
    Returns:
        PDF file as binary response
    """
    try:
        pdf_bytes = compile_pdf(project)
        
        # Generate filename from project title
        safe_title = "".join(c for c in project.title if c.isalnum() or c in (' ', '-', '_'))
        filename = f"{safe_title[:50]}_cheatsheet.pdf"
        
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"'
            }
        )
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {str(e)}")


@app.post("/preview-latex")
async def preview_latex(project: CheatsheetProject):
    """
    Preview the generated LaTeX source without compilation.
    
    Useful for debugging or manual editing.
    
    Returns:
        LaTeX source code as plain text
    """
    try:
        latex_source = render_preview_latex(project)
        return Response(
            content=latex_source,
            media_type="text/plain; charset=utf-8"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to render LaTeX: {str(e)}")


@app.get("/health")
async def health_check():
    """Detailed health check"""
    xelatex_available = check_xelatex_available()
    kb_stats = get_knowledge_base_stats()
    return {
        "status": "healthy",
        "components": {
            "api": "ok",
            "llm_configured": bool(os.getenv("ARK_API_KEY")),
            "model": os.getenv("ARK_MODEL_NAME", "not_configured"),
            "xelatex_available": xelatex_available,
            "knowledge_base_chunks": kb_stats.get("total_chunks", 0)
        }
    }


# =============================================================================
# RAG Pipeline Endpoints
# =============================================================================

class IngestRequest(BaseModel):
    source_type: Literal["exam", "slides", "notes"] = "notes"


class ChatWithBlockRequest(BaseModel):
    block_content: str
    user_query: str


class ChatWithBlockResponse(BaseModel):
    explanation: str
    retrieved_chunks: List[dict]


@app.post("/ingest")
async def ingest_file_endpoint(
    file: UploadFile = File(...),
    source_type: str = Form(default="notes")
):
    """
    Ingest a file into the RAG knowledge base.
    
    Uses Paddle OCR to parse the file, then stores chunks in ChromaDB.
    
    Args:
        file: PDF or image file to ingest
        source_type: Type of source ('exam', 'slides', 'notes')
    
    Returns:
        Ingestion statistics
    """
    if source_type not in ["exam", "slides", "notes"]:
        raise HTTPException(
            status_code=400,
            detail="source_type must be 'exam', 'slides', or 'notes'"
        )
    
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")
    
    try:
        file_bytes = await file.read()
        
        if len(file_bytes) == 0:
            raise HTTPException(status_code=400, detail="Uploaded file is empty")
        
        result = ingest_bytes(file_bytes, file.filename, source_type)
        return result
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to ingest file: {str(e)}"
        )


@app.post("/chat_with_block", response_model=ChatWithBlockResponse)
async def chat_with_block(request: ChatWithBlockRequest):
    """
    Chat with a block using RAG-retrieved context.
    
    1. Embeds the user query
    2. Retrieves relevant chunks from knowledge base
    3. Sends retrieved context + query to LLM
    
    Args:
        request: Contains block_content and user_query
    
    Returns:
        LLM explanation with retrieved chunks
    """
    try:
        retrieved = query_knowledge_base(request.user_query, top_k=5)
        
        context_parts = []
        for i, chunk in enumerate(retrieved):
            source = chunk["metadata"].get("source_file", "unknown")
            page = chunk["metadata"].get("page_number", "?")
            context_parts.append(f"[Source: {source}, Page {page}]\n{chunk['text']}")
        
        context_text = "\n\n---\n\n".join(context_parts) if context_parts else "No relevant context found in knowledge base."
        
        prompt = f"""You are a helpful study assistant. The user is asking about a specific block of content from their cheatsheet.

## Block Content Being Discussed:
{request.block_content}

## Retrieved Context from Knowledge Base:
{context_text}

## User Question:
{request.user_query}

Please provide a clear, helpful explanation. Reference the retrieved context when relevant."""

        llm_client = create_llm_client()
        
        messages = [
            {"role": "system", "content": "You are a helpful study assistant that explains concepts clearly and concisely."},
            {"role": "user", "content": prompt}
        ]
        
        explanation = llm_client.chat_completion_sync(
            messages=messages,
            temperature=0.5,
            max_tokens=1500
        )
        
        return ChatWithBlockResponse(
            explanation=explanation,
            retrieved_chunks=retrieved
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to process chat request: {str(e)}"
        )


@app.get("/knowledge_base/stats")
async def get_kb_stats():
    """Get knowledge base statistics."""
    return get_knowledge_base_stats()


@app.delete("/knowledge_base")
async def clear_kb():
    """Clear all documents from the knowledge base."""
    return clear_knowledge_base()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
