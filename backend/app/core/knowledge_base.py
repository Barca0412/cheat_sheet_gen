"""
Knowledge Base: ChromaDB-based RAG pipeline for document ingestion and retrieval
"""

import os
import re
from typing import List, Dict, Any, Optional, Literal
import chromadb
from chromadb.config import Settings

from .ocr_service import parse_file_with_paddle, parse_bytes_with_paddle
from .embedding_service import get_embedding

CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", "./chroma_db")
MEDIA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "static", "media")
COLLECTION_NAME = "knowledge_chunks"

_chroma_client = None
_collection = None


def get_chroma_client():
    """Get or create ChromaDB client with persistent storage."""
    global _chroma_client
    if _chroma_client is None:
        persist_dir = CHROMA_PERSIST_DIR or os.getenv("CHROMA_PERSIST_DIR", "./chroma_db")
        os.makedirs(persist_dir, exist_ok=True)
        _chroma_client = chromadb.PersistentClient(path=persist_dir)
        print(f"✓ ChromaDB initialized at {persist_dir}")
    return _chroma_client


def get_collection():
    """Get or create the knowledge chunks collection."""
    global _collection
    if _collection is None:
        client = get_chroma_client()
        _collection = client.get_or_create_collection(
            name=COLLECTION_NAME,
            metadata={"description": "Knowledge chunks from parsed documents"}
        )
        print(f"✓ Collection '{COLLECTION_NAME}' ready with {_collection.count()} documents")
    return _collection


def smart_chunk_text(markdown_text: str, chunk_size: int = 600, overlap: int = 100) -> List[Dict[str, Any]]:
    """
    Split Markdown text into chunks with page number metadata.
    
    Splits by page breaks first, then further splits large pages into smaller chunks.
    
    Args:
        markdown_text: Full Markdown with <<PAGE_BREAK: N>> delimiters
        chunk_size: Target chunk size in characters (500-800 recommended)
        overlap: Character overlap between chunks
    
    Returns:
        List of dicts with 'text' and 'page_number' keys
    """
    chunks = []
    
    page_pattern = r'<<PAGE_BREAK:\s*(\d+)>>'
    page_splits = re.split(page_pattern, markdown_text)
    
    current_page = 1
    i = 0
    while i < len(page_splits):
        part = page_splits[i].strip()
        
        if part.isdigit():
            current_page = int(part)
            i += 1
            continue
        
        if not part:
            i += 1
            continue
        
        if len(part) <= chunk_size:
            if part:
                chunks.append({
                    "text": part,
                    "page_number": current_page
                })
        else:
            sentences = re.split(r'(?<=[.!?])\s+', part)
            current_chunk = ""
            
            for sentence in sentences:
                if len(current_chunk) + len(sentence) <= chunk_size:
                    current_chunk += (" " if current_chunk else "") + sentence
                else:
                    if current_chunk:
                        chunks.append({
                            "text": current_chunk.strip(),
                            "page_number": current_page
                        })
                    if len(sentence) > chunk_size:
                        words = sentence.split()
                        current_chunk = ""
                        for word in words:
                            if len(current_chunk) + len(word) + 1 <= chunk_size:
                                current_chunk += (" " if current_chunk else "") + word
                            else:
                                if current_chunk:
                                    chunks.append({
                                        "text": current_chunk.strip(),
                                        "page_number": current_page
                                    })
                                current_chunk = word
                    else:
                        current_chunk = sentence
            
            if current_chunk:
                chunks.append({
                    "text": current_chunk.strip(),
                    "page_number": current_page
                })
        
        i += 1
    
    return chunks


def ingest_file(
    file_path: str,
    source_type: Literal["exam", "slides", "notes"],
    source_name: Optional[str] = None
) -> Dict[str, Any]:
    """
    Ingest a file into the knowledge base.
    
    1. Parse with Paddle OCR to get Markdown + images
    2. Split into chunks with page metadata
    3. Embed each chunk
    4. Store in ChromaDB
    
    Args:
        file_path: Path to PDF or image file
        source_type: Type of source material
        source_name: Optional custom name (defaults to filename)
    
    Returns:
        Dict with ingestion stats (chunks_added, source_file, etc.)
    """
    os.makedirs(MEDIA_DIR, exist_ok=True)
    
    source_file = source_name or os.path.basename(file_path)
    print(f"📚 Ingesting {source_file} as {source_type}...")
    
    markdown_text = parse_file_with_paddle(file_path, MEDIA_DIR)
    
    chunks = smart_chunk_text(markdown_text)
    print(f"✓ Split into {len(chunks)} chunks")
    
    collection = get_collection()
    
    ids = []
    embeddings = []
    documents = []
    metadatas = []
    
    for i, chunk in enumerate(chunks):
        chunk_id = f"{source_file}_{source_type}_p{chunk['page_number']}_c{i}"
        
        embedding = get_embedding(chunk["text"])
        
        ids.append(chunk_id)
        embeddings.append(embedding)
        documents.append(chunk["text"])
        metadatas.append({
            "source_file": source_file,
            "source_type": source_type,
            "page_number": chunk["page_number"],
            "chunk_index": i
        })
        
        if (i + 1) % 10 == 0:
            print(f"  Embedded {i + 1}/{len(chunks)} chunks...")
    
    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=documents,
        metadatas=metadatas
    )
    
    print(f"✅ Ingested {len(chunks)} chunks from {source_file}")
    
    return {
        "source_file": source_file,
        "source_type": source_type,
        "chunks_added": len(chunks),
        "total_chunks": collection.count()
    }


def ingest_bytes(
    file_bytes: bytes,
    filename: str,
    source_type: Literal["exam", "slides", "notes"]
) -> Dict[str, Any]:
    """
    Ingest file bytes directly into the knowledge base.
    
    Args:
        file_bytes: Raw file content
        filename: Original filename
        source_type: Type of source material
    
    Returns:
        Dict with ingestion stats
    """
    os.makedirs(MEDIA_DIR, exist_ok=True)
    
    print(f"📚 Ingesting {filename} as {source_type}...")
    
    markdown_text = parse_bytes_with_paddle(file_bytes, filename, MEDIA_DIR)
    
    chunks = smart_chunk_text(markdown_text)
    print(f"✓ Split into {len(chunks)} chunks")
    
    collection = get_collection()
    
    ids = []
    embeddings = []
    documents = []
    metadatas = []
    
    for i, chunk in enumerate(chunks):
        chunk_id = f"{filename}_{source_type}_p{chunk['page_number']}_c{i}"
        
        embedding = get_embedding(chunk["text"])
        
        ids.append(chunk_id)
        embeddings.append(embedding)
        documents.append(chunk["text"])
        metadatas.append({
            "source_file": filename,
            "source_type": source_type,
            "page_number": chunk["page_number"],
            "chunk_index": i
        })
        
        if (i + 1) % 10 == 0:
            print(f"  Embedded {i + 1}/{len(chunks)} chunks...")
    
    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=documents,
        metadatas=metadatas
    )
    
    print(f"✅ Ingested {len(chunks)} chunks from {filename}")
    
    return {
        "source_file": filename,
        "source_type": source_type,
        "chunks_added": len(chunks),
        "total_chunks": collection.count()
    }


def query_knowledge_base(
    query: str,
    top_k: int = 5,
    source_type_filter: Optional[str] = None
) -> List[Dict[str, Any]]:
    """
    Query the knowledge base for relevant chunks.
    
    Args:
        query: Search query text
        top_k: Number of results to return
        source_type_filter: Optional filter by source type
    
    Returns:
        List of matching chunks with metadata and distances
    """
    collection = get_collection()
    
    if collection.count() == 0:
        print("⚠️ Knowledge base is empty")
        return []
    
    query_embedding = get_embedding(query)
    
    where_filter = None
    if source_type_filter:
        where_filter = {"source_type": source_type_filter}
    
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        where=where_filter,
        include=["documents", "metadatas", "distances"]
    )
    
    chunks = []
    if results and results["ids"] and results["ids"][0]:
        for i, doc_id in enumerate(results["ids"][0]):
            chunks.append({
                "id": doc_id,
                "text": results["documents"][0][i],
                "metadata": results["metadatas"][0][i],
                "distance": results["distances"][0][i] if results["distances"] else None
            })
    
    return chunks


def get_knowledge_base_stats() -> Dict[str, Any]:
    """Get statistics about the knowledge base."""
    collection = get_collection()
    
    return {
        "total_chunks": collection.count(),
        "collection_name": COLLECTION_NAME,
        "persist_dir": CHROMA_PERSIST_DIR
    }


def clear_knowledge_base() -> Dict[str, Any]:
    """Clear all documents from the knowledge base."""
    global _collection
    client = get_chroma_client()
    
    try:
        client.delete_collection(COLLECTION_NAME)
        _collection = None
        print("✓ Knowledge base cleared")
        return {"status": "cleared", "message": "All documents removed"}
    except Exception as e:
        return {"status": "error", "message": str(e)}
