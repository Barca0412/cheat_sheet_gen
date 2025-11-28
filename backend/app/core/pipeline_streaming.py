"""
Streaming Pipeline for Real-Time Processing Dashboard
Yields NDJSON events as processing progresses through Vision -> Logic -> Layout phases
"""

import asyncio
import re
from typing import List, Tuple, Optional, AsyncGenerator, Dict, Any

from .streaming import (
    LogEvent, PhaseEvent, StatUpdateEvent, BlockPreviewEvent, 
    ResultEvent, DeltaResultEvent, ErrorEvent, FileProgressEvent, emit_event
)
from .ocr_service import parse_bytes_with_paddle_metadata
from .parser import extract_pdf_text
from .knowledge_base import smart_chunk_text, get_collection, MEDIA_DIR
from .embedding_service import get_embedding
from .parser import create_structuring_prompt, parse_llm_response, validate_and_fix_blocks
from .llm import create_llm_client
from ..models import CheatsheetProject, CheatsheetConfig

import os


async def processing_pipeline_generator(
    slides: List[Tuple[str, bytes]],
    exams: List[Tuple[str, bytes]],
    notes: List[Tuple[str, bytes]],
    conciseness_level: str = "telegraphic",
    api_base_url: Optional[str] = None,
    api_key: Optional[str] = None,
    model_name: Optional[str] = None,
    use_rag: bool = True,
    pdf_parser: str = "paddle",
    delta_mode: bool = False,
    existing_block_titles: Optional[List[str]] = None
) -> AsyncGenerator[str, None]:
    """
    Main streaming pipeline generator.
    
    Yields NDJSON events as it processes files through:
    1. VISION phase (Paddle OCR)
    2. LOGIC phase (Embedding/RAG) 
    3. LAYOUT phase (LLM Generation)
    
    Args:
        slides: List of (filename, bytes) for course slides
        exams: List of (filename, bytes) for past exams
        notes: List of (filename, bytes) for personal notes
        conciseness_level: 'verbose' or 'telegraphic'
        api_base_url: Optional custom API base URL
        api_key: Optional custom API key
        model_name: Optional custom model name
        use_rag: Whether to use RAG pipeline (store in ChromaDB)
        pdf_parser: 'paddle' for Paddle OCR or 'pymupdf' for PyMuPDF text extraction
        delta_mode: If True, only return new blocks (for incremental upload)
        existing_block_titles: List of existing block titles to avoid duplicates
    
    Yields:
        NDJSON event strings
    """
    
    # Collect all files with source types
    all_files: List[Tuple[str, bytes, str]] = []
    for filename, data in slides:
        all_files.append((filename, data, "slides"))
    for filename, data in exams:
        all_files.append((filename, data, "exams"))
    for filename, data in notes:
        all_files.append((filename, data, "notes"))
    
    if not all_files:
        yield emit_event(ErrorEvent(message="No files to process"))
        return
    
    yield emit_event(LogEvent(message=f"Starting analysis of {len(all_files)} file(s)", level="info"))
    await asyncio.sleep(0.1)
    
    # ==========================================================================
    # PHASE 1: VISION (PDF Parsing)
    # ==========================================================================
    yield emit_event(PhaseEvent(agent="vision", status="started"))
    parser_name = "Paddle OCR" if pdf_parser == "paddle" else "PyMuPDF"
    yield emit_event(LogEvent(message=f"Initializing Vision Agent ({parser_name})...", level="info"))
    await asyncio.sleep(0.1)
    
    total_pages = 0
    total_formulas = 0
    total_images = 0
    all_markdown_parts = []
    all_filenames = []
    
    os.makedirs(MEDIA_DIR, exist_ok=True)
    
    for filename, file_bytes, source_type in all_files:
        all_filenames.append(filename)
        
        yield emit_event(FileProgressEvent(
            filename=filename,
            source_type=source_type,
            status="processing"
        ))
        yield emit_event(LogEvent(message=f"Scanning: {filename}", level="info"))
        await asyncio.sleep(0.05)
        
        try:
            if pdf_parser == "paddle":
                # Parse with Paddle OCR and get metadata
                markdown, metadata = await asyncio.to_thread(
                    parse_bytes_with_paddle_metadata,
                    file_bytes,
                    filename,
                    MEDIA_DIR
                )
                
                pages_in_file = metadata.get("pages", 0)
                formulas_in_file = metadata.get("formulas", 0)
                images_in_file = metadata.get("images", 0)
            else:
                # Parse with PyMuPDF (fast text extraction)
                markdown = await asyncio.to_thread(
                    extract_pdf_text,
                    file_bytes
                )
                # Estimate pages from page markers in text
                pages_in_file = markdown.count("--- Page ")
                formulas_in_file = 0
                images_in_file = 0
            
            total_pages += pages_in_file
            total_formulas += formulas_in_file
            total_images += images_in_file
            
            # Build source-tagged markdown
            source_label = {
                "slides": "Course Slides",
                "exams": "PAST EXAM - HIGH PRIORITY",
                "notes": "Personal Notes"
            }.get(source_type, source_type)
            
            all_markdown_parts.append(f"\n=== [SOURCE: {source_label} - {filename}] ===\n{markdown}")
            
            # Emit stats
            yield emit_event(StatUpdateEvent(key="pages_scanned", value=total_pages, delta=pages_in_file))
            yield emit_event(StatUpdateEvent(key="formulas_detected", value=total_formulas, delta=formulas_in_file))
            
            yield emit_event(FileProgressEvent(
                filename=filename,
                source_type=source_type,
                status="completed",
                pages=pages_in_file,
                formulas=formulas_in_file
            ))
            yield emit_event(LogEvent(
                message=f"Extracted {pages_in_file} pages, {formulas_in_file} formulas from {filename}",
                level="success"
            ))
            
        except Exception as e:
            yield emit_event(FileProgressEvent(
                filename=filename,
                source_type=source_type,
                status="error"
            ))
            yield emit_event(LogEvent(message=f"Error processing {filename}: {str(e)}", level="error"))
            continue
        
        await asyncio.sleep(0.05)
    
    if not all_markdown_parts:
        yield emit_event(ErrorEvent(message="No content could be extracted from any file"))
        return
    
    merged_text = "\n\n".join(all_markdown_parts)
    yield emit_event(PhaseEvent(agent="vision", status="completed"))
    yield emit_event(LogEvent(
        message=f"Vision complete: {total_pages} pages, {total_formulas} formulas extracted",
        level="success"
    ))
    await asyncio.sleep(0.1)
    
    # ==========================================================================
    # PHASE 2: LOGIC (Embedding/RAG)
    # ==========================================================================
    yield emit_event(PhaseEvent(agent="logic", status="started"))
    yield emit_event(LogEvent(message="Initializing Logic Agent...", level="info"))
    await asyncio.sleep(0.1)
    
    chunks_embedded = 0
    exam_refs = 0
    
    if use_rag:
        yield emit_event(LogEvent(message="Chunking knowledge for vectorization...", level="info"))
        
        chunks = smart_chunk_text(merged_text)
        total_chunks = len(chunks)
        
        yield emit_event(LogEvent(message=f"Created {total_chunks} knowledge chunks", level="info"))
        await asyncio.sleep(0.05)
        
        yield emit_event(LogEvent(message="Vectorizing chunks with embeddings...", level="info"))
        
        # Embed chunks (in batches for progress reporting)
        batch_size = 5
        first_error_logged = False
        for i in range(0, total_chunks, batch_size):
            batch = chunks[i:i+batch_size]
            for chunk in batch:
                try:
                    # We don't store in ChromaDB here since this is for real-time display
                    # The actual storage happens in the ingest endpoint
                    embedding = await asyncio.to_thread(get_embedding, chunk["text"][:500])
                    chunks_embedded += 1
                except Exception as e:
                    # Log the first error so user knows why embedding failed
                    if not first_error_logged:
                        yield emit_event(LogEvent(
                            message=f"Embedding error: {str(e)[:100]}",
                            level="warning"
                        ))
                        first_error_logged = True
            
            yield emit_event(StatUpdateEvent(
                key="chunks_embedded",
                value=chunks_embedded,
                delta=len(batch)
            ))
            await asyncio.sleep(0.02)
        
        # Count exam references
        exam_refs = merged_text.lower().count("exam") + merged_text.lower().count("past paper")
        yield emit_event(StatUpdateEvent(key="exam_refs", value=exam_refs))
    else:
        yield emit_event(LogEvent(message="RAG disabled, skipping vectorization", level="info"))
    
    yield emit_event(PhaseEvent(agent="logic", status="completed"))
    yield emit_event(LogEvent(
        message=f"Logic complete: {chunks_embedded} chunks embedded",
        level="success"
    ))
    await asyncio.sleep(0.1)
    
    # ==========================================================================
    # PHASE 3: LAYOUT (LLM Generation)
    # ==========================================================================
    yield emit_event(PhaseEvent(agent="layout", status="started"))
    yield emit_event(LogEvent(message="Initializing Layout Agent...", level="info"))
    await asyncio.sleep(0.1)
    
    if delta_mode:
        yield emit_event(LogEvent(message="Delta mode: Generating NEW blocks only...", level="info"))
    else:
        yield emit_event(LogEvent(message="Synthesizing knowledge structure...", level="info"))
    
    # Create prompt
    prompt = create_structuring_prompt(merged_text, conciseness_level)
    
    # Add multi-source instruction
    if delta_mode and existing_block_titles:
        # Delta mode: Focus on new content, avoid duplicates
        existing_titles_str = ", ".join(f'"{t}"' for t in existing_block_titles[:20])
        enhanced_prompt = prompt.replace(
            "# Your Task:",
            f"""# Important Context:
This is ADDITIONAL material being added to an existing cheatsheet.
The user already has blocks with these titles: [{existing_titles_str}]

CRITICAL INSTRUCTIONS FOR DELTA MODE:
- Extract ONLY NEW concepts not covered by the existing blocks
- Do NOT generate generic introductions or definitions already covered
- Focus on concepts that COMPLEMENT the existing cheatsheet
- If content overlaps with existing blocks, skip it or provide deeper details
- Content marked [PAST EXAM] should be given HIGH priority

# Your Task:"""
        )
    else:
        enhanced_prompt = prompt.replace(
            "# Your Task:",
            """# Important Context:
This content comes from MULTIPLE sources (slides, exams, notes).
- Content marked [PAST EXAM] should be given HIGH priority - these are frequently tested topics!
- Cross-reference exam questions with course slides to identify key concepts.
- Personal notes may contain student-curated important points.

# Your Task:"""
        )
    
    messages = [
        {
            "role": "system",
            "content": (
                "You are an expert study assistant that creates exam cheatsheets. "
                "You MUST respond with ONLY valid JSON, no other text. "
                "Do NOT include reasoning, thinking, or markdown formatting. "
                "Start directly with { and end with }."
            )
        },
        {
            "role": "user",
            "content": enhanced_prompt
        }
    ]
    
    yield emit_event(LogEvent(message="Calling LLM to structure content...", level="info"))
    
    try:
        llm_client = create_llm_client(
            base_url=api_base_url,
            api_key=api_key,
            model_name=model_name
        )
        
        llm_response = await asyncio.to_thread(
            llm_client.chat_completion_sync,
            messages=messages,
            temperature=0.3,
            max_tokens=8000,
            include_reasoning=False
        )
        
        yield emit_event(LogEvent(message="LLM response received, parsing...", level="info"))
        
    except Exception as e:
        yield emit_event(ErrorEvent(message=f"LLM call failed: {str(e)}"))
        return
    
    # Parse response
    try:
        structured_data = parse_llm_response(llm_response)
    except Exception as e:
        yield emit_event(ErrorEvent(message=f"Failed to parse LLM response: {str(e)}"))
        return
    
    blocks_data = structured_data.get("blocks", [])
    abbreviations = structured_data.get("abbreviations", {})
    
    validated_blocks = validate_and_fix_blocks(blocks_data)
    
    if not validated_blocks:
        yield emit_event(ErrorEvent(message="No valid blocks created from content"))
        return
    
    # Emit block previews
    blocks_generated = 0
    for block in validated_blocks:
        blocks_generated += 1
        yield emit_event(StatUpdateEvent(key="blocks_generated", value=blocks_generated, delta=1))
        yield emit_event(BlockPreviewEvent(
            block_type=block.type,
            title=block.title or f"Block {blocks_generated}",
            priority=block.priority
        ))
        await asyncio.sleep(0.05)
    
    yield emit_event(PhaseEvent(agent="layout", status="completed"))
    yield emit_event(LogEvent(
        message=f"Layout complete: {len(validated_blocks)} blocks generated",
        level="success"
    ))
    
    # ==========================================================================
    # FINAL RESULT
    # ==========================================================================
    if delta_mode:
        # Delta mode: Return only the new blocks
        yield emit_event(LogEvent(message=f"Supply drop complete! {len(validated_blocks)} new blocks ready.", level="success"))
        yield emit_event(DeltaResultEvent(
            new_blocks=[block.model_dump() for block in validated_blocks],
            new_abbreviations=abbreviations
        ))
    else:
        # Full mode: Return complete project
        first_file = all_filenames[0] if all_filenames else "Multi-Source"
        title = first_file.replace('.pdf', '').replace('_', ' ').replace('-', ' ').title()
        
        project = CheatsheetProject(
            title=f"Cheatsheet: {title}",
            config=CheatsheetConfig(
                layout_columns=3,
                font_size="small",
                conciseness_level=conciseness_level
            ),
            blocks=validated_blocks,
            abbreviation_map=abbreviations
        )
        
        yield emit_event(LogEvent(message="Cheatsheet generation complete!", level="success"))
        yield emit_event(ResultEvent(data=project.model_dump()))
