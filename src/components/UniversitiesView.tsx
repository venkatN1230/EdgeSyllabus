import { useMemo, useState } from 'react';
import { Download, RotateCcw, Search } from 'lucide-react';
import {
  DEFAULT_WEIGHTS,
  SCORE_CRITERIA_EXPLANATION,
  UNIVERSITIES,
  type ScoringWeights,
} from '../data/universities';
import { buildUniversitiesCsv, rankUniversities } from '../utils/universities';
import { triggerTextDownload } from '../utils/submission';
import { IndiaCampusMap3D } from './three/IndiaCampusMap3D';

export function UniversitiesView() {
  const [weights, setWeights] = useState<ScoringWeights>(DEFAULT_WEIGHTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [stateFilter, setStateFilter] = useState('All States');
  const [fitFilter, setFitFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<number | null>(3); // Default highlight: VIT Vellore

  const rankedAll = useMemo(() => rankUniversities(UNIVERSITIES, weights), [weights]);
  const topFive = rankedAll.slice(0, 5);

  const states = useMemo(() => {
    const unique = Array.from(new Set(UNIVERSITIES.map((u) => u.state))).sort();
    return ['All States', ...unique];
  }, []);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rankedAll.filter((u) => {
      if (stateFilter !== 'All States' && u.state !== stateFilter) return false;
      if (fitFilter !== 'All' && u.productFit !== fitFilter) return false;
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.city.toLowerCase().includes(q) &&
        !u.state.toLowerCase().includes(q) &&
        !u.aiProgramFocus.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rankedAll, searchTerm, stateFilter, fitFilter]);

  const totalWeight =
    weights.aiReadiness +
    weights.studentScale +
    weights.labEcosystem +
    weights.budgetCapacity +
    weights.regionalReach;

  const updateWeight = (key: keyof ScoringWeights, val: number) => {
    setWeights((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-amber-400 font-medium">
            03. Market Research · 3D Geo-Spatial Dataset (NIRF 2025)
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white tracking-tight">
            25 Private Indian Universities Mapped in 3D
          </h2>
          <p className="mt-2 text-sm text-slate-400 max-w-2xl leading-relaxed">
            Every campus tower sits at its true latitude and longitude and resizes live as you
            adjust the 5 scoring weights. Click any 3D tower or table row to inspect NIRF 2025
            standing, student scale, and Reducate.ai product fit.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setWeights(DEFAULT_WEIGHTS)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#111A2E] border border-slate-700 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Weights
          </button>
          <button
            type="button"
            onClick={() =>
              triggerTextDownload(
                'top_25_private_universities_scored.csv',
                buildUniversitiesCsv(rankedAll),
                'text/csv;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Interactive 3D India Campus Topology Map */}
      <IndiaCampusMap3D
        universities={rankedAll}
        selectedId={selectedId}
        onSelect={(id) => setSelectedId(id)}
      />

      {/* Interactive Weight Sliders */}
      <section className="bg-[#111A2E] border border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold text-white">
            Scoring Rubric & Live Weights (Updates 3D Towers & Top 5)
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            Weight sum: {totalWeight}% (auto-normalized)
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-5">
          {SCORE_CRITERIA_EXPLANATION.map((c) => (
            <div key={c.key} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor={`weight-${c.key}`} className="text-xs font-medium text-slate-200 whitespace-nowrap">
                  {c.label}
                </label>
                <span className="text-xs font-mono tabular-nums text-amber-400">
                  {weights[c.key]}
                </span>
              </div>
              <input
                id={`weight-${c.key}`}
                type="range"
                min={0}
                max={50}
                step={5}
                value={weights[c.key]}
                onChange={(e) => updateWeight(c.key, Number(e.target.value))}
                className="edge-slider w-full"
              />
              <p className="text-[11px] text-slate-400 leading-snug">{c.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Top 5 Rationale Cards */}
      <section>
        <h3 className="text-base font-semibold text-white mb-3">Why These Top 5 Lead Right Now</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
          {topFive.map((u) => {
            const isSelected = selectedId === u.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => setSelectedId(u.id)}
                className={`text-left rounded-xl p-4 flex flex-col justify-between border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#18233C] border-amber-500/70'
                    : 'bg-[#111A2E] border-slate-800 hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-mono tabular-nums text-slate-400">#{u.rank}</span>
                    <span className="font-mono tabular-nums font-semibold text-amber-400">
                      {u.weightedScore.toFixed(1)}/100
                    </span>
                  </div>
                  <h4 className="mt-1.5 text-sm font-semibold text-white leading-snug">{u.name}</h4>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {u.city}, {u.state} · {u.nirfBand}
                  </p>
                  <p className="mt-2 text-xs text-slate-300 leading-relaxed">{u.whyGoodFit}</p>
                </div>
                <p className="mt-3 pt-2 border-t border-slate-800 text-[11px] font-medium text-blue-400">
                  {u.productFit}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filterable 25-Row Matrix */}
      <section className="bg-[#111A2E] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="uni-search" className="sr-only">
              Search universities
            </label>
            <input
              id="uni-search"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search university, city, or AI track..."
              className="w-full pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 bg-[#070B14] border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="uni-state-filter" className="sr-only">
              Filter by state
            </label>
            <select
              id="uni-state-filter"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium text-slate-200 bg-[#070B14] border border-slate-700 rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              {states.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <label htmlFor="uni-fit-filter" className="sr-only">
              Filter by product fit
            </label>
            <select
              id="uni-fit-filter"
              value={fitFilter}
              onChange={(e) => setFitFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium text-slate-200 bg-[#070B14] border border-slate-700 rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="All">All Product Fits</option>
              <option value="Coding Pro AI Campus">Coding Pro AI Campus</option>
              <option value="AI CoE + PlantoOS Lab">AI CoE + PlantoOS Lab</option>
              <option value="Coding Pro Placement Suite">Coding Pro Placement Suite</option>
            </select>
            <span className="text-xs font-mono tabular-nums text-slate-400 pl-1">
              {filteredRows.length}/25
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0C1322] text-left text-xs text-slate-400">
                <th className="py-2.5 px-4 font-medium w-12">Rank</th>
                <th className="py-2.5 px-4 font-medium min-w-[230px]">Institution & Location</th>
                <th className="py-2.5 px-3 font-medium text-right">Students</th>
                <th className="py-2.5 px-3 font-medium text-right">AI</th>
                <th className="py-2.5 px-3 font-medium text-right">Scale</th>
                <th className="py-2.5 px-3 font-medium text-right">Labs</th>
                <th className="py-2.5 px-3 font-medium text-right">Budget</th>
                <th className="py-2.5 px-3 font-medium text-right">Reach</th>
                <th className="py-2.5 px-4 font-medium text-right">Score</th>
                <th className="py-2.5 px-4 font-medium min-w-[180px]">Product Fit & Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-sm text-slate-400">
                    No universities match your current search and filter criteria.
                  </td>
                </tr>
              ) : (
                filteredRows.map((u) => {
                  const isSelected = selectedId === u.id;
                  return (
                    <tr
                      key={u.id}
                      onClick={() => setSelectedId(u.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#18233C]' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-400">
                        {u.rank}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-white">{u.name}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {u.city}, {u.state} · {u.nirfBand}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-300">
                        {u.approxStudents.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-400">
                        {u.scores.aiReadiness.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-400">
                        {u.scores.studentScale.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-400">
                        {u.scores.labEcosystem.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-400">
                        {u.scores.budgetCapacity.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-400">
                        {u.scores.regionalReach.toFixed(1)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-sm font-semibold text-amber-400">
                        {u.weightedScore.toFixed(1)}
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-xs font-medium text-blue-300">{u.productFit}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{u.publicSource}</p>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
