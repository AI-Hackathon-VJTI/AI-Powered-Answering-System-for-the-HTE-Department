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
SIMILARITY_THRESHOLD = float(os.getenv("SIMILARITY_THRESHOLD", "0.25"))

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


# --- Request / Response schemas (matching SRS requirements) ---
class AskRequest(BaseModel):
    question: str
    language: Optional[str] = "en"  # "en", "mr", "hi"
    user_role: Optional[str] = "Desk Officer"
    top_k: Optional[int] = 4


class Source(BaseModel):
    title: str
    doc_name: str
    page: Optional[int] = None
    snippet: str
    score: Optional[float] = None


class AskResponse(BaseModel):
    answer: str
    sources: List[Source]
    found_answer: bool
    language: str = "en"


class SummarizeRequest(BaseModel):
    text: str
    title: Optional[str] = "Government Document"
    language: Optional[str] = "en"


class CompareRequest(BaseModel):
    text_a: str
    text_b: str
    title_a: Optional[str] = "Government Document A"
    title_b: Optional[str] = "Government Document B"
    language: Optional[str] = "en"


class FeedbackRequest(BaseModel):
    message_id: str
    rating: str  # "up" or "down"
    comments: Optional[str] = None
    user_role: Optional[str] = "Desk Officer"


class SearchRequest(BaseModel):
    query: str
    top_k: Optional[int] = 5


# In-memory feedback store (logged for government auditing)
FEEDBACK_LOGS = []


@app.get("/")
def read_root():
    return {
        "message": "HTE RAG API Backend is running successfully.",
        "docs_url": "/docs",
        "health_url": "/health"
    }


@app.get("/health")
def health():
    return {"status": "ok", "system": "Maharashtra HTE AI Assistant"}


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
    language = request.language or "en"
    top_k = request.top_k or TOP_K

    if not question:
        return JSONResponse(
            status_code=400,
            content={"error": "The 'question' field cannot be empty."},
        )

    # 1. Retrieve chunks from vector index
    try:
        from retrieval import retrieve_chunks
        chunks = retrieve_chunks(question, k=top_k)
    except Exception as e:
        logger.error(f"Retrieval error for question '{question}': {e}")
        chunks = []

    # 2. Build prompt and execute pure AI inference via LLM
    from prompts import build_prompt, call_llm
    prompt = build_prompt(question, chunks, language=language)
    answer = call_llm(prompt)

    sources = [
        Source(
            title=chunk.get("title", "Untitled"),
            doc_name=chunk.get("doc_name", "unknown"),
            page=chunk.get("page"),
            snippet=(chunk["text"][:200] + "...") if len(chunk["text"]) > 200 else chunk["text"],
            score=round(chunk.get("score", 0.0) * 100, 1),
        )
        for chunk in chunks
    ]

    elapsed = time.time() - start_time
    logger.info(f"question='{question}' | AI inference completed in {elapsed:.2f}s")

    return AskResponse(
        answer=answer,
        sources=sources,
        found_answer=True,
        language=language,
    )


@app.post("/summarize")
def summarize(request: SummarizeRequest):
    """
    FR3.5 Government Officer Assistance: Summarize Government Resolutions / circulars.
    """
    if not request.text.strip():
        return JSONResponse(status_code=400, content={"error": "Text content is required for summarization."})

    try:
        from prompts import build_summary_prompt, call_llm
        prompt = build_summary_prompt(request.text, doc_title=request.title or "GR Document", language=request.language or "en")
        summary = call_llm(prompt)
        return {"summary": summary, "language": request.language, "title": request.title}
    except Exception as e:
        logger.error(f"Summarization error: {e}")
        return JSONResponse(status_code=500, content={"error": f"Failed to generate summary: {str(e)}"})


@app.post("/compare")
def compare(request: CompareRequest):
    """
    FR3.5 Government Officer Assistance: Compare multiple Government documents/GRs.
    """
    if not request.text_a.strip() or not request.text_b.strip():
        return JSONResponse(status_code=400, content={"error": "Both Document A and Document B text are required."})

    try:
        from prompts import build_comparison_prompt, call_llm
        prompt = build_comparison_prompt(
            request.text_a, request.text_b,
            title_a=request.title_a or "Document A",
            title_b=request.title_b or "Document B",
            language=request.language or "en"
        )
        comparison = call_llm(prompt)
        return {"comparison": comparison, "language": request.language}
    except Exception as e:
        logger.error(f"Comparison error: {e}")
        return JSONResponse(status_code=500, content={"error": f"Failed to compare documents: {str(e)}"})


@app.post("/search")
def search(request: SearchRequest):
    """
    FR3.2 Semantic Search Module: Retrieve relevant document chunks with relevance scores.
    """
    try:
        from retrieval import retrieve_chunks
        chunks = retrieve_chunks(request.query, k=request.top_k or 5)
        return {"results": chunks, "total": len(chunks)}
    except Exception as e:
        logger.error(f"Search error: {e}")
        return JSONResponse(status_code=500, content={"error": f"Search failed: {str(e)}"})


@app.post("/feedback")
def submit_feedback(request: FeedbackRequest):
    """
    FR3.7 User Interface & Workflow: Submit officer feedback on AI-generated responses.
    """
    entry = {
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
        "message_id": request.message_id,
        "rating": request.rating,
        "comments": request.comments,
        "user_role": request.user_role,
    }
    FEEDBACK_LOGS.append(entry)
    logger.info(f"Feedback recorded: {entry}")
    return {"status": "success", "message": "Feedback submitted successfully.", "feedback_id": len(FEEDBACK_LOGS)}

