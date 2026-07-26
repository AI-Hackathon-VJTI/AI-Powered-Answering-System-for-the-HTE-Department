"""
Stage 1: Extract clean text from raw PDFs, page by page.

Reads every PDF in data/raw_pdfs/, strips boilerplate noise, and writes:
  - data/processed/<doc_id>.txt   (human-readable cleaned text, for spot-checking)
  - an in-memory list of {doc_id, page_num, text} dicts, returned for chunk.py to consume

Run standalone to debug:
    python extract.py
"""

import os
import re
import json
import logging

import pdfplumber

import config

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("extract")


def clean_text(text: str) -> str:
    """Strips excessive whitespace and standalone page-number lines."""
    if not text:
        return ""
    # Collapse 3+ newlines down to 2, and multiple spaces down to 1
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    # Drop lines that are just a number (common page-number artifact)
    lines = [ln for ln in text.split("\n") if not re.fullmatch(r"\s*\d{1,4}\s*", ln)]
    return "\n".join(lines).strip()


def strip_repeated_headers_footers(pages_text: list) -> list:
    """
    Detects lines that repeat identically across most pages (common headers/footers)
    and removes them. pages_text is a list of raw page text strings.
    """
    if len(pages_text) < 3:
        return pages_text  # not enough pages to reliably detect repetition

    line_counts = {}
    per_page_lines = []
    for text in pages_text:
        lines = [ln.strip() for ln in text.split("\n") if ln.strip()]
        per_page_lines.append(lines)
        for ln in set(lines):
            line_counts[ln] = line_counts.get(ln, 0) + 1

    threshold = max(3, int(len(pages_text) * 0.6))
    repeated_lines = {ln for ln, count in line_counts.items() if count >= threshold and len(ln) < 120}

    cleaned_pages = []
    for lines in per_page_lines:
        filtered = [ln for ln in lines if ln not in repeated_lines]
        cleaned_pages.append("\n".join(filtered))

    return cleaned_pages


def extract_pdf(pdf_path: str, doc_id: str) -> list:
    """
    Extracts and cleans text from a single PDF.
    Returns a list of {doc_id, page_num, text} dicts (1-indexed pages).
    Returns an empty list (with a warning logged) if the PDF fails to extract cleanly.
    """
    try:
        raw_pages = []
        with pdfplumber.open(pdf_path) as pdf:
            for page in pdf.pages:
                raw_pages.append(page.extract_text() or "")
    except Exception as e:
        logger.warning(f"Failed to extract '{pdf_path}' with pdfplumber: {e}. Trying PyMuPDF fallback.")
        raw_pages = _extract_with_pymupdf(pdf_path)
        if raw_pages is None:
            logger.warning(f"Skipping '{pdf_path}' — could not extract with either library "
                            f"(likely a scanned/image-based PDF with no OCR).")
            return []

    if not any(p.strip() for p in raw_pages):
        logger.warning(f"Skipping '{pdf_path}' — extracted text is empty "
                        f"(likely a scanned/image-based PDF).")
        return []

    deheadered_pages = strip_repeated_headers_footers(raw_pages)

    results = []
    for i, text in enumerate(deheadered_pages, start=1):
        cleaned = clean_text(text)
        if cleaned:
            results.append({"doc_id": doc_id, "page_num": i, "text": cleaned})

    return results


def _extract_with_pymupdf(pdf_path: str):
    """Fallback extraction using PyMuPDF (fitz) for messier PDFs. Returns None on total failure."""
    try:
        import fitz  # PyMuPDF
        doc = fitz.open(pdf_path)
        pages = [page.get_text() for page in doc]
        doc.close()
        return pages
    except Exception as e:
        logger.error(f"PyMuPDF fallback also failed for '{pdf_path}': {e}")
        return None


def run_extraction():
    """
    Processes every PDF in config.RAW_PDFS_DIR, writes cleaned text to config.PROCESSED_DIR,
    and returns the full list of {doc_id, page_num, text} dicts across all documents.
    """
    os.makedirs(config.PROCESSED_DIR, exist_ok=True)

    if not os.path.isdir(config.RAW_PDFS_DIR):
        raise FileNotFoundError(
            f"'{config.RAW_PDFS_DIR}' does not exist. Put your source PDFs there first."
        )

    pdf_files = [f for f in os.listdir(config.RAW_PDFS_DIR) if f.lower().endswith(".pdf")]
    if not pdf_files:
        logger.warning(f"No PDFs found in '{config.RAW_PDFS_DIR}'.")
        return []

    all_pages = []
    for filename in sorted(pdf_files):
        doc_id = os.path.splitext(filename)[0]
        pdf_path = os.path.join(config.RAW_PDFS_DIR, filename)
        logger.info(f"Extracting '{filename}'...")

        pages = extract_pdf(pdf_path, doc_id)
        if not pages:
            continue

        # Write cleaned full-document text for spot-checking
        out_path = os.path.join(config.PROCESSED_DIR, f"{doc_id}.txt")
        with open(out_path, "w", encoding="utf-8") as f:
            for p in pages:
                f.write(f"\n--- Page {p['page_num']} ---\n{p['text']}\n")

        logger.info(f"  -> {len(pages)} pages extracted, saved to '{out_path}'")
        all_pages.extend(pages)

    logger.info(f"Extraction complete: {len(pdf_files)} PDFs scanned, {len(all_pages)} pages extracted.")
    return all_pages


if __name__ == "__main__":
    pages = run_extraction()
    # Dump a small JSON preview so you can sanity-check without opening every .txt file
    preview = pages[:2]
    print("\n--- Preview of first extracted pages ---")
    print(json.dumps(preview, indent=2)[:2000])