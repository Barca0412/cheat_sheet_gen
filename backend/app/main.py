from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Optional
import os
from dotenv import load_dotenv

from app.models import CheatsheetProject, ContentBlock, CheatsheetConfig
from app.core.parser import parse_pdf_to_cheatsheet

load_dotenv()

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


@app.get("/health")
async def health_check():
    """Detailed health check"""
    return {
        "status": "healthy",
        "components": {
            "api": "ok",
            "llm_configured": bool(os.getenv("ARK_API_KEY")),
            "model": os.getenv("ARK_MODEL_NAME", "not_configured")
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
