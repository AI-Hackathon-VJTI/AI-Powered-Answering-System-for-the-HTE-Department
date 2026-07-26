"""
Vector DB Retrieval Module - Person B & Person A
Handles ChromaDB query embedding and cosine similarity search.
"""

def retrieve_top_k_chunks(query: str, top_k: int = 3):
    """
    1. Embeds query string using SentenceTransformers (all-MiniLM-L6-v2)
    2. Queries ChromaDB index for top-k similar chunks
    3. Returns list of document metadata & snippets
    """
    # TODO (Person B & A): Implement ChromaDB query logic
    return []
