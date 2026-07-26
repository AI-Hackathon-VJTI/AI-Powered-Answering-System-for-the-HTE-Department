"""
Stage 2: Split extracted page text into overlapping chunks ready for embedding.

Reads {doc_id, page_num, text} dicts (from extract.py) plus data/metadata.csv for
title/source_url/issuing_body, and writes data/chunks/chunks.jsonl — one JSON object
per line, each carrying the metadata the backend needs for citations.

Run standalone to debug:
    python chunk.py
"""

import os
import re
import csv
import json
import logging

import config
from extract import run_extraction

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("chunk")

# Matches sentence-ending punctuation followed by whitespace — used to avoid splitting mid-sentence.
SENTENCE_BOUNDARY = re.compile(r"(?<=[.!?])\s+")


def load_metadata_lookup() -> dict:
    """
    Loads data/metadata.csv into a dict keyed by doc_id, so each chunk can carry
    title, source_url, and issuing_body without re-deriving them.
    Expected columns: doc_id, title, source_url, issuing_body, year
    """
    lookup = {}
    if not os.path.isfile(config.METADATA_CSV):
        logger.warning(f"'{config.METADATA_CSV}' not found — chunks will use fallback metadata "
                        f"(doc_id as title, no source_url). Create this file for proper citations.")
        return lookup

    with open(config.METADATA_CSV, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            lookup[row["doc_id"]] = row

    return lookup


def split_into_chunks(text: str, chunk_size: int, overlap: int) -> list:
    """
    Splits a block of text into overlapping chunks, preferring to break on sentence
    boundaries rather than mid-sentence. Falls back to a hard character split if a
    single sentence exceeds chunk_size on its own.
    """
    sentences = SENTENCE_BOUNDARY.split(text)
    chunks = []
    current = ""

    for sentence in sentences:
        if len(current) + len(sentence) + 1 <= chunk_size:
            current = f"{current} {sentence}".strip()
        else:
            if current:
                chunks.append(current)
            # Start the next chunk with overlap from the tail of the previous chunk
            overlap_text = current[-overlap:] if current else ""
            current = f"{overlap_text} {sentence}".strip()

            # Edge case: a single sentence longer than chunk_size — hard split it
            while len(current) > chunk_size:
                chunks.append(current[:chunk_size])
                current = current[chunk_size - overlap:]

    if current:
        chunks.append(current)

    return [c.strip() for c in chunks if c.strip()]


def build_chunks(pages: list, metadata_lookup: dict) -> list:
    """
    Takes {doc_id, page_num, text} dicts and produces final chunk records:
    {chunk_id, doc_id, doc_name, title, page, source_url, text}
    """
    all_chunks = []
    chunk_counter_by_doc = {}

    for page in pages:
        doc_id = page["doc_id"]
        meta = metadata_lookup.get(doc_id, {})

        page_chunks = split_into_chunks(page["text"], config.CHUNK_SIZE, config.CHUNK_OVERLAP)

        for text in page_chunks:
            chunk_counter_by_doc.setdefault(doc_id, 0)
            chunk_counter_by_doc[doc_id] += 1
            chunk_id = f"{doc_id}_c{chunk_counter_by_doc[doc_id]}"

            all_chunks.append({
                "chunk_id": chunk_id,
                "doc_id": doc_id,
                "doc_name": f"{doc_id}.pdf",
                "title": meta.get("title", doc_id),
                "page": page["page_num"],
                "source_url": meta.get("source_url", ""),
                "text": text,
            })

    return all_chunks


def run_chunking(pages: list = None):
    """
    Runs the full chunking stage. If `pages` isn't provided, runs extraction first.
    Writes results to config.CHUNKS_FILE and returns the list of chunk dicts.
    """
    if pages is None:
        pages = run_extraction()

    if not pages:
        logger.warning("No extracted pages to chunk. Did extract.py run successfully?")
        return []

    metadata_lookup = load_metadata_lookup()
    chunks = build_chunks(pages, metadata_lookup)

    os.makedirs(config.CHUNKS_DIR, exist_ok=True)
    with open(config.CHUNKS_FILE, "w", encoding="utf-8") as f:
        for chunk in chunks:
            f.write(json.dumps(chunk, ensure_ascii=False) + "\n")

    logger.info(f"Chunking complete: {len(chunks)} chunks written to '{config.CHUNKS_FILE}'.")
    return chunks


if __name__ == "__main__":
    chunks = run_chunking()
    print(f"\nTotal chunks: {len(chunks)}")
    if chunks:
        print("\n--- Sample chunk ---")
        print(json.dumps(chunks[0], indent=2)[:1000])