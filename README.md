# HTE Smart AI Assistant - Retrieval-Augmented Generation (RAG) System

An AI-Powered Question Answering Assistant for Higher & Technical Education (HTE) using official government documents (UGC, AICTE, State notices) as the verified knowledge base.

---

## 📁 Repository Folder Structure

```
rag-hte-project/
├── data/
│   ├── raw_pdfs/              # original downloaded PDFs (UGC, AICTE, NEP circulars)
│   ├── processed/             # cleaned extracted text (per doc)
│   ├── chunks/                # chunked JSON ready for embedding (chunks.jsonl)
│   └── metadata.csv           # doc_id, title, source_url, issuing_body, date
├── embeddings/
│   └── vector_store/          # ChromaDB/FAISS persisted vector index
├── backend/
│   ├── app.py                 # FastAPI entrypoint (/ask, /health)
│   ├── retrieval.py           # Vector search & cosine similarity module
│   ├── prompts.py             # Strict RAG grounding prompts
│   └── requirements.txt       # Python dependencies
├── frontend/                  # React + Vite Web Application (Person C)
│   ├── src/                   # Auth Modal, Cyber Glass UI, Citation Inspector, RAG Service
│   ├── package.json
│   ├── vite.config.js
│   └── index.html
└── README.md
```

---

## 👥 Team Task Division

- **Person A (Data & RAG Pipeline Engineer)**: Document collection, text cleaning, chunking (~400 tokens), embeddings (`all-MiniLM-L6-v2`), ChromaDB indexing (`embeddings/vector_store/`).
- **Person B (Backend & LLM Integration Engineer)**: FastAPI server (`backend/app.py`), retrieval logic, prompt engineering, Gemini LLM API integration.
- **Person C (Frontend & Integration/QA Engineer)**: React web app (`frontend/`), login & sign-up authentication flow, grounded source citation inspector, dual API mode adapter (Mock RAG + Live FastAPI), end-to-end testing.

---

## 🚀 Running Person C's Frontend App

1. Navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install dependencies (if not already installed):
   ```bash
   npm install
   ```
3. Launch the development server:
   ```bash
   npm run dev
   ```
4. Open **`http://localhost:3000`** in your browser.
