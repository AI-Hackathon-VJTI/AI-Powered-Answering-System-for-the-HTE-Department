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


def build_prompt(question: str, chunks: list, language: str = "en") -> str:
    """
    Builds a strict, context-only prompt from the question and retrieved chunks.
    Chunks is a list of dicts with at least a "text" key (see retrieval.retrieve_chunks).
    Supports language parameter: 'en' (English), 'mr' (Marathi), or 'hi' (Hindi).
    """
    context_blocks = []
    for i, chunk in enumerate(chunks, start=1):
        source_info = f"(Source: {chunk.get('doc_name', 'unknown')}, page {chunk.get('page', 'N/A')})"
        context_blocks.append(f"[Context {i}] {source_info}\n{chunk['text']}")

    context_text = "\n\n".join(context_blocks)

    lang_instruction = ""
    if language == "mr":
        lang_instruction = (
            "LANGUAGE INSTRUCTION:\n"
            "- Answer the user's question in MARATHI (मराठी).\n"
            "- PRESERVE official Maharashtra Government terminology (e.g., 'शासन निर्णय' (GR), 'परिपत्रक' (Circular), 'अधिसूचना' (Notification), 'अधिकारी', 'विद्यापीठ', etc.).\n"
        )
    elif language == "hi":
        lang_instruction = (
            "LANGUAGE INSTRUCTION:\n"
            "- Answer the user's question in HINDI (हिंदी).\n"
            "- PRESERVE official Government terminology (e.g., 'शासनादेश / GR', 'परिपत्रक', 'अधिसूचना', 'विभाग', etc.).\n"
        )
    else:
        lang_instruction = (
            "LANGUAGE INSTRUCTION:\n"
            "- Answer the user's question in ENGLISH.\n"
            "- PRESERVE official Government terminology where applicable.\n"
        )

    prompt = f"""You are an official AI Assistant for the Maharashtra Government Higher & Technical Education (HTE) Department using ONLY the context provided below. The context comes from official Government Resolutions (GRs), UGC, AICTE, and State Education documents.

{lang_instruction}
STRICT RULES:
- Answer ONLY using information found in the context blocks below.
- Do NOT use any outside knowledge, even if you know the answer.
- If the context does not contain the answer, state clearly in the target language:
  English: "I don't have enough information in the provided Government documents to answer this question."
  Marathi: "प्रदान केलेल्या शासकीय कागदपत्रांमध्ये या प्रश्नाचे उत्तर देण्यासाठी पुरेशी माहिती उपलब्ध नाही."
  Hindi: "प्रदान किए गए सरकारी दस्तावेजों में इस प्रश्न का उत्तर देने के लिए पर्याप्त जानकारी उपलब्ध नहीं है।"
- Do not mention that you are an AI or add preambles like "As an AI language model...".
- Format your response in clean, rich Markdown (tables, bullet points, headers, bold text, callouts).
- Provide source-grounded answers to assist Desk Officers and Administrative Reviewers.

CONTEXT:
{context_text}

QUESTION:
{question}

ANSWER:"""

    return prompt


def build_summary_prompt(text: str, doc_title: str = "Government Document", language: str = "en") -> str:
    """
    Builds a prompt for summarizing Government Resolutions (GRs), circulars, and policy documents.
    """
    lang_note = "in ENGLISH"
    if language == "mr":
        lang_note = "in MARATHI (मराठी) using official Marathi administrative terms (उदा. शासन निर्णय, उद्देश, तरतुदी)"
    elif language == "hi":
        lang_note = "in HINDI (हिंदी) using official administrative terms"

    return f"""You are an expert Government Resolution (GR) Summarizer for Maharashtra Government Officers.

Task: Provide a structured, executive summary of the following document {lang_note}.

Document Title: {doc_title}

Formatting Requirements:
1. **Executive Overview**: 2-3 sentences explaining the core objective of this GR/document.
2. **Key Policy Provisions & Mandatory Rules**: Bullet points of essential directives.
3. **Applicability & Department Scope**: Who this applies to (e.g. Universities, Autonomous Colleges, Desk Officers).
4. **Effective Date / Implementation Timeline** (if mentioned).
5. **Key Administrative Actions Required**.

DOCUMENT CONTENT:
{text}

SUMMARY:"""


def build_comparison_prompt(text_a: str, text_b: str, title_a: str = "Document A", title_b: str = "Document B", language: str = "en") -> str:
    """
    Builds a prompt for comparing two Government Resolutions / Circulars / Policies.
    """
    lang_note = "in ENGLISH"
    if language == "mr":
        lang_note = "in MARATHI (मराठी)"
    elif language == "hi":
        lang_note = "in HINDI (हिंदी)"

    return f"""You are an Administrative & Legal Reviewer assistant for the Maharashtra Government HTE Department.

Task: Compare the two Government documents below {lang_note} and provide a clear comparative analysis.

Document A: {title_a}
Document B: {title_b}

Formatting Requirements:
1. **Side-by-Side Comparison Table**: Compare Key Aspects (Subject, Scope, Eligibility, Rules, Date).
2. **Major Differences & Policy Changes**: Bullet list of key modifications from A to B.
3. **Superseded / Amended Clauses**: Highlight clauses in Document A that are replaced or modified by Document B.
4. **Administrative Recommendations**: Advice for Desk Officers on applying these rules.

DOCUMENT A:
{text_a}

DOCUMENT B:
{text_b}

COMPARATIVE ANALYSIS:"""


def call_llm(prompt: str) -> str:
    """
    Calls the configured LLM provider (grok, gemini, or openai) with the given prompt.
    """
    grok_key = os.getenv("GROK_API_KEY") or os.getenv("XAI_API_KEY")
    provider = os.getenv("LLM_PROVIDER", "grok").lower()

    if provider in ["grok", "xai"] or grok_key:
        return _call_grok(prompt)
    elif provider == "openai":
        return _call_openai(prompt)
    else:
        return _call_gemini(prompt)


def _call_grok(prompt: str) -> str:
    from openai import OpenAI

    key = os.getenv("GROK_API_KEY") or os.getenv("XAI_API_KEY") or os.getenv("GROQ_API_KEY")
    if not key:
        raise RuntimeError("GROK_API_KEY or XAI_API_KEY is not set in backend/.env.")

    # Detect Groq vs xAI
    is_groq = key.startswith("gsk_")
    base_url = "https://api.groq.com/openai/v1" if is_groq else "https://api.x.ai/v1"
    
    client = OpenAI(api_key=key, base_url=base_url)
    user_model = os.getenv("GROK_MODEL_NAME")

    if is_groq:
        models_to_try = [m for m in [user_model, "llama-3.3-70b-versatile", "llama-3.1-70b-versatile", "llama3-70b-8192", "mixtral-8x7b-32768"] if m]
    else:
        models_to_try = [m for m in [user_model, "grok-2-latest", "grok-2", "grok-beta"] if m]

    seen = set()
    models_to_try = [m for m in models_to_try if not (m in seen or seen.add(m))]

    last_error = None
    for model_name in models_to_try:
        try:
            response = client.chat.completions.create(
                model=model_name,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.2,
            )
            if response and response.choices and response.choices[0].message.content:
                return response.choices[0].message.content.strip()
        except Exception as e:
            last_error = e

    raise last_error or RuntimeError("API call failed.")


def _call_gemini(prompt: str) -> str:
    import google.generativeai as genai

    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise RuntimeError("GEMINI_API_KEY is not set in the environment.")

    genai.configure(api_key=key)
    model_name = os.getenv("GEMINI_MODEL_NAME", "gemini-1.5-flash")
    
    models_to_try = [model_name, "gemini-1.5-flash", "gemini-2.0-flash", "gemini-1.5-pro"]
    # Deduplicate preserving order
    seen = set()
    models_to_try = [m for m in models_to_try if not (m in seen or seen.add(m))]
    
    last_error = None
    for m in models_to_try:
        try:
            model = genai.GenerativeModel(m)
            response = model.generate_content(prompt)
            if response and hasattr(response, 'text') and response.text:
                return response.text.strip()
        except Exception as e:
            last_error = e

    raise last_error or RuntimeError("Gemini API call failed.")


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