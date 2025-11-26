"""
PDF Parser: Extract text from PDF and structure it into Knowledge Blocks using LLM
"""

import fitz  # PyMuPDF
import json
import re
from typing import List, Dict, Any, Optional
from ..models import CheatsheetProject, ContentBlock, CheatsheetConfig
from .llm import create_llm_client


def extract_pdf_text(pdf_bytes: bytes) -> str:
    """
    Extract all text content from PDF using PyMuPDF
    
    Args:
        pdf_bytes: PDF file content as bytes
        
    Returns:
        Extracted text as a single string
    """
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    
    text_parts = []
    for page_num, page in enumerate(doc, start=1):
        # Extract text with layout preservation
        text = page.get_text("text")
        if text.strip():
            text_parts.append(f"--- Page {page_num} ---\n{text}")
    
    doc.close()
    return "\n\n".join(text_parts)


def create_structuring_prompt(text: str, conciseness_level: str = "telegraphic") -> str:
    """
    Create the LLM prompt for structuring PDF content into Knowledge Blocks
    
    Args:
        text: Extracted PDF text
        conciseness_level: 'verbose' or 'telegraphic'
        
    Returns:
        Formatted prompt string
    """
    conciseness_instruction = {
        "verbose": "Preserve most details, use complete sentences.",
        "telegraphic": "EXTREME compression. Use abbreviations, bullet points, minimal words. Target: 50% size reduction."
    }[conciseness_level]
    
    prompt = f"""You are an expert at creating high-density exam cheatsheets. Your task is to analyze the following study material and structure it into discrete "Knowledge Blocks" optimized for printing on A4 paper.

# Content to Analyze:
{text}

# Your Task:
Convert this content into a JSON array of Knowledge Blocks. Each block should be ONE of these types:

1. **text**: General explanatory content, definitions, concepts
2. **code**: Code snippets (≥3 lines). Preserve syntax exactly.
3. **table**: Comparison data, feature lists (use when you see "vs", comparisons, or lists of features)
4. **equation**: Mathematical formulas, algorithms in mathematical notation
5. **list**: Enumerated items, steps, bullet points (use for sequential or categorical info)

# Critical Rules:
- **Conciseness**: {conciseness_instruction}
- **Block Detection**:
  - If you see code (Python, Java, C++, etc.) ≥3 lines → type="code"
  - If content compares concepts (e.g., "TCP vs UDP") → type="table"
  - If mathematical notation or formulas → type="equation"
  - If steps/procedures/bullet points → type="list"
  - Otherwise → type="text"
- **Priority Assignment**:
  - "high": Core concepts, frequently tested, essential definitions
  - "medium": Supporting details, examples
  - "low": Supplementary info, background context
- **Title**: Each block needs a concise, descriptive title (max 5 words)
- **Abbreviations**: Track common abbreviations (e.g., "Machine Learning" → "ML")

# Output Format (STRICT JSON):
{{
  "blocks": [
    {{
      "type": "text",
      "title": "What is ML?",
      "priority": "high",
      "content_markdown": "**Machine Learning (ML)**: Subset of AI enabling systems to learn from data without explicit programming."
    }},
    {{
      "type": "code",
      "title": "Socket Binding Example",
      "priority": "medium",
      "code_language": "python",
      "code_content": "import socket\\ns = socket.socket()\\ns.bind(('localhost', 8080))"
    }},
    {{
      "type": "table",
      "title": "TCP vs UDP",
      "priority": "high",
      "table_headers": ["Feature", "TCP", "UDP"],
      "table_rows": [
        ["Connection", "Connection-oriented", "Connectionless"],
        ["Reliability", "Guaranteed", "Best effort"]
      ]
    }},
    {{
      "type": "equation",
      "title": "Gradient Descent",
      "priority": "medium",
      "latex_equation": "\\\\theta_{{t+1}} = \\\\theta_t - \\\\alpha \\\\nabla J(\\\\theta_t)"
    }},
    {{
      "type": "list",
      "title": "OSI Layers",
      "priority": "medium",
      "list_items": ["7. Application (HTTP, FTP)", "6. Presentation", "5. Session", "4. Transport (TCP/UDP)"]
    }}
  ],
  "abbreviations": {{
    "Machine Learning": "ML",
    "Artificial Intelligence": "AI",
    "Transmission Control Protocol": "TCP"
  }}
}}

# CRITICAL INSTRUCTIONS:
- Return ONLY valid JSON starting with {{ and ending with }}
- DO NOT include any reasoning, thinking, or explanations
- DO NOT use markdown code blocks like ```json
- DO NOT prefix with [Reasoning]: or any other text
- Your response must START with {{ and END with }}
- Ensure all JSON strings are properly escaped
- Each block must have: type, title, priority
- Focus on exam-relevant content, skip fluff

OUTPUT FORMAT: Raw JSON object only, nothing else.

Now, structure the content:"""
    
    return prompt


def extract_json_from_response(raw_response: str) -> str:
    """
    Robust JSON extractor that handles reasoning blocks and other unwanted text.
    
    This function removes:
    - Reasoning blocks: [Reasoning]: ... or [reasoning]: ...
    - Thinking blocks: <think>...</think>
    - Markdown code blocks: ```json ... ```
    - Any text before the first { and after the last }
    
    Args:
        raw_response: Raw LLM response text
        
    Returns:
        Cleaned JSON string
        
    Raises:
        ValueError: If no valid JSON object is found
    """
    # Remove reasoning blocks (case-insensitive)
    # Pattern: [Reasoning]: ... until we hit a {
    cleaned = re.sub(
        r'\[reasoning\]:.*?(?=\{)',
        '',
        raw_response,
        flags=re.IGNORECASE | re.DOTALL
    )
    
    # Remove thinking/thought blocks
    cleaned = re.sub(r'<think>.*?</think>', '', cleaned, flags=re.DOTALL)
    cleaned = re.sub(r'<thought>.*?</thought>', '', cleaned, flags=re.DOTALL)
    
    # Remove markdown code blocks
    cleaned = re.sub(r'^```json\s*', '', cleaned.strip(), flags=re.MULTILINE)
    cleaned = re.sub(r'^```\s*', '', cleaned, flags=re.MULTILINE)
    cleaned = re.sub(r'\s*```$', '', cleaned.strip())
    
    # Find the first { and last }
    first_brace = cleaned.find('{')
    last_brace = cleaned.rfind('}')
    
    if first_brace == -1 or last_brace == -1 or first_brace >= last_brace:
        raise ValueError("No valid JSON object found in response")
    
    # Extract only the JSON part
    json_str = cleaned[first_brace:last_brace + 1]
    
    return json_str


def parse_llm_response(llm_response: str) -> Dict[str, Any]:
    """
    Parse LLM response and extract structured data with robust error handling.
    
    Args:
        llm_response: Raw LLM response text
        
    Returns:
        Parsed JSON dict with blocks and abbreviations
        
    Raises:
        ValueError: If parsing fails with detailed error information
    """
    try:
        # First, extract clean JSON from the response
        json_str = extract_json_from_response(llm_response)
        
        # Try to parse the JSON
        data = json.loads(json_str)
        return data
        
    except json.JSONDecodeError as e:
        # Print detailed error information for debugging
        print("\n" + "="*60)
        print("❌ JSON PARSING ERROR")
        print("="*60)
        print(f"Error: {e}")
        print(f"Error at position: line {e.lineno}, column {e.colno}")
        print("\nRaw LLM Response (first 500 chars):")
        print("-" * 60)
        print(llm_response[:500])
        print("-" * 60)
        
        if len(llm_response) > 500:
            print(f"\n... (truncated, total length: {len(llm_response)} chars)")
        
        print("\nAttempted JSON extraction (first 300 chars):")
        print("-" * 60)
        try:
            json_str = extract_json_from_response(llm_response)
            print(json_str[:300])
        except Exception as extract_error:
            print(f"Failed to extract: {extract_error}")
        print("-" * 60)
        print("="*60 + "\n")
        
        raise ValueError(
            f"Failed to parse LLM response as JSON: {e}\n"
            f"Check the console for detailed output.\n"
            f"First 200 chars of raw response: {llm_response[:200]}"
        )
    
    except Exception as e:
        print(f"\n❌ Unexpected error in parse_llm_response: {e}")
        print(f"Raw response (first 300 chars): {llm_response[:300]}")
        raise ValueError(f"Unexpected error parsing LLM response: {e}")


def validate_and_fix_blocks(blocks_data: List[Dict[str, Any]]) -> List[ContentBlock]:
    """
    Validate and convert raw block data into ContentBlock models
    
    Args:
        blocks_data: List of raw block dictionaries from LLM
        
    Returns:
        List of validated ContentBlock instances
    """
    validated_blocks = []
    
    for idx, block_data in enumerate(blocks_data):
        try:
            # Ensure required fields
            if "type" not in block_data:
                print(f"Warning: Block {idx} missing 'type', skipping")
                continue
            
            # Set defaults
            block_data.setdefault("priority", "medium")
            block_data.setdefault("title", f"Block {idx + 1}")
            
            # Type-specific validation
            block_type = block_data["type"]
            
            if block_type == "code":
                if not block_data.get("code_content"):
                    print(f"Warning: Code block {idx} missing code_content, skipping")
                    continue
                block_data.setdefault("code_language", "text")
            
            elif block_type == "table":
                if not block_data.get("table_headers") or not block_data.get("table_rows"):
                    print(f"Warning: Table block {idx} missing headers/rows, skipping")
                    continue
            
            elif block_type == "equation":
                if not block_data.get("latex_equation"):
                    print(f"Warning: Equation block {idx} missing latex_equation, skipping")
                    continue
            
            elif block_type == "list":
                if not block_data.get("list_items"):
                    print(f"Warning: List block {idx} missing list_items, skipping")
                    continue
            
            elif block_type == "text":
                if not block_data.get("content_markdown"):
                    print(f"Warning: Text block {idx} missing content_markdown, skipping")
                    continue
            
            # Create ContentBlock instance
            block = ContentBlock(**block_data)
            validated_blocks.append(block)
            
        except Exception as e:
            print(f"Warning: Failed to validate block {idx}: {e}")
            continue
    
    return validated_blocks


async def parse_pdf_to_cheatsheet(
    pdf_bytes: bytes,
    filename: str,
    conciseness_level: str = "telegraphic"
) -> CheatsheetProject:
    """
    Main parsing pipeline: PDF → Text → LLM Structuring → CheatsheetProject
    
    Args:
        pdf_bytes: PDF file content
        filename: Original filename (for title generation)
        conciseness_level: 'verbose' or 'telegraphic'
        
    Returns:
        Complete CheatsheetProject with structured blocks
    """
    # Step 1: Extract text from PDF
    print(f"📄 Extracting text from {filename}...")
    extracted_text = extract_pdf_text(pdf_bytes)
    
    if not extracted_text.strip():
        raise ValueError("No text could be extracted from the PDF")
    
    print(f"✓ Extracted {len(extracted_text)} characters")
    
    # Step 2: Create LLM prompt
    prompt = create_structuring_prompt(extracted_text, conciseness_level)
    
    # Step 3: Call LLM to structure content
    print("🤖 Calling LLM to structure content...")
    messages = [
        {
            "role": "system",
            "content": (
                "You are an expert at creating concise, high-density exam cheatsheets. "
                "CRITICAL: You MUST respond with ONLY raw JSON, nothing else. "
                "Do NOT include reasoning, thinking, explanations, or markdown formatting. "
                "Do NOT wrap the JSON in code blocks (```). "
                "Do NOT prefix with [Reasoning]: or any other text. "
                "Start your response directly with { and end with }. "
                "Your entire response must be valid, parseable JSON."
            )
        },
        {
            "role": "user",
            "content": prompt
        }
    ]
    
    try:
        llm_response = doubao_client.chat_completion_sync(
            messages=messages,
            temperature=0.3,  # Lower temperature for more consistent formatting
            max_tokens=8000,
            include_reasoning=False  # Don't include reasoning for JSON output
        )
    except Exception as e:
        raise ValueError(f"LLM API call failed: {e}")
    
    print("✓ LLM response received")
    
    # Step 4: Parse LLM response
    print("📋 Parsing structured data...")
    try:
        structured_data = parse_llm_response(llm_response)
    except Exception as e:
        raise ValueError(f"Failed to parse LLM response: {e}\n\nRaw response:\n{llm_response[:500]}")
    
    # Step 5: Validate and create blocks
    blocks_data = structured_data.get("blocks", [])
    abbreviations = structured_data.get("abbreviations", {})
    
    validated_blocks = validate_and_fix_blocks(blocks_data)
    
    if not validated_blocks:
        raise ValueError("No valid blocks were created from the content")
    
    print(f"✓ Created {len(validated_blocks)} knowledge blocks")
    
    # Step 6: Create CheatsheetProject
    title = filename.replace('.pdf', '').replace('_', ' ').replace('-', ' ').title()
    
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
    
    print(f"✅ Cheatsheet project created: {len(project.blocks)} blocks, {len(project.abbreviation_map)} abbreviations")
    
    return project


async def parse_multi_pdfs_to_cheatsheet(
    slides: List[tuple],  # List of (filename, bytes)
    exams: List[tuple],
    notes: List[tuple],
    conciseness_level: str = "telegraphic",
    api_base_url: Optional[str] = None,
    api_key: Optional[str] = None,
    model_name: Optional[str] = None
) -> CheatsheetProject:
    """
    Parse multiple categorized PDFs into a single CheatsheetProject.
    
    Exam papers get [EXAM] prefix to signal higher priority to LLM.
    All text is merged before LLM processing.
    
    Args:
        slides: List of (filename, bytes) for course slides
        exams: List of (filename, bytes) for past exams
        notes: List of (filename, bytes) for personal notes
        conciseness_level: 'verbose' or 'telegraphic'
        api_base_url: Optional custom API base URL
        api_key: Optional custom API key
        model_name: Optional custom model name
    """
    all_text_parts = []
    all_filenames = []
    
    # Process slides
    for filename, pdf_bytes in slides:
        all_filenames.append(filename)
        print(f"📄 Extracting text from [SLIDES] {filename}...")
        text = extract_pdf_text(pdf_bytes)
        if text.strip():
            all_text_parts.append(f"\n=== [SOURCE: Course Slides - {filename}] ===\n{text}")
    
    # Process exams (marked for high priority)
    for filename, pdf_bytes in exams:
        all_filenames.append(filename)
        print(f"📄 Extracting text from [EXAM] {filename}...")
        text = extract_pdf_text(pdf_bytes)
        if text.strip():
            all_text_parts.append(f"\n=== [SOURCE: PAST EXAM - HIGH PRIORITY - {filename}] ===\n{text}")
    
    # Process notes
    for filename, pdf_bytes in notes:
        all_filenames.append(filename)
        print(f"📄 Extracting text from [NOTES] {filename}...")
        text = extract_pdf_text(pdf_bytes)
        if text.strip():
            all_text_parts.append(f"\n=== [SOURCE: Personal Notes - {filename}] ===\n{text}")
    
    if not all_text_parts:
        raise ValueError("No text could be extracted from any of the uploaded files")
    
    merged_text = "\n\n".join(all_text_parts)
    total_chars = len(merged_text)
    print(f"✓ Merged {len(all_filenames)} files, {total_chars} total characters")
    
    # Create enhanced prompt for multi-source
    prompt = create_structuring_prompt(merged_text, conciseness_level)
    
    # Add multi-source instruction
    enhanced_prompt = prompt.replace(
        "# Your Task:",
        """# Important Context:
This content comes from MULTIPLE sources (slides, exams, notes).
- Content marked [PAST EXAM] should be given HIGH priority - these are frequently tested topics!
- Cross-reference exam questions with course slides to identify key concepts.
- Personal notes may contain student-curated important points.

# Your Task:"""
    )
    
    # Call LLM
    print("🤖 Calling LLM to structure content...")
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
    
    try:
        # Create LLM client with provided settings
        llm_client = create_llm_client(
            base_url=api_base_url,
            api_key=api_key,
            model_name=model_name
        )
        llm_response = llm_client.chat_completion_sync(
            messages=messages,
            temperature=0.3,
            max_tokens=8000,
            include_reasoning=False
        )
    except Exception as e:
        raise ValueError(f"LLM API call failed: {e}")
    
    print("✓ LLM response received")
    
    # Parse response
    print("📋 Parsing structured data...")
    try:
        structured_data = parse_llm_response(llm_response)
    except Exception as e:
        raise ValueError(f"Failed to parse LLM response: {e}")
    
    blocks_data = structured_data.get("blocks", [])
    abbreviations = structured_data.get("abbreviations", {})
    validated_blocks = validate_and_fix_blocks(blocks_data)
    
    if not validated_blocks:
        raise ValueError("No valid blocks were created from the content")
    
    print(f"✓ Created {len(validated_blocks)} knowledge blocks")
    
    # Generate title from first filename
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
    
    print(f"✅ Multi-source cheatsheet created: {len(project.blocks)} blocks from {len(all_filenames)} files")
    
    return project
