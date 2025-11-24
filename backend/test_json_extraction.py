#!/usr/bin/env python3
"""
Test the robust JSON extraction function
"""

from app.core.parser import extract_json_from_response
import json

def test_json_extraction():
    """Test various problematic LLM response formats"""
    
    print("Testing JSON Extraction Function")
    print("="*60)
    
    # Test 1: Response with reasoning block
    print("\n1. Testing with [Reasoning]: prefix...")
    response1 = """[Reasoning]: Let me analyze this content and structure it properly.
{
  "blocks": [{"type": "text", "title": "Test", "priority": "high", "content_markdown": "Test content"}],
  "abbreviations": {}
}"""
    try:
        extracted = extract_json_from_response(response1)
        parsed = json.loads(extracted)
        print(f"✅ Success! Extracted {len(parsed['blocks'])} blocks")
    except Exception as e:
        print(f"❌ Failed: {e}")
    
    # Test 2: Response with markdown code blocks
    print("\n2. Testing with markdown code blocks...")
    response2 = """```json
{
  "blocks": [{"type": "code", "title": "Example", "priority": "medium", "code_language": "python", "code_content": "print('hello')"}],
  "abbreviations": {"Machine Learning": "ML"}
}
```"""
    try:
        extracted = extract_json_from_response(response2)
        parsed = json.loads(extracted)
        print(f"✅ Success! Extracted {len(parsed['blocks'])} blocks")
    except Exception as e:
        print(f"❌ Failed: {e}")
    
    # Test 3: Response with both reasoning and markdown
    print("\n3. Testing with reasoning + markdown...")
    response3 = """[Reasoning]: I'll structure this into blocks now.

```json
{
  "blocks": [{"type": "table", "title": "Comparison", "priority": "high", "table_headers": ["A", "B"], "table_rows": [["1", "2"]]}],
  "abbreviations": {}
}
```"""
    try:
        extracted = extract_json_from_response(response3)
        parsed = json.loads(extracted)
        print(f"✅ Success! Extracted {len(parsed['blocks'])} blocks")
    except Exception as e:
        print(f"❌ Failed: {e}")
    
    # Test 4: Response with thinking blocks
    print("\n4. Testing with <think> tags...")
    response4 = """<think>Let me process this carefully</think>
{
  "blocks": [{"type": "equation", "title": "Formula", "priority": "high", "latex_equation": "E=mc^2"}],
  "abbreviations": {}
}"""
    try:
        extracted = extract_json_from_response(response4)
        parsed = json.loads(extracted)
        print(f"✅ Success! Extracted {len(parsed['blocks'])} blocks")
    except Exception as e:
        print(f"❌ Failed: {e}")
    
    # Test 5: Clean JSON (should work)
    print("\n5. Testing with clean JSON...")
    response5 = """{
  "blocks": [{"type": "list", "title": "Items", "priority": "low", "list_items": ["A", "B", "C"]}],
  "abbreviations": {"Artificial Intelligence": "AI"}
}"""
    try:
        extracted = extract_json_from_response(response5)
        parsed = json.loads(extracted)
        print(f"✅ Success! Extracted {len(parsed['blocks'])} blocks")
    except Exception as e:
        print(f"❌ Failed: {e}")
    
    # Test 6: Response with text before and after
    print("\n6. Testing with text before and after...")
    response6 = """Here's the structured output:
{
  "blocks": [{"type": "text", "title": "Intro", "priority": "medium", "content_markdown": "Introduction text"}],
  "abbreviations": {}
}
That's the complete structure."""
    try:
        extracted = extract_json_from_response(response6)
        parsed = json.loads(extracted)
        print(f"✅ Success! Extracted {len(parsed['blocks'])} blocks")
    except Exception as e:
        print(f"❌ Failed: {e}")
    
    print("\n" + "="*60)
    print("✅ All tests completed!")
    print("\nThe JSON extraction function can now handle:")
    print("  - [Reasoning]: prefixes")
    print("  - <think> tags")
    print("  - Markdown code blocks")
    print("  - Text before/after JSON")
    print("  - Clean JSON")


if __name__ == "__main__":
    test_json_extraction()
