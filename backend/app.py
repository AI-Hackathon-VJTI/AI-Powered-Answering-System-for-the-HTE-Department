"""
FastAPI entrypoint for the HTE RAG Q&A backend.

Run with:
    uvicorn app:app --reload --port 8000
"""

import os
import time
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List, Optional
from dotenv import load_dotenv

load_dotenv()

# --- Config (env-overridable) ---
TOP_K = int(os.getenv("TOP_K", "4"))

# ChromaDB's default distance metric is cosine *distance* (0 = identical, higher = less similar).
# SIMILARITY_THRESHOLD here is expressed as a similarity score (1 - distance), so higher = stricter.
# Tune this during testing: start around 0.3-0.4 and adjust based on real query results.
SIMILARITY_THRESHOLD = float(os.getenv("SIMILARITY_THRESHOLD", "0.35"))

NOT_FOUND_ANSWER = (
    "I don't have enough information in the provided documents to answer this question."
)

ALLOWED_ORIGINS = [
    "http://localhost:5173",  # Vite dev server
    "http://127.0.0.1:5173",  # Vite dev server local IP
    # "https://your-deployed-frontend.vercel.app",  # placeholder: add deployed frontend URL here
]

# --- Logging setup ---
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("hte-rag-backend")

app = FastAPI(title="HTE RAG Q&A Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Request / Response schemas (must match the agreed API contract) ---
class AskRequest(BaseModel):
    question: str
    top_k: Optional[int] = None


class Source(BaseModel):
    title: str
    doc_name: str
    page: Optional[int] = None
    snippet: str


class AskResponse(BaseModel):
    answer: str
    sources: List[Source]
    found_answer: bool


@app.get("/")
def read_root():
    return {
        "message": "HTE RAG API Backend is running successfully.",
        "docs_url": "/docs",
        "health_url": "/health"
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/documents")
def list_documents():
    try:
        from retrieval import get_collection
        collection = get_collection()
        res = collection.get()
        metadatas = res.get("metadatas", [])
        
        doc_counts = {}
        for meta in metadatas:
            if not meta:
                continue
            doc_name = meta.get("doc_name") or meta.get("source") or "unknown"
            doc_counts[doc_name] = doc_counts.get(doc_name, 0) + 1
            
        docs_list = []
        for doc_name, count in doc_counts.items():
            category = "Official Circular"
            if "AICTE" in doc_name.upper() or "APPROVAL" in doc_name.upper():
                category = "AICTE Guidelines"
            elif "UGC" in doc_name.upper() or "DEEMED" in doc_name.upper() or "DRAFT" in doc_name.upper():
                category = "UGC Regulations"
            elif "NORMS" in doc_name.upper():
                category = "Regulatory Norms"
            
            docs_list.append({
                "id": doc_name,
                "name": doc_name,
                "category": category,
                "totalChunks": count,
                "status": "Indexed"
            })
        return {"documents": docs_list}
    except Exception as e:
        logger.error(f"Error listing documents: {e}")
        return JSONResponse(
            status_code=500,
            content={"error": f"Failed to list documents: {str(e)}"}
        )


@app.post("/ask", response_model=AskResponse)
def ask(request: AskRequest):
    start_time = time.time()
    question = request.question.strip()

    if not question:
        return JSONResponse(
            status_code=400,
            content={"error": "The 'question' field cannot be empty."},
        )

    # 1 & 2. Embed the question and retrieve top-k chunks
    try:
        # Import the RAG stack only when a question is asked. This keeps /health
        # available while the optional embedding dependencies are being installed.
        from retrieval import retrieve_chunks
        k = request.top_k or TOP_K
        chunks = retrieve_chunks(question, k=k)
    except RuntimeError as e:
        # Covers: empty ChromaDB collection, missing/uninitialized vector store
        logger.error(f"Retrieval error for question '{question}': {e}")
        return JSONResponse(
            status_code=500,
            content={"error": f"Retrieval failed: {str(e)}"},
        )
    except Exception as e:
        logger.error(f"Unexpected retrieval error for question '{question}': {e}")
        return JSONResponse(
            status_code=500,
            content={"error": "An unexpected error occurred during retrieval."},
        )

    top_score = chunks[0]["score"] if chunks else 0.0
    logger.info(
        f"question='{question}' | chunks_retrieved={len(chunks)} | top_score={top_score:.3f}"
    )

    # 3. Skip the LLM call entirely if the best match is below the similarity threshold
    if not chunks or top_score < SIMILARITY_THRESHOLD:
        elapsed = time.time() - start_time
        logger.info(f"question='{question}' | below threshold, skipping LLM call | time={elapsed:.2f}s")
        return AskResponse(
            answer=NOT_FOUND_ANSWER,
            sources=[],
            found_answer=False,
        )

    # 4 & 5. Build the grounded prompt and call the LLM
    try:
        from prompts import build_prompt, call_llm
        prompt = build_prompt(question, chunks)
        answer = call_llm(prompt)
    except Exception as e:
        logger.error(f"LLM call failed for question '{question}': {e}")
        return JSONResponse(
            status_code=500,
            content={"error": f"The LLM call failed: {str(e)}. Please try again."},
        )

    # 6. Determine whether the model itself indicated it couldn't answer
    found_answer = NOT_FOUND_ANSWER.lower() not in answer.lower()

    sources = [
        Source(
            title=chunk.get("title", "Untitled"),
            doc_name=chunk.get("doc_name", "unknown"),
            page=chunk.get("page"),
            snippet=(chunk["text"][:200] + "...") if len(chunk["text"]) > 200 else chunk["text"],
        )
        for chunk in chunks
    ] if found_answer else []

    elapsed = time.time() - start_time
    logger.info(
        f"question='{question}' | found_answer={found_answer} | time={elapsed:.2f}s"
    )

    return AskResponse(
        answer=answer,
        sources=sources,
        found_answer=found_answer,
    )
