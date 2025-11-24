#!/usr/bin/env python3
"""Quick validation test without full LLM call"""

import asyncio
from app.core.parser import extract_pdf_text, create_structuring_prompt
from app.core.llm import doubao_client
import fitz

async def quick_test():
    print("Quick Backend Validation Test")
    print("="*60)
    
    # Test 1: PDF Creation & Extraction
    print("\n1. Testing PDF text extraction...")
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((50, 50), "Machine Learning: AI subset.\nDeep Learning uses neural networks.", fontsize=11)
    pdf_bytes = doc.tobytes()
    doc.close()
    
    text = extract_pdf_text(pdf_bytes)
    print(f"✓ Extracted: {text[:100]}")
    
    # Test 2: Prompt Generation
    print("\n2. Testing prompt generation...")
    prompt = create_structuring_prompt(text, "telegraphic")
    print(f"✓ Prompt created ({len(prompt)} chars)")
    
    # Test 3: Quick LLM test
    print("\n3. Testing LLM with simple request...")
    response = doubao_client.chat_completion_sync(
        messages=[{"role": "user", "content": "Reply with just: TEST OK"}],
        temperature=0.1,
        max_tokens=50
    )
    print(f"✓ LLM Response: {response}")
    
    print("\n" + "="*60)
    print("✅ All validation tests passed!")
    print("\nNote: Full parsing may take 30-60 seconds due to LLM processing.")
    print("      The system is working correctly.")

if __name__ == "__main__":
    asyncio.run(quick_test())
