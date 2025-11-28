"""
OCR Service: Paddle OCR Layout Parsing API wrapper
Extracts Markdown text and images from PDF/image files
"""

import base64
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
import os
from typing import Tuple, Dict, Any


def create_session_with_retries() -> requests.Session:
    """Create a requests session with retry logic."""
    session = requests.Session()
    retries = Retry(
        total=3,
        backoff_factor=1,
        status_forcelist=[500, 502, 503, 504]
    )
    session.mount('https://', HTTPAdapter(max_retries=retries))
    session.mount('http://', HTTPAdapter(max_retries=retries))
    return session

PADDLE_API_URL = "https://edl3s6edhcnbufef.aistudio-app.com/layout-parsing"
PADDLE_TOKEN = os.getenv("PADDLE_API_TOKEN")


def parse_file_with_paddle(file_path: str, output_image_dir: str) -> str:
    """
    Parse a file using Paddle OCR Layout Parsing API.
    
    Args:
        file_path: Path to the PDF or image file
        output_image_dir: Directory to save extracted images (formulas/diagrams)
    
    Returns:
        Full Markdown text with page delimiters (<<PAGE_BREAK: N>>)
    
    Raises:
        Exception: If API call fails or file cannot be processed
    """
    token = PADDLE_TOKEN or os.getenv("PADDLE_API_TOKEN")
    if not token:
        raise ValueError("PADDLE_API_TOKEN not configured")
    
    file_type = 0  # PDF
    if not file_path.lower().endswith(".pdf"):
        file_type = 1  # Image
    
    with open(file_path, "rb") as file:
        file_bytes = file.read()
        file_data = base64.b64encode(file_bytes).decode("ascii")
    
    headers = {
        "Authorization": f"token {token}",
        "Content-Type": "application/json"
    }
    payload = {
        "file": file_data,
        "fileType": file_type,
        "useDocOrientationClassify": False,
        "useDocUnwarping": False,
        "useChartRecognition": False,
    }
    
    print(f"📡 Sending {file_path} to Paddle OCR...")
    session = create_session_with_retries()
    response = session.post(PADDLE_API_URL, json=payload, headers=headers, timeout=(30, 300))
    
    if response.status_code != 200:
        raise Exception(f"Paddle OCR Failed: {response.text}")
    
    result = response.json().get("result", {})
    
    full_markdown = ""
    os.makedirs(output_image_dir, exist_ok=True)
    
    if "layoutParsingResults" in result:
        for i, res in enumerate(result["layoutParsingResults"]):
            page_num = i + 1
            page_md = res.get("markdown", {}).get("text", "")
            full_markdown += f"\n\n<<PAGE_BREAK: {page_num}>>\n\n" + page_md
            
            images_map = res.get("markdown", {}).get("images", {})
            images_map.update(res.get("outputImages", {}))
            
            for img_name, img_url in images_map.items():
                try:
                    img_res = requests.get(img_url, timeout=10)
                    if img_res.status_code == 200:
                        base_name = os.path.basename(file_path).replace(".pdf", "")
                        safe_name = f"{base_name}_p{page_num}_{img_name}"
                        if not safe_name.endswith(".jpg"):
                            safe_name += ".jpg"
                        
                        save_path = os.path.join(output_image_dir, safe_name)
                        with open(save_path, "wb") as f:
                            f.write(img_res.content)
                        print(f"✓ Saved image: {safe_name}")
                except Exception as e:
                    print(f"⚠️ Failed to download image {img_name}: {e}")
    
    print(f"✓ Paddle OCR complete: {len(full_markdown)} chars extracted")
    return full_markdown


def parse_bytes_with_paddle_metadata(
    file_bytes: bytes, 
    filename: str, 
    output_image_dir: str
) -> Tuple[str, Dict[str, Any]]:
    """
    Parse file bytes using Paddle OCR and return both markdown and metadata.
    
    Args:
        file_bytes: Raw file content as bytes
        filename: Original filename
        output_image_dir: Directory to save extracted images
    
    Returns:
        Tuple of (markdown_text, metadata_dict)
        metadata_dict contains: pages, formulas, images counts
    """
    token = PADDLE_TOKEN or os.getenv("PADDLE_API_TOKEN")
    if not token:
        raise ValueError("PADDLE_API_TOKEN not configured")
    
    file_type = 0  # PDF
    if not filename.lower().endswith(".pdf"):
        file_type = 1  # Image
    
    file_data = base64.b64encode(file_bytes).decode("ascii")
    
    headers = {
        "Authorization": f"token {token}",
        "Content-Type": "application/json"
    }
    payload = {
        "file": file_data,
        "fileType": file_type,
        "useDocOrientationClassify": False,
        "useDocUnwarping": False,
        "useChartRecognition": False,
    }
    
    print(f"📡 Sending {filename} to Paddle OCR...")
    session = create_session_with_retries()
    response = session.post(PADDLE_API_URL, json=payload, headers=headers, timeout=(30, 300))
    
    if response.status_code != 200:
        raise Exception(f"Paddle OCR Failed: {response.text}")
    
    result = response.json().get("result", {})
    
    full_markdown = ""
    os.makedirs(output_image_dir, exist_ok=True)
    
    # Metadata tracking
    page_count = 0
    formula_count = 0
    image_count = 0
    
    if "layoutParsingResults" in result:
        page_count = len(result["layoutParsingResults"])
        
        for i, res in enumerate(result["layoutParsingResults"]):
            page_num = i + 1
            page_md = res.get("markdown", {}).get("text", "")
            full_markdown += f"\n\n<<PAGE_BREAK: {page_num}>>\n\n" + page_md
            
            # Count formulas (look for LaTeX patterns or formula images)
            formula_count += page_md.count("$")  # LaTeX delimiters
            formula_count += len([k for k in res.get("markdown", {}).get("images", {}).keys() 
                                  if "formula" in k.lower() or "equation" in k.lower()])
            
            images_map = res.get("markdown", {}).get("images", {})
            images_map.update(res.get("outputImages", {}))
            
            base_name = filename.replace(".pdf", "").replace(".PDF", "")
            
            for img_name, img_url in images_map.items():
                try:
                    img_res = requests.get(img_url, timeout=10)
                    if img_res.status_code == 200:
                        safe_name = f"{base_name}_p{page_num}_{img_name}"
                        if not safe_name.endswith(".jpg"):
                            safe_name += ".jpg"
                        
                        save_path = os.path.join(output_image_dir, safe_name)
                        with open(save_path, "wb") as f:
                            f.write(img_res.content)
                        image_count += 1
                        print(f"✓ Saved image: {safe_name}")
                except Exception as e:
                    print(f"⚠️ Failed to download image {img_name}: {e}")
    
    # Normalize formula count (divided by 2 since $ comes in pairs)
    formula_count = formula_count // 2
    
    metadata = {
        "pages": page_count,
        "formulas": formula_count,
        "images": image_count,
        "chars": len(full_markdown)
    }
    
    print(f"✓ Paddle OCR complete: {page_count} pages, {formula_count} formulas, {image_count} images")
    return full_markdown, metadata


def parse_bytes_with_paddle(file_bytes: bytes, filename: str, output_image_dir: str) -> str:
    """
    Parse file bytes directly using Paddle OCR (no file on disk needed).
    
    Args:
        file_bytes: Raw file content as bytes
        filename: Original filename (for naming extracted images)
        output_image_dir: Directory to save extracted images
    
    Returns:
        Full Markdown text with page delimiters
    """
    token = PADDLE_TOKEN or os.getenv("PADDLE_API_TOKEN")
    if not token:
        raise ValueError("PADDLE_API_TOKEN not configured")
    
    file_type = 0  # PDF
    if not filename.lower().endswith(".pdf"):
        file_type = 1  # Image
    
    file_data = base64.b64encode(file_bytes).decode("ascii")
    
    headers = {
        "Authorization": f"token {token}",
        "Content-Type": "application/json"
    }
    payload = {
        "file": file_data,
        "fileType": file_type,
        "useDocOrientationClassify": False,
        "useDocUnwarping": False,
        "useChartRecognition": False,
    }
    
    print(f"📡 Sending {filename} to Paddle OCR...")
    session = create_session_with_retries()
    response = session.post(PADDLE_API_URL, json=payload, headers=headers, timeout=(30, 300))
    
    if response.status_code != 200:
        raise Exception(f"Paddle OCR Failed: {response.text}")
    
    result = response.json().get("result", {})
    
    full_markdown = ""
    os.makedirs(output_image_dir, exist_ok=True)
    
    if "layoutParsingResults" in result:
        for i, res in enumerate(result["layoutParsingResults"]):
            page_num = i + 1
            page_md = res.get("markdown", {}).get("text", "")
            full_markdown += f"\n\n<<PAGE_BREAK: {page_num}>>\n\n" + page_md
            
            images_map = res.get("markdown", {}).get("images", {})
            images_map.update(res.get("outputImages", {}))
            
            base_name = filename.replace(".pdf", "").replace(".PDF", "")
            
            for img_name, img_url in images_map.items():
                try:
                    img_res = requests.get(img_url, timeout=10)
                    if img_res.status_code == 200:
                        safe_name = f"{base_name}_p{page_num}_{img_name}"
                        if not safe_name.endswith(".jpg"):
                            safe_name += ".jpg"
                        
                        save_path = os.path.join(output_image_dir, safe_name)
                        with open(save_path, "wb") as f:
                            f.write(img_res.content)
                        print(f"✓ Saved image: {safe_name}")
                except Exception as e:
                    print(f"⚠️ Failed to download image {img_name}: {e}")
    
    print(f"✓ Paddle OCR complete: {len(full_markdown)} chars extracted")
    return full_markdown
