"""
Stage 3: Embed all chunks and upsert them into a persisted ChromaDB collection.

This is the final output the backend team's retrieval.py connects to directly —
the collection name, path, and embedding model here must exactly match what's
configured in the backend's .env.

Run standalone to debug:
    python embed_and_index.py
"""

import os
import json
import logging

import chromadb
from sentence_transformers import SentenceTransformer

import config

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("embed_and_index")


def load_chunks(chunks_file: str = None) -> list:
    """Loads chunk records from the chunks.jsonl file written by chunk.py."""
    chunks_file = chunks_file or config.CHUNKS_FILE
    if not os.path.isfile(chunks_file):
        raise FileNotFoundError(
            f"'{chunks_file}' not found. Run chunk.py first to generate it."
        )

    chunks = []
    with open(chunks_file, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                chunks.append(json.loads(line))

    return chunks


def embed_and_index(chunks: list = None):
    """
    Embeds every chunk's text and upserts it into the ChromaDB collection at
    config.CHROMA_PATH / config.COLLECTION_NAME. Prints a summary at the end.
    """
    if chunks is None:
        chunks = load_chunks()

    if not chunks:
        logger.warning("No chunks to index. Did chunk.py produce any output?")
        return

    logger.info(f"Loading embedding model '{config.EMBEDDING_MODEL}'...")
    model = SentenceTransformer(config.EMBEDDING_MODEL)
    embedding_dim = model.get_sentence_embedding_dimension()

    logger.info(f"Embedding {len(chunks)} chunks...")
    texts = [c["text"] for c in chunks]
    embeddings = model.encode(texts, show_progress_bar=True, batch_size=32).tolist()

    os.makedirs(config.CHROMA_PATH, exist_ok=True)
    client = chromadb.PersistentClient(path=config.CHROMA_PATH)
    try:
        client.delete_collection(name=config.COLLECTION_NAME)
    except Exception:
        pass
    collection = client.get_or_create_collection(
        name=config.COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"}
    )

    ids = [c["chunk_id"] for c in chunks]
    documents = texts
    metadatas = [
        {
            "doc_id": c["doc_id"],
            "doc_name": c["doc_name"],
            "title": c["title"],
            "page": c["page"],
            "source_url": c.get("source_url", ""),
        }
        for c in chunks
    ]

    logger.info(f"Upserting {len(ids)} chunks into collection '{config.COLLECTION_NAME}'...")
    # Chroma upserts in batches to avoid hitting internal batch-size limits on large corpora
    batch_size = 500
    for i in range(0, len(ids), batch_size):
        collection.upsert(
            ids=ids[i:i + batch_size],
            embeddings=embeddings[i:i + batch_size],
            documents=documents[i:i + batch_size],
            metadatas=metadatas[i:i + batch_size],
        )

    num_docs = len({c["doc_id"] for c in chunks})
    logger.info(
        f"\n=== Indexing summary ===\n"
        f"Documents processed: {num_docs}\n"
        f"Chunks indexed: {len(chunks)}\n"
        f"Embedding dimension: {embedding_dim}\n"
        f"Collection: '{config.COLLECTION_NAME}' at '{config.CHROMA_PATH}'\n"
    )


if __name__ == "__main__":
    embed_and_index()