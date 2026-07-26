"""
Stage 4: Validate the persisted ChromaDB collection by running test queries through it.

Run this BEFORE declaring the pipeline "done" — a broken retrieval step is invisible
until someone actually tests real queries against it.

Run standalone:
    python validate.py
    python validate.py "your custom test question"
"""

import sys
import logging

import chromadb
from sentence_transformers import SentenceTransformer

import config

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("validate")

DEFAULT_TEST_QUERIES = [
    "What are the eligibility criteria for Deemed University status?",
    "What is the minimum attendance required by UGC for university term exams?",
    "What are the AICTE approval requirements for new technical institutions?",
]


def run_validation(queries: list = None, top_k: int = 3):
    """Loads the collection and prints top-k results for each test query with scores."""
    queries = queries or DEFAULT_TEST_QUERIES

    logger.info(f"Connecting to ChromaDB at '{config.CHROMA_PATH}'...")
    client = chromadb.PersistentClient(path=config.CHROMA_PATH)

    try:
        collection = client.get_collection(name=config.COLLECTION_NAME)
    except Exception as e:
        logger.error(
            f"Could not find collection '{config.COLLECTION_NAME}' at '{config.CHROMA_PATH}'. "
            f"Has embed_and_index.py been run yet? Error: {e}"
        )
        return

    count = collection.count()
    if count == 0:
        logger.error("Collection exists but has 0 chunks indexed. Something went wrong upstream.")
        return

    logger.info(f"Collection has {count} chunks indexed. Loading embedding model...")
    model = SentenceTransformer(config.EMBEDDING_MODEL)

    for query in queries:
        print(f"\n{'=' * 70}\nQUERY: {query}\n{'=' * 70}")

        query_embedding = model.encode(query).tolist()
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k,
            include=["documents", "metadatas", "distances"],
        )

        documents = results.get("documents", [[]])[0]
        metadatas = results.get("metadatas", [[]])[0]
        distances = results.get("distances", [[]])[0]

        if not documents:
            print("  No results retrieved.")
            continue

        for i, (doc, meta, dist) in enumerate(zip(documents, metadatas, distances), start=1):
            score = 1 - dist
            print(f"\n  [{i}] score={score:.3f} | doc={meta.get('doc_name')} | page={meta.get('page')}")
            print(f"      {doc[:250].strip()}...")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        run_validation(queries=[" ".join(sys.argv[1:])])
    else:
        run_validation()