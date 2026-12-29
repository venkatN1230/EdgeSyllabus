import { useState, type FormEvent } from 'react';
import { BookOpen, Download, Send, RotateCcw, Code2 } from 'lucide-react';
import {
  CORPUS_METADATA,
  CURRICULUM_SECTIONS,
  SUGGESTED_QUESTIONS,
} from '../data/curriculumCorpus';
import {
  answerQuestion,
  type ChunkSize,
  type RagResponse,
  type RetrievalMode,
} from '../utils/rag';
import {
  buildLocalAppPy,
  buildLocalEvalPy,
  buildLocalRepoReadme,
  buildQuestionsJson,
  buildRequirementsTxt,
  triggerTextDownload,
} from '../utils/submission';

export function AssistantView() {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<RetrievalMode>('hybrid');
  const [chunkSize, setChunkSize] = useState<ChunkSize>(256);
  const [threshold, setThreshold] = useState(0.42);
  const [history, setHistory] = useState<RagResponse[]>(() => [
    answerQuestion(
      'How many total credits are required for the B.Tech AI & Data Science degree?',
      { mode: 'hybrid', chunkSize: 256, threshold: 0.42, topK: 4 }
    ),
  ]);
  const [codeFile, setCodeFile] = useState<'none' | 'app' | 'eval'>('none');

  const runQuery = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const res = answerQuestion(trimmed, {
      mode,
      chunkSize,
      threshold,
      topK: 4,
    });
    setHistory((prev) => [res, ...prev].slice(0, 8));
    setQuery('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runQuery(query);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-amber-400 font-medium">
            01. On-Device Assistant · Zero Cloud API Calls
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {CORPUS_METADATA.shortTitle}
          </h2>
          <p className="mt-2 text-sm text-slate-400 max-w-2xl leading-relaxed">
            Interactive client-side retrieval assistant running locally in your browser with exact
            page citations and abstention gating. Download all 5 runnable Python/Ollama files to
            execute Qwen2.5-3B-Instruct locally in under 10 minutes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCodeFile((prev) => (prev === 'app' ? 'none' : 'app'))}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              codeFile === 'app'
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'text-slate-200 bg-[#111A2E] border-slate-700 hover:bg-slate-800'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            {codeFile === 'app' ? 'Hide app.py' : 'Preview app.py'}
          </button>
          <button
            type="button"
            onClick={() => setCodeFile((prev) => (prev === 'eval' ? 'none' : 'eval'))}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              codeFile === 'eval'
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'text-slate-200 bg-[#111A2E] border-slate-700 hover:bg-slate-800'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            {codeFile === 'eval' ? 'Hide eval.py' : 'Preview eval.py'}
          </button>
        </div>
      </div>

      {/* Downloadable Local GitHub Repo Strip */}
      <section className="bg-[#111A2E] border border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-white">
            Runnable Local Repository (Ollama · Qwen2.5-3B-Instruct Q4_K_M)
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            Download all 5 files into one folder and launch locally with zero paid API keys.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              triggerTextDownload('app.py', buildLocalAppPy(), 'text/x-python;charset=utf-8')
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            app.py
          </button>
          {[
            { name: 'eval.py', fn: buildLocalEvalPy, mime: 'text/x-python;charset=utf-8' },
            { name: 'questions_25.json', fn: buildQuestionsJson, mime: 'application/json;charset=utf-8' },
            { name: 'requirements.txt', fn: buildRequirementsTxt, mime: 'text/plain;charset=utf-8' },
            { name: 'README.md', fn: buildLocalRepoReadme, mime: 'text/markdown;charset=utf-8' },
          ].map((file) => (
            <button
              key={file.name}
              type="button"
              onClick={() => triggerTextDownload(file.name, file.fn(), file.mime)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#070B14] border border-slate-700 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {file.name}
            </button>
          ))}
        </div>
      </section>

      {codeFile !== 'none' && (
        <div className="bg-[#050810] text-slate-200 rounded-xl border border-slate-800 p-5 overflow-x-auto">
          <div className="flex items-center justify-between mb-3 text-xs text-slate-400">
            <span className="font-mono text-amber-400">
              {codeFile === 'app'
                ? 'app.py — Ollama (qwen2.5:3b-instruct-q4_K_M) + ChromaDB + BM25 RRF'
                : 'eval.py — Reproducible 25-Question Baseline vs. Improved Benchmark'}
            </span>
            <span>No paid API required</span>
          </div>
          <pre className="text-xs font-mono leading-relaxed whitespace-pre">
            {codeFile === 'app' ? buildLocalAppPy() : buildLocalEvalPy()}
          </pre>
        </div>
      )}

      {/* Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-5">
          <div className="bg-[#111A2E] border border-slate-800 rounded-xl p-5">
            <form onSubmit={handleSubmit} className="space-y-3">
              <label htmlFor="rag-question-input" className="block text-sm font-medium text-white">
                Ask a question over the 48-page curriculum
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="rag-question-input"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g., What are the prerequisites for Machine Learning (PCC-501)?"
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 bg-[#070B14] border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Ask Document
                </button>
              </div>
            </form>

            <div className="mt-4 pt-3 border-t border-slate-800">
              <p className="text-xs text-slate-400 mb-2">Suggested test queries</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUESTIONS.map((sq) => (
                  <button
                    key={sq}
                    type="button"
                    onClick={() => runQuery(sq)}
                    className="text-left text-xs text-slate-300 bg-[#070B14] hover:bg-slate-800 hover:text-amber-300 border border-slate-800 rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer"
                  >
                    {sq}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                Answers & Source Citations ({history.length})
              </h3>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear history
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="bg-[#111A2E] border border-slate-800 rounded-xl p-8 text-center">
                <p className="text-sm text-slate-400">
                  No questions asked yet. Pick a suggested query or type your own above.
                </p>
              </div>
            ) : (
              history.map((item, idx) => (
                <article
                  key={`${item.query}-${idx}`}
                  className="bg-[#111A2E] border border-slate-800 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-800">
                    <h4 className="text-sm font-semibold text-white">{item.query}</h4>
                    <p className="text-xs font-mono tabular-nums text-slate-400">
                      <span className={item.abstained ? 'text-amber-400' : 'text-emerald-400'}>
                        {item.abstained ? 'Abstained' : 'Grounded'}
                      </span>{' '}
                      · conf {item.confidence.toFixed(2)} · {item.latencyMs} ms ·{' '}
                      {item.config.mode} / {item.config.chunkSize}t
                    </p>
                  </div>

                  <div
                    className={`rounded-lg p-4 text-sm leading-relaxed border ${
                      item.abstained
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                        : 'bg-[#070B14] border-slate-800 text-slate-200'
                    }`}
                  >
                    <p>{item.answer}</p>
                    {item.citations.length > 0 && (
                      <p className="mt-2.5 text-xs font-mono text-blue-400">
                        Cited pages: {item.citations.map((p) => `p. ${p}`).join(', ')}
                      </p>
                    )}
                  </div>

                  {item.retrieved.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-slate-400 mb-2">
                        Retrieved passages ({item.retrieved.length})
                      </p>
                      <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg overflow-hidden">
                        {item.retrieved.map((r) => (
                          <div key={r.chunk.id} className="p-3 bg-[#0C1322]">
                            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                              <span className="font-medium text-slate-200">
                                Page {r.chunk.page} · {r.chunk.title}
                                {r.chunk.courseCode ? ` (${r.chunk.courseCode})` : ''}
                              </span>
                              <span className="font-mono tabular-nums text-slate-400">
                                score {r.score.toFixed(2)} · bm25 {r.rawScore.toFixed(2)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                              {r.chunk.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </div>

        {/* Right Controls */}
        <aside className="xl:col-span-4 space-y-5">
          <div className="bg-[#111A2E] border border-slate-800 rounded-xl p-5 space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-white">Retrieval Settings</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Adjust ablation parameters and re-run a query to inspect how citations and
                abstention respond.
              </p>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300 mb-2">Retrieval Method</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#070B14] border border-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setMode('bm25')}
                  className={`py-1.5 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'bm25' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  BM25 Only
                </button>
                <button
                  type="button"
                  onClick={() => setMode('hybrid')}
                  className={`py-1.5 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'hybrid' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Hybrid + Boost
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300 mb-2">Chunk Size</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#070B14] border border-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setChunkSize(512)}
                  className={`py-1.5 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    chunkSize === 512 ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  512 tokens (Base)
                </button>
                <button
                  type="button"
                  onClick={() => setChunkSize(256)}
                  className={`py-1.5 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    chunkSize === 256 ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  256 tokens (Tight)
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="abstention-slider" className="text-xs font-medium text-slate-300">
                  Abstention Gate Threshold
                </label>
                <span className="text-xs font-mono tabular-nums text-amber-400">
                  {threshold.toFixed(2)}
                </span>
              </div>
              <input
                id="abstention-slider"
                type="range"
                min={0.1}
                max={0.75}
                step={0.02}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="edge-slider w-full"
              />
              <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                <span>Permissive (0.10)</span>
                <span>Strict (0.75)</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 text-xs text-slate-400 space-y-1.5">
              <p className="font-medium text-slate-200">Verified Local Runtime</p>
              <p>
                Model: <span className="font-mono text-slate-300">Qwen2.5-3B (3.09B · Q4_K_M)</span>
              </p>
              <p>
                GGUF Weights: <span className="font-mono tabular-nums text-slate-300">~2.5 GB · 32K ctx</span>
              </p>
              <p>
                Embeddings: <span className="font-mono text-slate-300">bge-small-en-v1.5</span>
              </p>
            </div>
          </div>

          <div className="bg-[#111A2E] border border-slate-800 rounded-xl p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white mb-2">
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>Indexed Curriculum Sections</span>
            </div>
            <p className="text-xs text-slate-400 mb-3">
              {CURRICULUM_SECTIONS.length} structured sections spanning pages 1–
              {CORPUS_METADATA.pageCount}.
            </p>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-800 pr-1">
              {CURRICULUM_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => runQuery(`What is covered in ${sec.courseCode ?? sec.title}?`)}
                  className="w-full text-left py-2 hover:bg-slate-800/60 px-2 rounded transition-colors cursor-pointer"
                >
                  <p className="text-xs font-medium text-slate-200">
                    p. {sec.page} · {sec.title}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {sec.courseCode ? `${sec.courseCode} · ` : ''}
                    {sec.chapter}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
