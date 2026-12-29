import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Download,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { ENGINEERING_NOTE, PITCH_SLIDES } from '../data/pitchAndNote';
import { buildOnePageNoteMarkdown, triggerTextDownload } from '../utils/submission';

export function PitchAndNoteView() {
  const [slideIdx, setSlideIdx] = useState(0);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  const slide = PITCH_SLIDES[slideIdx];
  const fullScript = PITCH_SLIDES.map((s) => `[Slide ${s.number}: ${s.title}]\n${s.script}`).join(
    '\n\n'
  );
  const totalWordCount = PITCH_SLIDES.reduce(
    (sum, s) => sum + s.script.trim().split(/\s+/).length,
    0
  );

  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = window.setInterval(() => {
      setSecondsElapsed((prev) => {
        if (prev >= 180) {
          setTimerRunning(false);
          return 180;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(fullScript);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  return (
    <div className="space-y-12">
      {/* Executive Pitch Deck */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-amber-400 font-medium">
              05. Executive Briefing · 3-Minute Demo & Narrative
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Pitch Deck for Vice Chancellors & CTOs
            </h2>
            <p className="mt-2 text-sm text-slate-400 max-w-2xl leading-relaxed">
              Plain-language briefing explaining why on-device small language models protect
              institutional data under DPDP Act 2023, cut recurring cloud costs, and run offline.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyScript}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#111A2E] border border-slate-700 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedScript ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedScript ? 'Copied Script' : 'Copy Full Script'}
            </button>
            <button
              type="button"
              onClick={() =>
                triggerTextDownload(
                  'engineering_note.md',
                  buildOnePageNoteMarkdown(),
                  'text/markdown;charset=utf-8'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Note (.md)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          <div className="xl:col-span-7 bg-[#070B14] border border-slate-800 text-white rounded-xl p-6 sm:p-8 flex flex-col justify-between min-h-[340px]">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono">{slide.kicker}</span>
              <span className="font-mono tabular-nums">
                Slide {slide.number} / {PITCH_SLIDES.length}
              </span>
            </div>

            <div className="my-6 space-y-5">
              <div>
                <p className="text-xs font-medium text-amber-400 tracking-wide">{slide.title}</p>
                <h3 className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-balance">
                  {slide.headline}
                </h3>
              </div>
              <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
                {slide.bullets.map((b) => (
                  <li key={b} className="flex gap-2.5">
                    <span className="text-amber-400 select-none">•</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] text-slate-400">{slide.metricLabel}</p>
                <p className="text-lg font-mono tabular-nums font-semibold text-white">
                  {slide.metricValue}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous slide"
                  disabled={slideIdx === 0}
                  onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                  className="p-2 rounded-lg bg-[#111A2E] border border-slate-700 hover:bg-slate-800 disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next slide"
                  disabled={slideIdx === PITCH_SLIDES.length - 1}
                  onClick={() => setSlideIdx((i) => Math.min(PITCH_SLIDES.length - 1, i + 1))}
                  className="p-2 rounded-lg bg-[#111A2E] border border-slate-700 hover:bg-slate-800 disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="xl:col-span-5 bg-[#111A2E] border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-semibold text-white">Speaker Script</h3>
                  <p className="text-xs text-slate-400">
                    {totalWordCount} words total · ~{Math.round(totalWordCount / 140)} min natural pace
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono tabular-nums text-sm font-semibold text-amber-400 mr-1">
                    {formatTimer(secondsElapsed)} / 3:00
                  </span>
                  <button
                    type="button"
                    aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
                    onClick={() => setTimerRunning((r) => !r)}
                    className="p-1.5 rounded-md border border-slate-700 bg-[#070B14] hover:bg-slate-800 text-slate-200 cursor-pointer"
                  >
                    {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    aria-label="Reset timer"
                    onClick={() => {
                      setTimerRunning(false);
                      setSecondsElapsed(0);
                    }}
                    className="p-1.5 rounded-md border border-slate-700 bg-[#070B14] hover:bg-slate-800 text-slate-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="mt-4 text-sm text-slate-300 leading-relaxed">{slide.script}</p>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-800">
              <p className="text-xs text-slate-400 mb-2">Jump to slide</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {PITCH_SLIDES.map((s, idx) => (
                  <button
                    key={s.number}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border text-left transition-colors cursor-pointer ${
                      idx === slideIdx
                        ? 'bg-amber-500/15 border-amber-500/60 text-amber-300'
                        : 'bg-[#070B14] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {s.number}. {s.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Engineering Note & Week-One Roadmap */}
      <div id="roadmap" className="scroll-mt-24 pt-6 border-t border-slate-800 space-y-6">
        <div>
          <p className="text-xs text-blue-400 font-medium">
            06. Architecture Notes & Next Milestones
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Tools, Time Log & Week-One Build Plan
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#111A2E] border border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-white">Tools & Stack Used</h3>
            <div className="divide-y divide-slate-800">
              {ENGINEERING_NOTE.toolsUsed.map((item) => (
                <div key={item.tool} className="py-3 first:pt-1">
                  <p className="text-sm font-medium text-white">{item.tool}</p>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.where}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#111A2E] border border-slate-800 rounded-xl p-6">
              <h3 className="text-base font-semibold text-white mb-3">Estimated Time Breakdown</h3>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-slate-800">
                  {ENGINEERING_NOTE.timeBreakdown.map((t) => (
                    <tr key={t.phase}>
                      <td className="py-2 text-xs text-slate-300 pr-3">{t.phase}</td>
                      <td className="py-2 text-xs font-mono tabular-nums font-medium text-amber-400 text-right whitespace-nowrap">
                        {t.hours}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-[#111A2E] border border-slate-800 rounded-xl p-6">
              <h3 className="text-base font-semibold text-white mb-3">Week-One Pilot Roadmap</h3>
              <ol className="space-y-2.5 text-xs text-slate-300 leading-relaxed list-decimal list-inside">
                {ENGINEERING_NOTE.weekOnePlan.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
