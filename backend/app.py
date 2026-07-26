"""
FastAPI Server Entrypoint - Person B (Backend & LLM Integration Engineer)
Exposes the /ask endpoint for Person C's React frontend connection.
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional

app = FastAPI(
    title="Higher & Technical Education (HTE) RAG API",
    description="Backend service orchestrating ChromaDB vector retrieval + Gemini LLM generation",
    version="1.0.0"
)

# CORS configuration for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QuestionRequest(BaseModel):
    question: str
    top_k: Optional[int] = 3

class SourceCitation(BaseModel):
    id: str
    documentName: str
    category: str
    page: int
    title: str
    snippet: str
    similarityScore: int

class AnswerResponse(BaseModel):
    answer: str
    sources: List[SourceCitation]
    confidenceScore: float

@app.get("/")
def read_root():
    return {"message": "HTE RAG API is running. Send POST to /ask"}

@app.get("/health")
def health_check():
    return {"status": "ok", "vector_db": "ChromaDB", "model": "all-MiniLM-L6-v2"}

@app.post("/ask", response_model=AnswerResponse)
def ask_question(req: QuestionRequest):
    """
    RAG Pipeline Endpoint:
    1. Embeds incoming query using SentenceTransformers.
    2. Fetches top_k matching chunks from ChromaDB index.
    3. Formats strict grounding RAG prompt.
    4. Calls Gemini / OpenAI API to synthesize grounded response.
    """
    # TODO (Person B): Connect real ChromaDB retrieval & LLM generation logic
    raise HTTPException(status_code=501, detail="Backend endpoint under development by Person B. Use frontend Mock RAG Mode in the meantime.")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
