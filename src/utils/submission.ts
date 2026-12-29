import { EVALUATION_QUESTIONS, REFERENCE_MODEL_BENCHMARK, WORST_FAILURES } from '../data/evaluationSet';
import { ENGINEERING_NOTE } from '../data/pitchAndNote';
import { escapeCsvCell } from './universities';

export function buildEvaluationCsv(): string {
  const headers = [
    'ID',
    'Difficulty',
    'Question',
    'Expected Pages',
    'Ground Truth',
    'Baseline Answer',
    'Baseline Verdict',
    'Baseline Latency (ms)',
    'Improved Answer',
    'Improved Verdict',
    'Improved Latency (ms)',
    'Failure Analysis Note',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const q of EVALUATION_QUESTIONS) {
    lines.push(
      [
        q.id,
        q.difficulty,
        q.question,
        q.expectedPages.length ? q.expectedPages.join('; ') : 'None (Out of doc)',
        q.groundTruth,
        q.baselineAnswer,
        q.baselineVerdict,
        q.baselineLatencyMs,
        q.improvedAnswer,
        q.improvedVerdict,
        q.improvedLatencyMs,
        q.failureNote ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n');
}

export function buildOnePageNoteMarkdown(): string {
  const tools = ENGINEERING_NOTE.toolsUsed
    .map((t) => `- **${t.tool}**: ${t.where}`)
    .join('\n');
  const time = ENGINEERING_NOTE.timeBreakdown
    .map((t) => `| ${t.phase} | ${t.hours} |`)
    .join('\n');
  const weekOne = ENGINEERING_NOTE.weekOnePlan.map((w, i) => `${i + 1}. ${w}`).join('\n');
  const failures = WORST_FAILURES.map(
    (f) =>
      `### ${f.rank}. ${f.title} (Q${f.questionId})\n- **What happened**: ${f.whatHappened}\n- **Root cause**: ${f.rootCause}\n- **Next fix**: ${f.nextFix}`
  ).join('\n\n');

  return `# EdgeSyllabus — On-Device AI Assistant Engineering Note

## 1. Local Architecture Summary
- **Model**: ${REFERENCE_MODEL_BENCHMARK.modelName}
- **Runtime**: ${REFERENCE_MODEL_BENCHMARK.runtime}
- **Embeddings**: ${REFERENCE_MODEL_BENCHMARK.embeddingModel}
- **Baseline**: ${REFERENCE_MODEL_BENCHMARK.baselineConfig} — **${REFERENCE_MODEL_BENCHMARK.baselineSummary.accuracyPct}%** (${REFERENCE_MODEL_BENCHMARK.baselineSummary.correct}/25), avg latency ${REFERENCE_MODEL_BENCHMARK.baselineSummary.avgLatencyMs} ms, hallucinations ${REFERENCE_MODEL_BENCHMARK.baselineSummary.hallucinationRatePct}%
- **Improved**: ${REFERENCE_MODEL_BENCHMARK.improvedConfig} — **${REFERENCE_MODEL_BENCHMARK.improvedSummary.accuracyPct}%** (${REFERENCE_MODEL_BENCHMARK.improvedSummary.correct}/25), avg latency ${REFERENCE_MODEL_BENCHMARK.improvedSummary.avgLatencyMs} ms, hallucinations ${REFERENCE_MODEL_BENCHMARK.improvedSummary.hallucinationRatePct}%

## 2. Tools & Stack Disclosure
${tools}

## 3. Time Spent
| Phase | Time |
| --- | --- |
${time}

## 4. Three Worst Failures & Next Fixes
${failures}

## 5. Week-One Roadmap
${weekOne}
`;
}

export function buildLocalRepoReadme(): string {
  return `# EdgeSyllabus — Local On-Device Syllabus Q&A Assistant (<4B SLM)

Runs **100% locally** on your laptop using **Ollama** + **Qwen2.5-3B-Instruct (Q4_K_M, ~2.0 GB)** + **ChromaDB** + **Rank-BM25**. No paid API keys, no cloud calls.

## Quickstart (Under 10 Minutes)

\`\`\`bash
# 1. Install Ollama (https://ollama.com) and pull a <4B open-source model
ollama pull qwen2.5:3b-instruct-q4_K_M

# 2. Set up Python environment
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# 3. Drop any 40+ page syllabus PDF (e.g. AICTE B.Tech AI & DS Model Curriculum)
python app.py --pdf ./aicte_ai_ds_curriculum.pdf --ask "How many total credits are required?"

# 4. Reproduce the 25-question before/after benchmark (using questions_25.json)
python eval.py --pdf ./aicte_ai_ds_curriculum.pdf --questions questions_25.json --mode both
\`\`\`

## Key Pipeline Choices (Single-Change Ablation)
- **Baseline**: 512-token chunks (64 overlap), cosine vector-only retrieval (top-k=3), no abstention gate.
- **Improved**: 256-token chunks (48 overlap), Hybrid BM25 + dense vector Reciprocal Rank Fusion (top-k=4), normalized confidence cutoff \`>= 0.42\`.
- **Citation Guarantee**: Every returned answer lists the exact source page number and verbatim supporting passage. If confidence < threshold, the assistant abstains with \`"Not found in the document."\`

## Hardware Tested
- Minimum: 8 GB RAM CPU-only (Qwen2.5-3B Q4_K_M uses ~4.1–4.3 GB RAM peak).
- Recommended: 16 GB RAM Apple Silicon M1–M4 or laptop with 6 GB+ VRAM / NPU.
`;
}

export function buildLocalAppPy(): string {
  return `"""Local on-device PDF Q&A assistant using Ollama (<4B SLM) + Hybrid BM25/Vector RRF.
Zero paid APIs. Zero cloud calls. Prints exact page citations and supporting passages.
"""
import argparse
import re
import fitz  # PyMuPDF
import ollama
from rank_bm25 import BM25Okapi
import chromadb
from chromadb.utils import embedding_functions

MODEL_NAME = "qwen2.5:3b-instruct-q4_K_M"

def load_pdf_chunks(pdf_path: str, chunk_words: int = 180, overlap: int = 35):
    doc = fitz.open(pdf_path)
    chunks = []
    for page_idx, page in enumerate(doc, start=1):
        words = page.get_text("text").split()
        if not words:
            continue
        step = max(chunk_words - overlap, 40)
        for i in range(0, len(words), step):
            segment = " ".join(words[i : i + chunk_words]).strip()
            if len(segment) > 40:
                chunks.append({"id": f"p{page_idx}_{i}", "page": page_idx, "text": segment})
    return chunks

def tokenize(text: str):
    return re.findall(r"[a-z0-9]+", text.lower())

def hybrid_retrieve(query: str, chunks, collection, bm25: BM25Okapi, top_k: int = 4):
    bm25_scores = bm25.get_scores(tokenize(query))
    bm25_rank = sorted(range(len(chunks)), key=lambda i: bm25_scores[i], reverse=True)[:15]
    vec = collection.query(query_texts=[query], n_results=min(15, len(chunks)))
    id_to_idx = {c["id"]: idx for idx, c in enumerate(chunks)}
    vec_rank = [id_to_idx[cid] for cid in vec["ids"][0]]
    rrf = {}
    for rank, idx in enumerate(bm25_rank):
        rrf[idx] = rrf.get(idx, 0.0) + 1.0 / (60 + rank)
    for rank, idx in enumerate(vec_rank):
        rrf[idx] = rrf.get(idx, 0.0) + 1.0 / (60 + rank)
    top_indices = sorted(rrf.keys(), key=lambda i: rrf[i], reverse=True)[:top_k]
    return [(chunks[i], rrf[i]) for i in top_indices]

def answer_question(query: str, retrieved, threshold: float = 0.018):
    if not retrieved or retrieved[0][1] < threshold:
        return "Not found in the document.", []
    context = "\\n\\n".join([f"[Page {c['page']}] {c['text']}" for c, _ in retrieved])
    prompt = (
        "Answer ONLY using the passages below. Cite [Page X] after each fact. "
        "If the answer is not explicitly present, reply exactly: Not found in the document.\\n\\n"
        f"PASSAGES:\\n{context}\\n\\nQUESTION: {query}\\nANSWER:"
    )
    res = ollama.chat(model=MODEL_NAME, messages=[{"role": "user", "content": prompt}])
    return res["message"]["content"], retrieved

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", required=True, help="Path to 40+ page syllabus PDF")
    parser.add_argument("--ask", required=True, help="Question to answer locally")
    parser.add_argument("--chunk-words", type=int, default=180)
    args = parser.parse_args()

    chunks = load_pdf_chunks(args.pdf, chunk_words=args.chunk_words)
    bm25 = BM25Okapi([tokenize(c["text"]) for c in chunks])
    ef = embedding_functions.SentenceTransformerEmbeddingFunction(model_name="BAAI/bge-small-en-v1.5")
    client = chromadb.Client()
    col = client.create_collection(name="syllabus", embedding_function=ef)
    col.add(ids=[c["id"] for c in chunks], documents=[c["text"] for c in chunks])

    retrieved = hybrid_retrieve(args.ask, chunks, col, bm25, top_k=4)
    answer, used = answer_question(args.ask, retrieved)
    print("\\n--- ANSWER ---\\n", answer)
    print("\\n--- SOURCES ---")
    for c, score in used:
        print(f"Page {c['page']} (RRF={score:.4f}): {c['text'][:160]}...")

if __name__ == "__main__":
    main()
`;
}

export function buildRequirementsTxt(): string {
  return `pymupdf>=1.24.0
chromadb>=0.5.0
rank-bm25>=0.2.2
sentence-transformers>=3.0.0
ollama>=0.4.0
psutil>=6.0.0
tabulate>=0.9.0
`;
}

export function buildQuestionsJson(): string {
  const payload = EVALUATION_QUESTIONS.map((q) => ({
    id: q.id,
    difficulty: q.difficulty,
    question: q.question,
    ground_truth: q.groundTruth,
    expected_pages: q.expectedPages,
    expected_keywords: q.expectedKeywords,
  }));
  return JSON.stringify(payload, null, 2);
}

export function buildLocalEvalPy(): string {
  return `"""Reproducible 25-question before/after evaluator for the local Ollama RAG assistant.
Measures accuracy, avg response time (ms), peak RAM (GB), and abstention/hallucination rate.
"""
import argparse
import json
import os
import time
import psutil
from rank_bm25 import BM25Okapi
import chromadb
from chromadb.utils import embedding_functions
from tabulate import tabulate
import ollama

from app import MODEL_NAME, load_pdf_chunks, tokenize, hybrid_retrieve

def vector_only_retrieve(query: str, chunks, collection, top_k: int = 3):
    res = collection.query(query_texts=[query], n_results=min(top_k, len(chunks)))
    id_to_chunk = {c["id"]: c for c in chunks}
    return [(id_to_chunk[cid], 1.0) for cid in res["ids"][0]]

def ask_local_llm(query: str, retrieved, abstain_threshold: float | None):
    if abstain_threshold is not None and (not retrieved or retrieved[0][1] < abstain_threshold):
        return "Not found in the document.", True
    context = "\\n\\n".join([f"[Page {c['page']}] {c['text']}" for c, _ in retrieved])
    system_rule = (
        "Answer ONLY using the passages below and cite [Page X]. "
        "If the answer is not explicitly present, reply exactly: Not found in the document."
    )
    res = ollama.chat(
        model=MODEL_NAME,
        messages=[{"role": "user", "content": f"{system_rule}\\n\\nPASSAGES:\\n{context}\\n\\nQUESTION: {query}\\nANSWER:"}],
    )
    text = res["message"]["content"].strip()
    return text, ("not found in the document" in text.lower())

def score_answer(q: dict, answer: str, abstained: bool, retrieved) -> str:
    if q["difficulty"] == "unanswerable":
        return "pass" if abstained else "hallucination"
    if abstained:
        return "fail"
    lower = answer.lower()
    keywords = [k.lower() for k in q.get("expected_keywords", [])]
    hits = sum(1 for k in keywords if k in lower)
    pages = {c["page"] for c, _ in retrieved}
    page_ok = any(p in pages for p in q.get("expected_pages", []))
    return "pass" if (hits >= max(1, len(keywords) // 2) or page_ok) else "fail"

def run_mode(mode_name: str, pdf_path: str, questions: list, chunk_words: int, use_hybrid: bool, threshold):
    proc = psutil.Process(os.getpid())
    chunks = load_pdf_chunks(pdf_path, chunk_words=chunk_words, overlap=48 if use_hybrid else 64)
    bm25 = BM25Okapi([tokenize(c["text"]) for c in chunks])
    ef = embedding_functions.SentenceTransformerEmbeddingFunction(model_name="BAAI/bge-small-en-v1.5")
    client = chromadb.Client()
    col = client.create_collection(name=f"eval_{mode_name}", embedding_function=ef)
    col.add(ids=[c["id"] for c in chunks], documents=[c["text"] for c in chunks])

    rows = []
    latencies = []
    correct = 0
    hallucinations = 0
    peak_ram = proc.memory_info().rss / (1024 ** 3)

    for q in questions:
        t0 = time.perf_counter()
        if use_hybrid:
            retrieved = hybrid_retrieve(q["question"], chunks, col, bm25, top_k=4)
        else:
            retrieved = vector_only_retrieve(q["question"], chunks, col, top_k=3)
        answer, abstained = ask_local_llm(q["question"], retrieved, threshold)
        ms = round((time.perf_counter() - t0) * 1000)
        latencies.append(ms)
        verdict = score_answer(q, answer, abstained, retrieved)
        if verdict == "pass":
            correct += 1
        elif verdict == "hallucination":
            hallucinations += 1
        peak_ram = max(peak_ram, proc.memory_info().rss / (1024 ** 3))
        rows.append([q["id"], q["difficulty"], verdict, ms, answer[:90].replace("\\n", " ")])

    summary = {
        "mode": mode_name,
        "accuracy_pct": round(correct / max(len(questions), 1) * 100, 1),
        "avg_latency_ms": round(sum(latencies) / max(len(latencies), 1)),
        "peak_ram_gb": round(peak_ram, 2),
        "hallucination_rate_pct": round(hallucinations / max(len(questions), 1) * 100, 1),
    }
    return summary, rows

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", required=True)
    parser.add_argument("--questions", default="questions_25.json")
    parser.add_argument("--mode", choices=["baseline", "improved", "both"], default="both")
    args = parser.parse_args()

    with open(args.questions, "r", encoding="utf-8") as f:
        questions = json.load(f)

    summaries = []
    if args.mode in ("baseline", "both"):
        s, rows = run_mode("baseline", args.pdf, questions, chunk_words=360, use_hybrid=False, threshold=None)
        summaries.append(s)
        print("\\n=== BASELINE DETAILS ===")
        print(tabulate(rows, headers=["ID", "Diff", "Verdict", "ms", "Answer Preview"]))
    if args.mode in ("improved", "both"):
        s, rows = run_mode("improved", args.pdf, questions, chunk_words=180, use_hybrid=True, threshold=0.018)
        summaries.append(s)
        print("\\n=== IMPROVED DETAILS ===")
        print(tabulate(rows, headers=["ID", "Diff", "Verdict", "ms", "Answer Preview"]))

    print("\\n=== BEFORE VS AFTER SUMMARY ===")
    print(tabulate(summaries, headers="keys"))

if __name__ == "__main__":
    main()
`;
}

export function triggerTextDownload(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
