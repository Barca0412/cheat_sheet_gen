"""
Embedding Service: Volcengine Doubao Multimodal Embedding API wrapper
"""

import requests
import os
from typing import List

VOLC_API_URL = "https://ark.cn-beijing.volces.com/api/v3/embeddings/multimodal"
VOLC_API_KEY = os.getenv("VOLC_API_KEY")
VOLC_MODEL = "doubao-embedding-vision-250615"


def get_embedding(text: str) -> List[float]:
    """
    Get embedding vector for text using Volcengine Doubao API.
    
    Args:
        text: Text content to embed
    
    Returns:
        List of floats representing the embedding vector
    
    Raises:
        Exception: If API call fails
    """
    api_key = VOLC_API_KEY or os.getenv("VOLC_API_KEY")
    if not api_key:
        raise ValueError("VOLC_API_KEY not configured")
    
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}"
    }
    payload = {
        "model": VOLC_MODEL,
        "input": [{"type": "text", "text": text}]
    }
    
    response = requests.post(VOLC_API_URL, json=payload, headers=headers, timeout=30)
    
    if response.status_code != 200:
        raise Exception(f"Embedding API error (status={response.status_code}): {response.text[:200]}")
    
    try:
        result = response.json()
        # Check if API returned an error code
        if "code" in result and result["code"] != 0:
            raise Exception(f"Embedding API error code: {result.get('code')}, message: {result.get('message', 'unknown')}")
        return result["data"][0]["embedding"]
    except KeyError as e:
        raise Exception(f"Unexpected API response format, missing key: {e}, response: {response.text[:200]}")
    except IndexError:
        raise Exception(f"Empty data in API response: {response.text[:200]}")


def get_embeddings_batch(texts: List[str]) -> List[List[float]]:
    """
    Get embeddings for multiple texts in batch.
    
    Args:
        texts: List of text content to embed
    
    Returns:
        List of embedding vectors
    """
    api_key = VOLC_API_KEY or os.getenv("VOLC_API_KEY")
    if not api_key:
        raise ValueError("VOLC_API_KEY not configured")
    
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}"
    }
    
    embeddings = []
    for text in texts:
        payload = {
            "model": VOLC_MODEL,
            "input": [{"type": "text", "text": text}]
        }
        
        response = requests.post(VOLC_API_URL, json=payload, headers=headers, timeout=30)
        
        if response.status_code != 200:
            raise Exception(f"Embedding Error for text '{text[:50]}...': {response.text}")
        
        embeddings.append(response.json()["data"][0]["embedding"])
    
    return embeddings
