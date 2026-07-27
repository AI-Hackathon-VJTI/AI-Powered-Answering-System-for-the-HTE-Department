"""
Prompt building + LLM calling. Provider-swappable via the LLM_PROVIDER env var
("gemini" or "openai").

Run this file standalone to debug prompt building / LLM calls:
    python prompts.py
"""

import os
from dotenv import load_dotenv

load_dotenv()

# --- Config (env-overridable) ---
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "groq")  # "groq" or "openai"

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
OPENAI_MODEL_NAME = os.getenv("OPENAI_MODEL_NAME", "gpt-4o-mini")

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL_NAME = os.getenv("GROQ_MODEL_NAME", "llama-3.3-70b-versatile")


def build_prompt(question: str, chunks: list) -> str:
    """
    Builds a strict, context-only prompt from the question and retrieved chunks.
    Chunks is a list of dicts with at least a "text" key (see retrieval.retrieve_chunks).
    """
    context_blocks = []
    for i, chunk in enumerate(chunks, start=1):
        source_info = f"(Source: {chunk.get('doc_name', 'unknown')}, page {chunk.get('page', 'N/A')})"
        context_blocks.append(f"[Context {i}] {source_info}\n{chunk['text']}")

    context_text = "\n\n".join(context_blocks)

    prompt = f"""You are an assistant answering questions about Higher & Technical Education (HTE) \
regulations using ONLY the context provided below. The context comes from official UGC/AICTE \
documents.

STRICT RULES:
- Answer ONLY using information found in the context blocks below.
- Do NOT use any outside knowledge, even if you know the answer.
- If the context does not actually contain the answer to the question, respond exactly with: \
"I don't have enough information in the provided documents to answer this question."
- Do not mention that you are an AI or add any preamble like "As an AI language model...".
- Be concise and direct. Do not pad the answer with filler.

CONTEXT:
{context_text}

QUESTION:
{question}

ANSWER:"""

    return prompt


def call_llm(prompt: str) -> str:
    """
    Calls the configured LLM provider with the given prompt and returns the raw text answer.
    Raises an exception on failure — the caller (app.py) is responsible for catching it
    and returning a clean error response.
    """
    if LLM_PROVIDER == "groq":
        return _call_groq(prompt)
    elif LLM_PROVIDER == "openai":
        return _call_openai(prompt)
    else:
        raise ValueError(f"Unknown LLM_PROVIDER '{LLM_PROVIDER}'. Use 'groq' or 'openai'.")


def _call_openai(prompt: str) -> str:
    from openai import OpenAI

    if not OPENAI_API_KEY:
        raise RuntimeError("OPENAI_API_KEY is not set in the environment.")

    client = OpenAI(api_key=OPENAI_API_KEY)
    response = client.chat.completions.create(
        model=OPENAI_MODEL_NAME,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.2,
    )
    return response.choices[0].message.content.strip()


def _call_groq(prompt: str) -> str:
    from groq import Groq

    if not GROQ_API_KEY:
        raise RuntimeError("GROQ_API_KEY is not set in the environment. Please add GROQ_API_KEY to your backend/.env file.")

    client = Groq(api_key=GROQ_API_KEY)
    response = client.chat.completions.create(
        model=GROQ_MODEL_NAME,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.2,
    )
    return response.choices[0].message.content.strip()


if __name__ == "__main__":
    sample_chunks = [
        {
            "text": "Deemed universities must renew their status every 5 years as per UGC regulation 4.2.",
            "doc_name": "ugc_deemed_university_regs_2022.pdf",
            "page": 12,
        }
    ]
    sample_question = "How often must deemed universities renew their status?"

    prompt = build_prompt(sample_question, sample_chunks)
    print("--- PROMPT ---")
    print(prompt)
    print("\n--- CALLING LLM ---")
    try:
        answer = call_llm(prompt)
        print(answer)
    except Exception as e:
        print(f"[llm error] {e}")