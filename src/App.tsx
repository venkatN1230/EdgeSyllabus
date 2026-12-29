import { useState } from 'react';
import { ArrowDownRight, ArrowRight, Menu, X } from 'lucide-react';
import { EdgeCoreScene } from './components/three/EdgeCoreScene';
import { AssistantView } from './components/AssistantView';
import { EvaluationView } from './components/EvaluationView';
import { UniversitiesView } from './components/UniversitiesView';
import { CostAndEcosystemView } from './components/CostAndEcosystemView';
import { PitchAndNoteView } from './components/PitchAndNoteView';
import { REFERENCE_MODEL_BENCHMARK } from './data/evaluationSet';
import { CORPUS_METADATA } from './data/curriculumCorpus';

const NAV_LINKS = [
  { href: '#assistant', label: 'Assistant' },
  { href: '#benchmark', label: 'Benchmark' },
  { href: '#universities', label: 'Campuses' },
  { href: '#economics', label: 'Calculator' },
  { href: '#pitch', label: 'Pitch' },
];

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#070B14]/95 border-b border-slate-800/90">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            EdgeSyllabus
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#assistant"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Try Live Demo
              <ArrowDownRight className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="md:hidden p-2 -mr-1.5 text-slate-300 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-800 bg-[#0C1322] px-4 py-3 flex flex-col gap-1"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={handleNavClick}
                className="px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 rounded-lg"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#assistant"
              onClick={handleNavClick}
              className="mt-1 px-3 py-2 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg text-center"
            >
              Try Live Demo
            </a>
          </nav>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* 3D Hero Section: Asymmetric Editorial + Interactive 3D Edge Core */}
        <section className="bg-[#070B14] border-b border-slate-800/80">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-5 space-y-6">
              <p className="text-xs font-medium text-amber-400 tracking-wide">
                On-Device AI · Zero Outbound Calls · DPDP Act 2023 Ready
              </p>
              <h1
                className="font-bold tracking-tight text-white text-balance leading-[1.06]"
                style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.45rem)' }}
              >
                Campus intelligence built to stay on the laptop.
              </h1>
              <p className="text-base text-slate-300 leading-relaxed max-w-lg">
                An air-gapped, citation-grounded AI assistant running{' '}
                <span className="text-white font-medium">Qwen2.5-3B-Instruct (3.09B · Q4_K_M)</span>{' '}
                locally over the {CORPUS_METADATA.pageCount}-page AICTE B.Tech AI & Data Science
                curriculum — benchmarked across 25 questions, mapped across 25 NIRF 2025 Indian
                private universities in 3D, and aligned with PlantoOS, Coding Pro, and ItsCredible.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <a
                  href="#assistant"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Open Live Assistant
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#universities"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-200 border border-slate-700 hover:bg-slate-800/70 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Explore 3D Campus Map
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <EdgeCoreScene />
            </div>
          </div>
        </section>

        {/* Key Quantitative Proof Strip */}
        <section className="bg-[#0C1322] border-b border-slate-800/80">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            <div>
              <p className="text-2xl sm:text-3xl font-mono tabular-nums font-bold text-amber-400">
                ₹0
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Cloud API token cost per query · 100% local runtime
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-mono tabular-nums font-bold text-emerald-400">
                {REFERENCE_MODEL_BENCHMARK.baselineSummary.accuracyPct}% →{' '}
                {REFERENCE_MODEL_BENCHMARK.improvedSummary.accuracyPct}%
              </p>
              <p className="mt-1 text-xs text-slate-400">
                25-question accuracy after hybrid RRF & abstention tuning
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-mono tabular-nums font-bold text-white">
                Up to ₹250 Cr
              </p>
              <p className="mt-1 text-xs text-slate-400">
                DPDP Act 2023 Sec. 8(5) breach penalty ceiling mitigated
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-mono tabular-nums font-bold text-blue-400">
                25 Campuses
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Real private universities mapped in 3D with NIRF 2025 ranks
              </p>
            </div>
          </div>
        </section>

        {/* Section 01: On-Device Assistant & Downloadable Ollama Repo */}
        <section id="assistant" className="scroll-mt-20 py-14 sm:py-20 bg-[#070B14] border-b border-slate-800/80">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <AssistantView />
          </div>
        </section>

        {/* Section 02: 25-Question Evaluation Benchmark */}
        <section id="benchmark" className="scroll-mt-20 py-14 sm:py-20 bg-[#0C1322] border-b border-slate-800/80">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <EvaluationView />
          </div>
        </section>

        {/* Section 03: 3D India Private University Topology Map & Weighted Scoring */}
        <section id="universities" className="scroll-mt-20 py-14 sm:py-20 bg-[#070B14] border-b border-slate-800/80">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <UniversitiesView />
          </div>
        </section>

        {/* Section 04: Cloud vs Edge Cost Calculator, DPDP Matrix & Ecosystem Blueprint */}
        <section id="economics" className="scroll-mt-20 py-14 sm:py-20 bg-[#0C1322] border-b border-slate-800/80">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <CostAndEcosystemView />
          </div>
        </section>

        {/* Section 05 & 06: Executive Pitch Deck & Architecture Notes */}
        <section id="pitch" className="scroll-mt-20 py-14 sm:py-20 bg-[#070B14]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <PitchAndNoteView />
          </div>
        </section>
      </main>

      {/* Quiet Website Footer */}
      <footer className="bg-[#050810] text-slate-400 border-t border-slate-800/90">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-base font-bold text-white">EdgeSyllabus</p>
            <p className="mt-1 text-xs text-slate-500 max-w-md">
              Built for privacy-first AI-enabled campuses using verified public disclosures (NIRF
              2025, DPDP Act 2023, AICTE model syllabus) and open-weight local models.
            </p>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-xs">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-slate-400 hover:text-white transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#roadmap"
              className="text-slate-400 hover:text-white transition-colors whitespace-nowrap"
            >
              Roadmap
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
