import { useMemo, useState } from 'react';
import {
  calculateCampusAiCost,
  COST_MODEL_PRESETS,
  DPDP_COMPLIANCE_ROWS,
  ECOSYSTEM_NODES,
  formatInrCroreLakh,
  PRICING_ASSUMPTIONS,
} from '../data/ecosystem';

export function CostAndEcosystemView() {
  const [students, setStudents] = useState(25000);
  const [queriesPerDay, setQueriesPerDay] = useState(10);
  const [activeDays, setActiveDays] = useState(220);

  const model = useMemo(
    () => calculateCampusAiCost(students, queriesPerDay, activeDays),
    [students, queriesPerDay, activeDays]
  );

  const maxCost = Math.max(model.frontierCloudAnnualInr, 1);
  const midPct = Math.max(4, (model.midCloudAnnualInr / maxCost) * 100);
  const edgePct = Math.max(1.2, (model.edgeAnnualInr / maxCost) * 100);

  return (
    <div className="space-y-12">
      {/* Cloud vs Edge Cost Calculator */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-amber-400">
              04. Economics & Compliance · DPDP Act 2023
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Cloud API Spend vs. Local Edge Inference
            </h2>
            <p className="mt-2 text-sm text-slate-400 max-w-2xl leading-relaxed">
              Model what a private Indian university spends annually sending syllabus and viva
              queries to metered cloud APIs versus running Qwen2.5-3B-Instruct locally across campus
              laptops.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#0C1322] border border-slate-800 p-1 rounded-lg shrink-0">
            {COST_MODEL_PRESETS.map((p) => {
              const active = students === p.students && queriesPerDay === p.queriesPerDay;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setStudents(p.students);
                    setQueriesPerDay(p.queriesPerDay);
                    setActiveDays(p.activeDaysPerYear);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Sliders */}
          <div className="lg:col-span-5 bg-[#111A2E] border border-slate-800 rounded-xl p-6 space-y-6 flex flex-col justify-between">
            <div className="space-y-5">
              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <label htmlFor="calc-students" className="text-xs font-medium text-slate-200">
                    Active Campus Students
                  </label>
                  <span className="font-mono tabular-nums text-sm font-semibold text-amber-400">
                    {students.toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  id="calc-students"
                  type="range"
                  min={1000}
                  max={50000}
                  step={500}
                  value={students}
                  onChange={(e) => setStudents(Number(e.target.value))}
                  className="edge-slider w-full"
                />
              </div>

              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <label htmlFor="calc-qpd" className="text-xs font-medium text-slate-200">
                    Queries per Student / Day
                  </label>
                  <span className="font-mono tabular-nums text-sm font-semibold text-amber-400">
                    {queriesPerDay} queries
                  </span>
                </div>
                <input
                  id="calc-qpd"
                  type="range"
                  min={2}
                  max={30}
                  step={1}
                  value={queriesPerDay}
                  onChange={(e) => setQueriesPerDay(Number(e.target.value))}
                  className="edge-slider w-full"
                />
              </div>

              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <label htmlFor="calc-days" className="text-xs font-medium text-slate-200">
                    Academic Days / Year
                  </label>
                  <span className="font-mono tabular-nums text-sm font-semibold text-amber-400">
                    {activeDays} days
                  </span>
                </div>
                <input
                  id="calc-days"
                  type="range"
                  min={140}
                  max={300}
                  step={10}
                  value={activeDays}
                  onChange={(e) => setActiveDays(Number(e.target.value))}
                  className="edge-slider w-full"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-400 leading-relaxed">
              Assumptions: {PRICING_ASSUMPTIONS.avgInputTokensPerQuery} input +{' '}
              {PRICING_ASSUMPTIONS.avgOutputTokensPerQuery} output tokens/query · USD/INR{' '}
              {PRICING_ASSUMPTIONS.inrPerUsd} · Frontier API $2.50/$10.00 per 1M tokens · Mid-tier
              $0.40/$1.60 per 1M tokens · Local energy overhead ₹
              {PRICING_ASSUMPTIONS.edgeOverheadInrPerQuery}/query.
            </div>
          </div>

          {/* Comparative Output */}
          <div className="lg:col-span-7 bg-[#111A2E] border border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-slate-800">
              <div>
                <p className="text-xs text-slate-400">Annual Query Volume</p>
                <p className="mt-1 text-xl font-mono tabular-nums font-bold text-white">
                  {(model.annualQueries / 1_000_000).toFixed(1)}M
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Saved vs. Mid-Tier Cloud</p>
                <p className="mt-1 text-xl font-mono tabular-nums font-bold text-emerald-400">
                  {formatInrCroreLakh(model.annualSavingsVsMidInr)}/yr
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Saved vs. Frontier Cloud</p>
                <p className="mt-1 text-xl font-mono tabular-nums font-bold text-amber-400">
                  {formatInrCroreLakh(model.annualSavingsVsFrontierInr)}/yr
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="text-slate-300 font-medium">Frontier Cloud LLM API</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {formatInrCroreLakh(model.frontierCloudAnnualInr)} / yr (₹
                    {model.perStudentFrontierInr}/student)
                  </span>
                </div>
                <div className="h-3 rounded bg-[#070B14] border border-slate-800 overflow-hidden">
                  <div className="h-full bg-red-500/80 transition-all duration-200" style={{ width: '100%' }} />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="text-slate-300 font-medium">Mid-Tier Cloud LLM API</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {formatInrCroreLakh(model.midCloudAnnualInr)} / yr (₹{model.perStudentMidInr}
                    /student)
                  </span>
                </div>
                <div className="h-3 rounded bg-[#070B14] border border-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-500/85 transition-all duration-200"
                    style={{ width: `${midPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="text-emerald-300 font-medium">
                    EdgeSyllabus (Local Qwen2.5-3B · Zero Outbound Calls)
                  </span>
                  <span className="font-mono tabular-nums text-emerald-400 font-semibold">
                    {formatInrCroreLakh(model.edgeAnnualInr)} / yr
                  </span>
                </div>
                <div className="h-3 rounded bg-[#070B14] border border-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-200"
                    style={{ width: `${edgePct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-800/80">
                    <th className="py-2 pr-4 font-medium w-[34%]">Regulatory Mandate</th>
                    <th className="py-2 pr-4 font-medium w-[28%]">Exposure</th>
                    <th className="py-2 font-medium">On-Device Mitigation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 align-top">
                  {DPDP_COMPLIANCE_ROWS.map((r) => (
                    <tr key={r.clause}>
                      <td className="py-2.5 pr-4 text-slate-200 font-medium leading-snug">
                        {r.clause}
                      </td>
                      <td className="py-2.5 pr-4 text-amber-400 font-mono leading-snug">
                        {r.exposure}
                      </td>
                      <td className="py-2.5 text-slate-400 leading-snug">{r.edgeMitigation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Original Reducate.ai Ecosystem Integration Blueprint */}
      <div className="space-y-5 pt-6 border-t border-slate-800/80">
        <div>
          <p className="text-xs font-medium text-blue-400">
            Ecosystem Architecture · Original Integration Concept
          </p>
          <h3 className="mt-1 text-xl sm:text-2xl font-bold text-white tracking-tight">
            How EdgeSyllabus Connects Across Reducate.ai & Planto.ai
          </h3>
          <p className="mt-1.5 text-sm text-slate-400 max-w-2xl leading-relaxed">
            Built specifically around public product surfaces — pairing local disk memory (Vani /
            PlantoOS) with higher-ed labs (Coding Pro), tamper-proof credentials (ItsCredible), and
            K-12 minor-data safety (Coding Jr).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {ECOSYSTEM_NODES.map((node, idx) => (
            <div
              key={node.id}
              className="bg-[#111A2E] border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-mono text-amber-400">
                  0{idx + 1}. {node.layer}
                </p>
                <h4 className="mt-1.5 text-sm font-semibold text-white">{node.name}</h4>
                <p className="text-[11px] font-mono text-slate-500 mt-0.5">{node.domain}</p>
                <p className="mt-2.5 text-xs text-slate-300 leading-relaxed">
                  {node.roleInBlueprint}
                </p>
              </div>
              <p className="pt-2.5 border-t border-slate-800 text-[11px] text-slate-400">
                Buyer: {node.audience}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
