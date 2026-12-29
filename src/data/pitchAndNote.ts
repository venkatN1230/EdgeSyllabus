export interface PitchSlide {
  number: number;
  title: string;
  durationSec: number;
  kicker: string;
  headline: string;
  bullets: string[];
  metricLabel: string;
  metricValue: string;
  script: string;
}

export const PITCH_SLIDES: PitchSlide[] = [
  {
    number: 1,
    title: 'The Data Privacy Problem',
    durationSec: 25,
    kicker: 'Opening · 0:00–0:25',
    headline: 'Your syllabus, exams, and student records should never leave campus.',
    bullets: [
      'Most college AI wrappers send proprietary PDFs, question banks, and student PII to public cloud APIs.',
      'Under India’s DPDP Act 2023 (Section 8(5)), inadequate breach safeguards carry penalties up to ₹250 crore.',
      'Recurring per-token cloud bills scale linearly into crores across 25,000–50,000 seat campuses.',
    ],
    metricLabel: 'DPDP Penalty Ceiling',
    metricValue: 'Up to ₹250 Cr',
    script:
      'Every time a student or faculty member pastes an unpublished exam paper, thesis draft, or student record into a cloud chatbot, that data crosses your campus firewall. Under India’s DPDP Act 2023, universities are Data Fiduciaries facing breach-safeguard penalties up to ₹250 crore — plus a 72-hour DPBI reporting window and unpredictable per-token API bills as usage scales to tens of thousands of seats.',
  },
  {
    number: 2,
    title: 'On-Device Solution',
    durationSec: 30,
    kicker: 'Product · 0:25–0:55',
    headline: 'A citation-grounded assistant that runs 100% offline on a normal laptop.',
    bullets: [
      'Powered by Qwen2.5-3B-Instruct (3.09B params, Q4_K_M ~2.5 GB, 32K context) via Ollama.',
      'Answers strictly over the 48-page AICTE B.Tech AI & DS curriculum (163 credits).',
      'Every answer cites the exact page and passage — and refuses when a fact is absent.',
    ],
    metricLabel: 'Model Footprint',
    metricValue: '3.09B · ~2.5 GB',
    script:
      'So I built EdgeSyllabus — a working AI assistant that runs completely on the laptop with zero paid APIs and zero internet required. It indexes a 48-page B.Tech AI and Data Science curriculum locally and uses quantized Qwen2.5-3B-Instruct at 4-bit precision. Every answer shows the exact page it came from, so faculty can verify it in two seconds instead of trusting a black box.',
  },
  {
    number: 3,
    title: 'Reducate.ai & PlantoOS Fit',
    durationSec: 25,
    kicker: 'Product Fit · 0:55–1:20',
    headline: 'Bridges Vani/PlantoOS privacy, Coding Pro labs, and ItsCredible credentials.',
    bullets: [
      'Mirrors Planto.ai’s PlantoOS, Medhara compute layer, and Vani on-device local workspace agent.',
      'Deploys inside Coding Pro AI-enabled campuses for offline viva prep, labs, and exam audits.',
      'Original workflow: offline viva drafts stay local; verified scores issue tamper-proof ItsCredible badges.',
    ],
    metricLabel: 'External Calls',
    metricValue: '0 outbound',
    script:
      'This mirrors the exact edge-first thesis behind Planto.ai’s PlantoOS, Medhara layer, and Vani agent — running intelligence right beside local files with zero cloud leakage. Inside a Coding Pro AI-enabled campus, universities get offline lab copilots and automated viva checks, while completed assessments can issue tamper-proof ItsCredible blockchain credentials. The same air-gap even solves Section 9 minor-data rules for Coding Jr schools.',
  },
  {
    number: 4,
    title: 'Measured Accuracy & Ablation',
    durationSec: 35,
    kicker: 'Evidence · 1:20–1:55',
    headline: 'One targeted change moved accuracy from 68% to 88% and cut hallucinations 4x.',
    bullets: [
      'Tested on 25 questions: 10 easy, 10 multi-hop hard, and 5 unanswerable trap queries.',
      'Single change: 512→256 token chunks + Hybrid BM25/Vector RRF + 0.42 abstention gate.',
      'Unanswerable hallucination rate dropped from 16% (4/25) down to 4% (1/25).',
    ],
    metricLabel: 'Eval Accuracy',
    metricValue: '68% → 88%',
    script:
      'Instead of guessing that the assistant works, I tested it on 25 questions — including 10 hard multi-page questions and 5 trap questions whose answers are not in the document. Initially it scored 68% and invented tuition fees out of thin air. Tightening chunks to 256 tokens, adding hybrid keyword-plus-vector RRF search, and enforcing an abstention cutoff raised accuracy to 88% and cut hallucinations from 16% down to 4%.',
  },
  {
    number: 5,
    title: 'Top 5 Target Campuses',
    durationSec: 35,
    kicker: 'Market · 1:55–2:30',
    headline: '25 private universities mapped in 3D with verified NIRF 2025 standings.',
    bullets: [
      'Default Top 5: VIT Vellore (#16), SRM IST (#14), BITS Pilani (#11), Amrita (#23), and Manipal.',
      'Scale motion (VIT, SRM, CU #30, LPU) vs. Edge research leaders (BITS, Amrita, Thapar #29, Shiv Nadar).',
      'Scored live across AI readiness, student scale, lab ecosystem, budget capacity, and regional reach.',
    ],
    metricLabel: 'Universities Mapped',
    metricValue: '25 campuses',
    script:
      'To turn the technology into revenue, I mapped and scored 25 real private Indian universities using verified NIRF 2025 standings and public disclosures. High-scale campuses like VIT and SRM give immediate per-seat volume for Coding Pro AI exams, while research-intensive leaders like BITS Pilani, Amrita, and Manipal are ideal early flagships for on-device PlantoOS labs.',
  },
  {
    number: 6,
    title: 'Week-One Pilot Proposal',
    durationSec: 30,
    kicker: 'Close · 2:30–3:00',
    headline: 'Launch one air-gapped department pilot in under 10 minutes.',
    bullets: [
      'Day 1–2: Ingest one partner university’s actual syllabus PDF + academic regulation handbook.',
      'Day 3–4: Add SQLite credit calculator + local cross-encoder reranker to fix the 3 logged failures.',
      'Day 5: Wire optional ItsCredible badge proof and hand over a reproducible Dean/CTO benchmark.',
    ],
    metricLabel: 'Setup Time',
    metricValue: '< 10 min',
    script:
      'In week one with your team, I would swap in a partner university’s real syllabus, add a small cross-encoder reranker plus a deterministic table calculator to eliminate the remaining arithmetic errors, and ship a laptop-ready pilot that a Dean or CTO can verify offline in under ten minutes. Thank you — I look forward to walking through the live repo and 3D campus map.',
  },
];

export const ENGINEERING_NOTE = {
  toolsUsed: [
    {
      tool: 'Qwen2.5-3B-Instruct (3.09B params · Q4_K_M) via Ollama',
      where:
        'Open-weight <4B local LLM (~2.5 GB GGUF, 32K native context) powering the downloadable Python repository (app.py and eval.py) with zero paid API dependency.',
    },
    {
      tool: 'bge-small-en-v1.5 + ChromaDB + Rank-BM25',
      where:
        'Local dense embeddings and hybrid reciprocal-rank-fusion (RRF) retrieval pipeline mirrored in the live browser retrieval engine.',
    },
    {
      tool: 'Three.js (WebGL PBR) + React + TypeScript + Vite',
      where:
        'Powers the interactive 3D Edge Compute Core hero sculpture, the 3D geo-positioned India Campus Topology map, live cost calculator, benchmark suite, and exports.',
    },
    {
      tool: 'Public Regulatory & Institutional Sources',
      where:
        'NIRF 2025 Engineering/University rankings, DPDP Act 2023 statutory schedule, AICTE B.Tech AI & DS curriculum structure, and Reducate.ai / Planto.ai / ItsCredible public portals.',
    },
  ],
  timeBreakdown: [
    { phase: 'Ecosystem, DPDP Act & NIRF 2025 research', hours: '3.5 hrs' },
    { phase: 'Local RAG pipeline & runnable Ollama repository', hours: '4.5 hrs' },
    { phase: '25-question benchmark, ablation & failure analysis', hours: '3.5 hrs' },
    { phase: '25 private university dataset & weighted scoring model', hours: '4.0 hrs' },
    { phase: '3D Edge Core, 3D India map, cost model & pitch deck', hours: '4.5 hrs' },
  ],
  weekOnePlan: [
    'Replace the reference syllabus extract with an actual 60+ page partner university handbook using PyMuPDF and table-preserving chunking.',
    'Add a lightweight local cross-encoder reranker (ms-marco-MiniLM-L-6-v2, ~22 MB) to close the partial-overlap abstention gap observed on Question 25.',
    'Wire a deterministic SQLite/JSON calculator tool for credit sums, CGPA thresholds, and prerequisite graph traversal to fix Question 19.',
    'Prototype an offline-to-ItsCredible verification bridge: once a student passes a Coding Pro AI viva locally, emit a signed JSON attestation for badge issuance.',
  ],
};
