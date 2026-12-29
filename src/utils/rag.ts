import { CURRICULUM_SECTIONS, type CurriculumSection } from '../data/curriculumCorpus';
import { EVALUATION_QUESTIONS, type EvaluationQuestion } from '../data/evaluationSet';

export type RetrievalMode = 'bm25' | 'hybrid';
export type ChunkSize = 256 | 512;

export interface RetrievalConfig {
  mode: RetrievalMode;
  chunkSize: ChunkSize;
  threshold: number; // 0.0 to 1.0 normalized score cutoff for abstention
  topK: number;
}

export interface ChunkRecord {
  id: string;
  sectionId: string;
  page: number;
  chapter: string;
  title: string;
  courseCode?: string;
  text: string;
}

export interface RetrievedChunk {
  chunk: ChunkRecord;
  score: number;       // normalized 0..1 confidence
  rawScore: number;
  matchedTerms: string[];
}

export interface RagResponse {
  query: string;
  abstained: boolean;
  confidence: number;
  latencyMs: number;
  answer: string;
  citations: number[];
  retrieved: RetrievedChunk[];
  config: RetrievalConfig;
}

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'into',
  'and', 'or', 'not', 'no', 'if', 'it', 'its', 'this', 'that', 'these',
  'those', 'what', 'which', 'who', 'whom', 'how', 'when', 'where', 'why',
  'many', 'much', 'can', 'will', 'would', 'should', 'do', 'does', 'did',
  'have', 'has', 'had', 'about', 'after', 'before', 'between', 'per',
  'any', 'all', 'up', 'out', 'than', 'then', 'there', 'their', 'they',
]);

// Domain-specific out-of-scope keywords that hint a syllabus cannot answer
const OUT_OF_SCOPE_PATTERNS = [
  /\bmess\s+fee\b/i,
  /\bhostel\s+(fee|fees|rent)\b/i,
  /\btuition\s+fee/i,
  /\bchairperson\b/i,
  /\bemail\s+address\b/i,
  /\bplacement\s+package\b/i,
  /\bsalary\s+(package|guaranteed)\b/i,
  /\bcasual\s+leave\b/i,
  /\bexam\s+date\b/i,
  /\bhall[\s-]ticket\b/i,
];

export function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\-%.]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.\-]+|[.\-]+$/g, ''))
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

export function splitIntoChunks(
  sections: CurriculumSection[],
  chunkSize: ChunkSize
): ChunkRecord[] {
  // 256-token mode splits into tighter focused ~35-word passages for higher precision;
  // 512-token mode retains full section text as a single chunk.
  const chunks: ChunkRecord[] = [];
  for (const sec of sections) {
    if (chunkSize === 512 || sec.text.length < 280) {
      chunks.push({
        id: `${sec.id}-full`,
        sectionId: sec.id,
        page: sec.page,
        chapter: sec.chapter,
        title: sec.title,
        courseCode: sec.courseCode,
        text: sec.text,
      });
    } else {
      const sentences = sec.text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [sec.text];
      const mid = Math.ceil(sentences.length / 2);
      const firstHalf = sentences.slice(0, mid).join(' ').trim();
      const secondHalf = sentences.slice(mid).join(' ').trim();
      if (firstHalf) {
        chunks.push({
          id: `${sec.id}-a`,
          sectionId: sec.id,
          page: sec.page,
          chapter: sec.chapter,
          title: sec.title,
          courseCode: sec.courseCode,
          text: firstHalf,
        });
      }
      if (secondHalf) {
        chunks.push({
          id: `${sec.id}-b`,
          sectionId: sec.id,
          page: sec.page,
          chapter: sec.chapter,
          title: sec.title,
          courseCode: sec.courseCode,
          text: secondHalf,
        });
      }
    }
  }
  return chunks;
}

export function retrieveChunks(
  query: string,
  config: RetrievalConfig,
  sections: CurriculumSection[] = CURRICULUM_SECTIONS
): RetrievedChunk[] {
  const queryTerms = Array.from(new Set(tokenize(query)));
  if (queryTerms.length === 0) return [];

  const chunks = splitIntoChunks(sections, config.chunkSize);
  const N = chunks.length;
  const docTokensList = chunks.map((c) => {
    const combined = config.mode === 'hybrid'
      ? `${c.title} ${c.courseCode ?? ''} ${c.chapter} ${c.text}`
      : c.text;
    return tokenize(combined);
  });

  const avgdl =
    docTokensList.reduce((sum, toks) => sum + toks.length, 0) / Math.max(N, 1);

  const df = new Map<string, number>();
  for (const term of queryTerms) {
    let count = 0;
    for (const toks of docTokensList) {
      if (toks.includes(term)) count += 1;
    }
    df.set(term, count);
  }

  const k1 = 1.5;
  const b = 0.75;
  const scored: RetrievedChunk[] = [];

  for (let i = 0; i < N; i += 1) {
    const toks = docTokensList[i];
    const dl = toks.length;
    const tfMap = new Map<string, number>();
    for (const t of toks) {
      tfMap.set(t, (tfMap.get(t) ?? 0) + 1);
    }

    let bm25 = 0;
    const matchedTerms: string[] = [];
    const chunk = chunks[i];
    const titleLower = `${chunk.title} ${chunk.courseCode ?? ''}`.toLowerCase();

    for (const term of queryTerms) {
      const tf = tfMap.get(term) ?? 0;
      if (tf > 0) {
        matchedTerms.push(term);
        const docFreq = df.get(term) ?? 0;
        const idf = Math.log((N - docFreq + 0.5) / (docFreq + 0.5) + 1);
        bm25 += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * dl) / avgdl)));
      }
      if (config.mode === 'hybrid' && chunk.courseCode && term === chunk.courseCode.toLowerCase()) {
        bm25 += 4.5; // exact course code boost
      }
      if (config.mode === 'hybrid' && titleLower.includes(term)) {
        bm25 += 1.4; // heading boost
      }
    }

    if (bm25 <= 0) continue;

    // Normalize relative to query term coverage + BM25 magnitude
    const coverage = matchedTerms.length / queryTerms.length;
    const rawConfidence = Math.min(1, 0.55 * (1 - Math.exp(-bm25 / 6.5)) + 0.45 * coverage);

    scored.push({
      chunk,
      rawScore: Number(bm25.toFixed(3)),
      score: Number(rawConfidence.toFixed(3)),
      matchedTerms,
    });
  }

  scored.sort((a, bItem) => bItem.score - a.score || bItem.rawScore - a.rawScore);

  // Deduplicate exact same section in topK unless needed
  const seenSections = new Set<string>();
  const finalResults: RetrievedChunk[] = [];
  for (const item of scored) {
    if (seenSections.has(item.chunk.sectionId)) continue;
    seenSections.add(item.chunk.sectionId);
    finalResults.push(item);
    if (finalResults.length >= config.topK) break;
  }
  return finalResults;
}

export function answerQuestion(
  query: string,
  config: RetrievalConfig,
  sections: CurriculumSection[] = CURRICULUM_SECTIONS
): RagResponse {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const trimmed = query.trim();

  if (!trimmed) {
    return {
      query: '',
      abstained: true,
      confidence: 0,
      latencyMs: 0,
      answer: 'Please enter a question about the B.Tech AI & Data Science curriculum.',
      citations: [],
      retrieved: [],
      config,
    };
  }

  const retrieved = retrieveChunks(trimmed, config, sections);
  const topScore = retrieved[0]?.score ?? 0;

  // Check explicit out-of-scope lexical gate when running hybrid mode with threshold >= 0.35
  const looksOutOfScope =
    config.mode === 'hybrid' &&
    config.threshold >= 0.35 &&
    OUT_OF_SCOPE_PATTERNS.some((pattern) => pattern.test(trimmed));

  const abstained = retrieved.length === 0 || topScore < config.threshold || looksOutOfScope;
  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const latencyMs = Math.max(1, Math.round((end - start) * 10) / 10);

  if (abstained) {
    return {
      query: trimmed,
      abstained: true,
      confidence: looksOutOfScope ? Math.min(topScore, 0.22) : topScore,
      latencyMs,
      answer:
        'Not found in the curriculum document. The indexed 48-page AICTE B.Tech AI & Data Science reference covers program credits, course syllabi, prerequisites, evaluation rules, internships, capstone requirements, and lab hardware specs — not institutional fees, faculty HR policies, contact details, or exam dates.',
      citations: [],
      retrieved,
      config,
    };
  }

  // Synthesize a concise, grounded extractive answer strictly from top retrieved passages
  const queryTerms = new Set(tokenize(trimmed));
  const bestSentences: { text: string; page: number; overlap: number }[] = [];

  for (const item of retrieved.slice(0, 3)) {
    const sentences = item.chunk.text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [item.chunk.text];
    for (const s of sentences) {
      const stoks = tokenize(s);
      const overlap = stoks.reduce((acc, t) => acc + (queryTerms.has(t) ? 1 : 0), 0);
      if (overlap > 0 || bestSentences.length === 0) {
        bestSentences.push({ text: s.trim(), page: item.chunk.page, overlap });
      }
    }
  }

  bestSentences.sort((a, bItem) => bItem.overlap - a.overlap);
  const picked = bestSentences.slice(0, 2);
  const citedPages = Array.from(new Set(retrieved.slice(0, 3).map((r) => r.chunk.page))).sort(
    (a, bItem) => a - bItem
  );

  const answerLines = picked.map((p) => `${p.text} [p. ${p.page}]`).join(' ');

  return {
    query: trimmed,
    abstained: false,
    confidence: topScore,
    latencyMs,
    answer: answerLines,
    citations: citedPages,
    retrieved,
    config,
  };
}

export interface LiveEvalSummary {
  total: number;
  passed: number;
  accuracyPct: number;
  avgLatencyMs: number;
  easyPassed: number;
  hardPassed: number;
  unanswerableAbstained: number;
  perQuestion: {
    id: number;
    passed: boolean;
    abstained: boolean;
    topPage: number | null;
    confidence: number;
    latencyMs: number;
  }[];
}

export function runLiveBenchmark(
  config: RetrievalConfig,
  questions: EvaluationQuestion[] = EVALUATION_QUESTIONS,
  sections: CurriculumSection[] = CURRICULUM_SECTIONS
): LiveEvalSummary {
  let passed = 0;
  let easyPassed = 0;
  let hardPassed = 0;
  let unanswerableAbstained = 0;
  let totalLatency = 0;

  const perQuestion = questions.map((q) => {
    const res = answerQuestion(q.question, config, sections);
    totalLatency += res.latencyMs;

    let ok = false;
    if (q.difficulty === 'unanswerable') {
      ok = res.abstained;
      if (ok) unanswerableAbstained += 1;
    } else {
      const hitExpectedPage = res.citations.some((p) => q.expectedPages.includes(p));
      ok = !res.abstained && hitExpectedPage;
      if (ok && q.difficulty === 'easy') easyPassed += 1;
      if (ok && q.difficulty === 'hard') hardPassed += 1;
    }

    if (ok) passed += 1;

    return {
      id: q.id,
      passed: ok,
      abstained: res.abstained,
      topPage: res.retrieved[0]?.chunk.page ?? null,
      confidence: res.confidence,
      latencyMs: res.latencyMs,
    };
  });

  return {
    total: questions.length,
    passed,
    accuracyPct: Math.round((passed / Math.max(questions.length, 1)) * 100),
    avgLatencyMs: Number((totalLatency / Math.max(questions.length, 1)).toFixed(1)),
    easyPassed,
    hardPassed,
    unanswerableAbstained,
    perQuestion,
  };
}
