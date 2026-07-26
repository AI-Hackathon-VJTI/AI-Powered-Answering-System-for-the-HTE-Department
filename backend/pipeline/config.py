"""
Shared constants for the data pipeline (extract -> chunk -> embed_and_index -> validate).

CRITICAL: EMBEDDING_MODEL and COLLECTION_NAME here must exactly match what the backend's
retrieval.py uses at query time, or retrieval will silently return garbage (mismatched
embedding models produce vectors that aren't comparable) or fail outright (wrong collection
name/path).

Backend team (Person B): make sure your .env has these EXACT values:
    CHROMA_PATH=embeddings/vector_store
    CHROMA_COLLECTION_NAME=hte_documents
    EMBEDDING_MODEL_NAME=all-MiniLM-L6-v2
"""

import os
from dotenv import load_dotenv

load_dotenv()

# Project root = two levels up from this file's folder (backend/pipeline/), since this
# folder now lives nested inside backend/. Paths resolve correctly no matter which
# directory you run these scripts from.
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def _root_path(env_var: str, default: str) -> str:
    return os.path.join(PROJECT_ROOT, os.getenv(env_var, default))


# --- Paths (match the project's folder structure diagram) ---
RAW_PDFS_DIR = _root_path("RAW_PDFS_DIR", "data/raw_pdfs")
PROCESSED_DIR = _root_path("PROCESSED_DIR", "data/processed")
CHUNKS_DIR = _root_path("CHUNKS_DIR", "data/chunks")
CHUNKS_FILE = os.path.join(CHUNKS_DIR, "chunks.jsonl")
METADATA_CSV = _root_path("METADATA_CSV", "data/metadata.csv")

# ChromaDB persisted index — this is the folder the backend's retrieval.py points to.
CHROMA_PATH = _root_path("CHROMA_PATH", "embeddings/vector_store")
COLLECTION_NAME = os.getenv("COLLECTION_NAME", "hte_documents")

# --- Embedding model ---
# MUST match EMBEDDING_MODEL_NAME in the backend's retrieval.py exactly.
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")

# --- Chunking ---
# Expressed in characters here (simple sliding-window, no tokenizer dependency).
# ~300-500 tokens ≈ ~1200-2000 characters for typical English regulatory text.
CHUNK_SIZE = int(os.getenv("CHUNK_SIZE", "1500"))       # target chunk size in characters
CHUNK_OVERLAP = int(os.getenv("CHUNK_OVERLAP", "200"))  # ~50 tokens of overlap in characters