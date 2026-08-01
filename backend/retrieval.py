"""
Retrieval layer: connects to the already-built ChromaDB collection (owned by Person A),
embeds incoming questions, and returns the top-k most similar chunks with metadata.

Run this file standalone to debug retrieval quality:
    python retrieval.py "What are the AICTE norms for deemed universities?"
"""

import os
import sys
import chromadb
from sentence_transformers import SentenceTransformer
from dotenv import load_dotenv

load_dotenv()

# Project root = one level up from this file's folder (backend/), so paths resolve
# correctly no matter which directory you run uvicorn/python from.
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# --- Config (env-overridable) ---
CHROMA_PATH = os.path.join(PROJECT_ROOT, os.getenv("CHROMA_PATH", "embeddings/vector_store"))
CHROMA_COLLECTION_NAME = os.getenv("CHROMA_COLLECTION_NAME", "hte_documents")
# Must match whatever model Person A used to embed the document chunks.
EMBEDDING_MODEL_NAME = os.getenv("EMBEDDING_MODEL_NAME", "all-MiniLM-L6-v2")

# --- Lazy-loaded singletons so importing this module is cheap ---
_embedding_model = None
_chroma_client = None
_collection = None


def get_embedding_model():
    global _embedding_model
    if _embedding_model is None:
        try:
            _embedding_model = SentenceTransformer(EMBEDDING_MODEL_NAME, local_files_only=True)
        except Exception:
            _embedding_model = SentenceTransformer(EMBEDDING_MODEL_NAME)
    return _embedding_model


def get_collection():
    """
    Connects to the persisted ChromaDB collection that Person A built and populated.
    Assumes data/vector_store/ already exists with the collection loaded — this function
    just connects to it, it does not create or populate any data.
    """
    global _chroma_client, _collection
    if _collection is None:
        _chroma_client = chromadb.PersistentClient(path=CHROMA_PATH)
        try:
            _collection = _chroma_client.get_collection(name=CHROMA_COLLECTION_NAME)
        except Exception as e:
            raise RuntimeError(
                f"Could not find ChromaDB collection '{CHROMA_COLLECTION_NAME}' "
                f"at path '{CHROMA_PATH}'. Has Person A's indexing pipeline run yet? "
                f"Original error: {e}"
            )
    return _collection


def embed_query(question: str):
    """Embeds a single question string into a vector using the shared embedding model."""
    model = get_embedding_model()
    return model.encode(question).tolist()


def retrieve_chunks(question: str, k: int = 4):
    """
    Embeds the question and retrieves the top-k most similar chunks from ChromaDB.

    Returns a list of dicts:
        {"text": str, "doc_name": str, "title": str, "page": int, "score": float}

    "score" is a similarity score in roughly [0, 1] (higher = more similar),
    computed as 1 - cosine_distance. Returns an empty list if the collection has no documents.
    """
    collection = get_collection()

    if collection.count() == 0:
        raise RuntimeError(
            "The ChromaDB collection is empty — no documents have been indexed yet. "
            "Ask Person A to confirm the vector store build has completed."
        )

    query_embedding = embed_query(question)

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=k,
        include=["documents", "metadatas", "distances"],
    )

    chunks = []
    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]
    distances = results.get("distances", [[]])[0]

    for text, meta, distance in zip(documents, metadatas, distances):
        meta = meta or {}
        chunks.append(
            {
                "text": text,
                "doc_name": meta.get("doc_name", meta.get("source", "unknown")),
                "title": meta.get("title", meta.get("doc_name", "Untitled")),
                "page": meta.get("page", meta.get("page_no", None)),
                "score": 1 - distance,
            }
        )

    return chunks


if __name__ == "__main__":
    question = sys.argv[1] if len(sys.argv) > 1 else "What are the UGC norms for deemed universities?"
    print(f"Query: {question}\n")
    try:
        results = retrieve_chunks(question)
        if not results:
            print("No chunks retrieved.")
        for i, chunk in enumerate(results, start=1):
            print(f"--- Chunk {i} (score={chunk['score']:.3f}) ---")
            print(f"doc_name: {chunk['doc_name']} | page: {chunk['page']}")
            print(chunk["text"][:300])
            print()
    except RuntimeError as e:
        print(f"[retrieval error] {e}")