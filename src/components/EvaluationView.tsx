import { useMemo, useState } from 'react';
import { Download, Play, AlertTriangle } from 'lucide-react';
import {
  EVALUATION_QUESTIONS,
  REFERENCE_MODEL_BENCHMARK,
  WORST_FAILURES,
  type EvalVerdict,
  type QuestionDifficulty,
} from '../data/evaluationSet';
import { runLiveBenchmark, type LiveEvalSummary } from '../utils/rag';
import { buildEvaluationCsv, triggerTextDownload } from '../utils/submission';

function verdictText(v: EvalVerdict): string {
  if (v === 'pass') return 'Pass';
  if (v === 'hallucination') return 'Hallucinated';
  return 'Fail';
}

function verdictClass(v: EvalVerdict): string {
  if (v === 'pass') return 'text-emerald-400 font-medium';
  if (v === 'hallucination') return 'text-red-400 font-semibold';
  return 'text-amber-400 font-medium';
}

export function EvaluationView() {
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | QuestionDifficulty>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | 'changed' | 'failed'>('all');
  const [liveResult, setLiveResult] = useState<LiveEvalSummary | null>(null);

  const handleRunLive = () => {
    const res = runLiveBenchmark({
      mode: 'hybrid',
      chunkSize: 256,
      threshold: 0.42,
      topK: 4,
    });
    setLiveResult(res);
  };

  const filteredQuestions = useMemo(() => {
    return EVALUATION_QUESTIONS.filter((q) => {
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      if (outcomeFilter === 'changed' && q.baselineVerdict === q.improvedVerdict) return false;
      if (outcomeFilter === 'failed' && q.improvedVerdict === 'pass') return false;
      return true;
    });
  }, [difficultyFilter, outcomeFilter]);

  const liveById = useMemo(() => {
    const map = new Map<number, LiveEvalSummary['perQuestion'][number]>();
    if (liveResult) {
      for (const row of liveResult.perQuestion) map.set(row.id, row);
    }
    return map;
  }, [liveResult]);

  const base = REFERENCE_MODEL_BENCHMARK.baselineSummary;
  const imp = REFERENCE_MODEL_BENCHMARK.improvedSummary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-amber-400 font-medium">
            02. Measured Quality · 25-Question Ablation
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Benchmark Suite & Error Analysis
          </h2>
          <p className="mt-2 text-sm text-slate-400 max-w-2xl leading-relaxed">
            10 easy, 10 hard multi-hop, and 5 unanswerable trap questions testing accuracy,
            latency, RAM footprint, and hallucination rate before and after tuning retrieval.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRunLive}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Run In-Browser Check
          </button>
          <button
            type="button"
            onClick={() =>
              triggerTextDownload('evaluation_25_questions.csv', buildEvaluationCsv(), 'text/csv;charset=utf-8')
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#111A2E] border border-slate-700 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {liveResult && (
        <section className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-300">
              Live In-Browser Retrieval & Abstention Check Completed
            </p>
            <p className="text-xs text-slate-300 mt-1">
              Executed synchronously against all 25 test questions using Hybrid + 256-token chunks
              (threshold 0.42).
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 text-right shrink-0">
            <div>
              <p className="text-[11px] text-slate-400">Pass Rate</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-white">
                {liveResult.accuracyPct}% ({liveResult.passed}/{liveResult.total})
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Easy Hit</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-emerald-400">
                {liveResult.easyPassed}/10
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Hard Hit</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-emerald-400">
                {liveResult.hardPassed}/10
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Safe Abstain</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-amber-400">
                {liveResult.unanswerableAbstained}/5
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Before / After Ablation Table */}
      <section className="bg-[#111A2E] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-white">
            Before & After Ablation — {REFERENCE_MODEL_BENCHMARK.modelName}
          </h3>
          <span className="text-xs text-slate-400">Single-change retrieval & abstention tuning</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0C1322] text-left text-xs text-slate-400">
                <th className="py-2.5 px-6 font-medium">Metric</th>
                <th className="py-2.5 px-4 font-medium">Baseline (512t · Vector Only)</th>
                <th className="py-2.5 px-4 font-medium">Improved (256t · Hybrid + Gate)</th>
                <th className="py-2.5 px-6 font-medium text-right">Delta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              <tr>
                <td className="py-3 px-6 font-medium text-white">Overall Accuracy</td>
                <td className="py-3 px-4 font-mono tabular-nums text-slate-400">
                  {base.accuracyPct}% ({base.correct}/{base.total})
                </td>
                <td className="py-3 px-4 font-mono tabular-nums font-semibold text-emerald-400">
                  {imp.accuracyPct}% ({imp.correct}/{imp.total})
                </td>
                <td className="py-3 px-6 text-right font-mono tabular-nums text-emerald-400">
                  +20 pts
                </td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-white">Avg Response Time</td>
                <td className="py-3 px-4 font-mono tabular-nums text-slate-400">
                  {base.avgLatencyMs} ms
                </td>
                <td className="py-3 px-4 font-mono tabular-nums text-slate-200">
                  {imp.avgLatencyMs} ms
                </td>
                <td className="py-3 px-6 text-right font-mono tabular-nums text-emerald-400">
                  -240 ms
                </td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-white">Peak Memory Used</td>
                <td className="py-3 px-4 font-mono tabular-nums text-slate-400">
                  {base.peakRamGb.toFixed(1)} GB RAM
                </td>
                <td className="py-3 px-4 font-mono tabular-nums text-slate-200">
                  {imp.peakRamGb.toFixed(1)} GB RAM
                </td>
                <td className="py-3 px-6 text-right font-mono tabular-nums text-slate-400">
                  +0.2 GB
                </td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-white">Hallucination Rate</td>
                <td className="py-3 px-4 font-mono tabular-nums text-red-400">
                  {base.hallucinationRatePct}% ({base.hallucinationCount}/25)
                </td>
                <td className="py-3 px-4 font-mono tabular-nums font-semibold text-emerald-400">
                  {imp.hallucinationRatePct}% ({imp.hallucinationCount}/25)
                </td>
                <td className="py-3 px-6 text-right font-mono tabular-nums text-emerald-400">
                  -12 pts
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="px-6 py-3 bg-[#0C1322] border-t border-slate-800 text-xs text-slate-400">
          {REFERENCE_MODEL_BENCHMARK.disclosureNote}
        </p>
      </section>

      {/* Three Worst Failures */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <h3 className="text-base font-semibold text-white">
            Three Worst Failures & Next Engineering Fixes
          </h3>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {WORST_FAILURES.map((f) => (
            <div
              key={f.rank}
              className="bg-[#111A2E] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <p className="text-xs font-mono text-amber-400">
                  Failure #{f.rank} · Question {f.questionId}
                </p>
                <h4 className="text-sm font-semibold text-white">{f.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{f.whatHappened}</p>
              </div>
              <div className="space-y-2.5 pt-3 border-t border-slate-800">
                <p className="text-xs text-slate-300 leading-relaxed">
                  <span className="font-semibold text-white">Root cause:</span> {f.rootCause}
                </p>
                <p className="text-xs text-blue-200 bg-blue-500/10 border border-blue-500/20 rounded-lg p-2.5 leading-relaxed">
                  <span className="font-semibold text-blue-300">Next fix:</span> {f.nextFix}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Filterable 25-Question Table */}
      <section className="bg-[#111A2E] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-white">
            All 25 Test Questions ({filteredQuestions.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#070B14] border border-slate-800 rounded-lg">
              {(['all', 'easy', 'hard', 'unanswerable'] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficultyFilter(diff)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap capitalize cursor-pointer ${
                    difficultyFilter === diff
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#070B14] border border-slate-800 rounded-lg">
              {(
                [
                  { id: 'all', label: 'All outcomes' },
                  { id: 'changed', label: 'Improved' },
                  { id: 'failed', label: 'Still failing' },
                ] as const
              ).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setOutcomeFilter(o.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    outcomeFilter === o.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0C1322] text-left text-xs text-slate-400">
                <th className="py-2.5 px-4 font-medium w-12">ID</th>
                <th className="py-2.5 px-4 font-medium min-w-[260px]">Question & Ground Truth</th>
                <th className="py-2.5 px-4 font-medium">Baseline</th>
                <th className="py-2.5 px-4 font-medium">Improved</th>
                {liveResult && <th className="py-2.5 px-4 font-medium text-right">Browser Check</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 align-top">
              {filteredQuestions.map((q) => {
                const live = liveById.get(q.id);
                return (
                  <tr key={q.id} className="hover:bg-slate-800/35">
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500">
                      Q{q.id}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs text-slate-400 capitalize">
                        {q.difficulty} ·{' '}
                        {q.expectedPages.length
                          ? `Expected p. ${q.expectedPages.join(', ')}`
                          : 'Out of document'}
                      </p>
                      <p className="font-medium text-slate-100 mt-0.5">{q.question}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        <span className="font-medium text-slate-300">Truth:</span> {q.groundTruth}
                      </p>
                    </td>
                    <td className="py-3 px-4 max-w-[240px]">
                      <p className={`text-xs ${verdictClass(q.baselineVerdict)}`}>
                        {verdictText(q.baselineVerdict)} ·{' '}
                        <span className="font-mono tabular-nums text-slate-400">
                          {q.baselineLatencyMs} ms
                        </span>
                      </p>
                      <p className="text-xs text-slate-400 mt-1">{q.baselineAnswer}</p>
                    </td>
                    <td className="py-3 px-4 max-w-[240px]">
                      <p className={`text-xs ${verdictClass(q.improvedVerdict)}`}>
                        {verdictText(q.improvedVerdict)} ·{' '}
                        <span className="font-mono tabular-nums text-slate-400">
                          {q.improvedLatencyMs} ms
                        </span>
                      </p>
                      <p className="text-xs text-slate-300 mt-1">{q.improvedAnswer}</p>
                    </td>
                    {liveResult && live && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            live.passed ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {live.passed ? 'Pass' : 'Miss'}
                        </span>
                        <p className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                          {live.abstained ? 'Abstained' : `p. ${live.topPage ?? '-'}`} ·{' '}
                          {live.confidence.toFixed(2)}
                        </p>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
