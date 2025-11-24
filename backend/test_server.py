#!/usr/bin/env python3
"""
Quick test script to verify the backend setup
Run: python3 test_server.py
"""

import sys
from app.models import CheatsheetProject, ContentBlock, CheatsheetConfig
from app.core.llm import DoubaoClient

def test_models():
    """Test Pydantic models"""
    print("Testing Pydantic models...")
    
    project = CheatsheetProject(
        title="Test Cheatsheet",
        config=CheatsheetConfig(
            layout_columns=3,
            font_size="small",
            conciseness_level="telegraphic"
        ),
        blocks=[
            ContentBlock(
                type="text",
                title="Introduction",
                content_markdown="This is a **test** block"
            ),
            ContentBlock(
                type="code",
                title="Python Example",
                code_language="python",
                code_content="def hello():\n    print('Hello World')"
            ),
            ContentBlock(
                type="table",
                title="Comparison Table",
                table_headers=["Feature", "Option A", "Option B"],
                table_rows=[
                    ["Speed", "Fast", "Slow"],
                    ["Cost", "Low", "High"]
                ]
            )
        ]
    )
    
    # Test serialization
    json_data = project.model_dump_json(indent=2)
    print(f"✓ Created CheatsheetProject with {len(project.blocks)} blocks")
    print(f"✓ JSON serialization successful ({len(json_data)} bytes)")
    return True


def test_llm_client():
    """Test LLM client initialization"""
    print("\nTesting LLM client...")
    try:
        client = DoubaoClient()
        print(f"✓ DoubaoClient initialized")
        print(f"  - Model: {client.model_name}")
        print(f"  - Base URL: {client.base_url}")
        print(f"  - API Key configured: {'Yes' if client.api_key else 'No'}")
        return True
    except Exception as e:
        print(f"✗ LLM client error: {e}")
        return False


def test_imports():
    """Test all critical imports"""
    print("\nTesting imports...")
    try:
        from app.main import app
        print("✓ FastAPI app imported")
        
        from fastapi.testclient import TestClient
        client = TestClient(app)
        
        # Test health endpoint
        response = client.get("/health")
        print(f"✓ Health endpoint: {response.status_code}")
        print(f"  Response: {response.json()}")
        
        return True
    except Exception as e:
        print(f"✗ Import error: {e}")
        return False


if __name__ == "__main__":
    print("=" * 60)
    print("Backend Setup Test - Step 1 MVP")
    print("=" * 60)
    
    results = []
    results.append(("Models", test_models()))
    results.append(("LLM Client", test_llm_client()))
    results.append(("Imports", test_imports()))
    
    print("\n" + "=" * 60)
    print("Test Results:")
    for name, passed in results:
        status = "✓ PASS" if passed else "✗ FAIL"
        print(f"  {status}: {name}")
    
    all_passed = all(r[1] for r in results)
    print("=" * 60)
    
    if all_passed:
        print("✓ All tests passed! Backend setup is complete.")
        print("\nTo start the server, run:")
        print("  cd backend && python3 -m uvicorn app.main:app --reload")
        sys.exit(0)
    else:
        print("✗ Some tests failed. Check the output above.")
        sys.exit(1)
