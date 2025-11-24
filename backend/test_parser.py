#!/usr/bin/env python3
"""
Test script for PDF parsing and LLM integration
Run: python3 test_parser.py
"""

import asyncio
import sys
from pathlib import Path

# Test imports
try:
    from app.core.parser import extract_pdf_text, parse_pdf_to_cheatsheet
    from app.core.llm import doubao_client
    print("✓ All imports successful")
except ImportError as e:
    print(f"✗ Import error: {e}")
    sys.exit(1)


async def test_parser_with_sample():
    """Test parser with a simple sample PDF"""
    print("\n" + "="*60)
    print("Testing PDF Parser + LLM Integration")
    print("="*60)
    
    # Create a simple test PDF
    print("\n📄 Creating test PDF...")
    try:
        import fitz  # PyMuPDF
        
        doc = fitz.open()
        page = doc.new_page(width=595, height=842)  # A4 size
        
        # Add test content
        text_content = """
Computer Networks - Study Guide

TCP vs UDP
TCP (Transmission Control Protocol) is connection-oriented and provides reliable data transfer.
UDP (User Datagram Protocol) is connectionless and provides best-effort delivery.

Python Socket Example:
import socket
s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
s.bind(('localhost', 8080))
s.listen(5)

OSI Model Layers:
1. Physical Layer - Hardware transmission
2. Data Link Layer - MAC addressing
3. Network Layer - IP routing
4. Transport Layer - TCP/UDP
5. Session Layer - Connection management
6. Presentation Layer - Data formatting
7. Application Layer - User applications

Mathematical Formula:
Bandwidth-Delay Product (BDP) = Bandwidth × Round-Trip Time
Used to calculate optimal TCP window size.
"""
        
        # Insert text
        page.insert_text((50, 50), text_content, fontsize=11)
        
        # Save to bytes
        pdf_bytes = doc.tobytes()
        doc.close()
        
        print("✓ Test PDF created")
        
    except Exception as e:
        print(f"✗ Failed to create test PDF: {e}")
        return False
    
    # Test text extraction
    print("\n🔍 Testing text extraction...")
    try:
        extracted_text = extract_pdf_text(pdf_bytes)
        print(f"✓ Extracted {len(extracted_text)} characters")
        print(f"  Preview: {extracted_text[:100]}...")
    except Exception as e:
        print(f"✗ Text extraction failed: {e}")
        return False
    
    # Test LLM connection
    print("\n🤖 Testing LLM connection...")
    try:
        test_response = doubao_client.chat_completion_sync(
            messages=[
                {"role": "user", "content": "Say 'OK' if you receive this."}
            ],
            temperature=0.3,
            max_tokens=10
        )
        print(f"✓ LLM response: {test_response[:50]}")
    except Exception as e:
        print(f"✗ LLM connection failed: {e}")
        print("  Note: Make sure ARK_API_KEY is set in .env")
        return False
    
    # Test full parsing pipeline
    print("\n🔄 Testing full parsing pipeline...")
    print("  (This will call the LLM API - may take 10-30 seconds)")
    try:
        project = await parse_pdf_to_cheatsheet(
            pdf_bytes=pdf_bytes,
            filename="test_networks.pdf",
            conciseness_level="telegraphic"
        )
        
        print(f"\n✓ CheatsheetProject created successfully!")
        print(f"  Title: {project.title}")
        print(f"  Blocks: {len(project.blocks)}")
        print(f"  Abbreviations: {len(project.abbreviation_map)}")
        
        # Show block summary
        print("\n  Block Summary:")
        for idx, block in enumerate(project.blocks, 1):
            print(f"    {idx}. [{block.type}] {block.title} (priority: {block.priority})")
        
        # Show abbreviations
        if project.abbreviation_map:
            print("\n  Abbreviations:")
            for full, abbr in project.abbreviation_map.items():
                print(f"    {abbr} = {full}")
        
        return True
        
    except Exception as e:
        print(f"✗ Parsing pipeline failed: {e}")
        import traceback
        traceback.print_exc()
        return False


async def main():
    """Run all tests"""
    print("="*60)
    print("Backend Parser Test - Phase 2")
    print("="*60)
    
    success = await test_parser_with_sample()
    
    print("\n" + "="*60)
    if success:
        print("✅ All tests passed!")
        print("\nThe backend is ready for Phase 3: Frontend Integration")
        sys.exit(0)
    else:
        print("❌ Some tests failed. Check the output above.")
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
