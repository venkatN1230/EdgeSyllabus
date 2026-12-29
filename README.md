# EdgeSyllabus — On-Device AI Campus Assistant

An interactive 3D web application and engineering showcase for an **offline, citation-grounded AI assistant** built for Indian universities. It combines real-time **Three.js (WebGL PBR)** scenes, a live browser retrieval engine over a 48-page B.Tech AI & Data Science curriculum (163 credits), a 25-question evaluation benchmark, a 3D geo-positioned map of 25 private Indian universities, a Cloud vs. Edge cost & DPDP Act 2023 compliance calculator, and an executive pitch deck.

> **Privacy-first by design:** Zero paid APIs, zero outbound student or exam data, and exact page-level citations on every answer.

---

## Key Features

### 1. Interactive 3D Edge Compute Core (`Hero`)
- Procedural multi-part WebGL hardware sculpture featuring an anodized titanium chassis, 18-blade instanced heatsink array, silicon die texture (`QWEN 2.5 / 3B · Q4_K_M`), optical agent ring (`Vani / Medhara`), and horizontal brass DPDP firewall arcs.
- Includes raycast layer inspection, finish swatches, exploded-view slider, and mode presets (`Assembled`, `Exploded`, `Shield`, `Pipeline`).

### 2. Live Citation-Grounded Assistant (`Assistant`)
- Runs an interactive retrieval and abstention engine directly in the browser over the indexed 48-page AICTE-aligned B.Tech AI & DS syllabus (`curriculumCorpus.ts`).
- Switch between baseline (`512-token` vector-only, no gate) and improved (`256-token` hybrid BM25 + Vector RRF with confidence gate `≥ 0.42`) modes to observe citation precision and out-of-scope refusal behavior live.
- Includes downloadable local Python/Ollama repository artifacts (`app.py`, `eval.py`) for offline laptop execution via **Qwen2.5-3B-Instruct**.

### 3. 25-Question Evaluation Benchmark (`Benchmark`)
- Evaluates **10 easy**, **10 multi-hop hard**, and **5 unanswerable trap** questions with side-by-side baseline vs. improved ablations:
  - **Accuracy:** `68% (17/25)` → **`88% (22/25)`**
  - **Hallucination rate:** `16% (4/25)` → **`4% (1/25)`**
  - **Avg. latency:** `1,420 ms` → **`1,180 ms`**
  - **Peak RAM:** `4.1 GB` → `4.3 GB`
- Documents the **3 worst failures** (unanswerable fee hallucination, cross-page credit summation, partial-overlap abstention leak) and concrete engineering fixes.
- Run a real-time in-browser retrieval check across all 25 questions directly in the UI.

### 4. 3D India Campus Topology Map (`Campuses`)
- Extruded architectural 3D relief of mainland India displaying **25 private universities** geo-positioned by latitude/longitude and scaled dynamically by weighted fit score.
- Adjust the five scoring weights (AI Readiness, Student Scale, Lab Ecosystem, Budget Capacity, Regional Reach) to watch rankings and 3D tower heights update in real time.
- Default Top 5 hubs (connected by brass arcs): **VIT Vellore**, **SRM IST**, **BITS Pilani**, **Amrita**, and **Manipal**.

### 5. Cloud vs. Edge Cost & DPDP Compliance Calculator (`Calculator`)
- Compare annual LLM inference spend across campus presets (`10.5k`, `25k`, `50k` students) or custom sliders against frontier and mid-tier cloud APIs using transparent token and INR assumptions.
- Maps technical mitigations directly to **DPDP Act 2023**:
  - **Section 8(5):** Up to **₹250 crore** statutory penalty ceiling for failure of reasonable safeguards.
  - **Breach Reporting:** **72-hour** DPBI notification window.
  - **Section 9:** Verifiable parental consent requirements for K-12 minor data (`Coding Jr` / `Pratham AI`).
- Presents a **Reducate.ai ecosystem blueprint** connecting **PlantoOS & Medhara**, **Vani**, **Coding Pro AI Campus**, **ItsCredible** (offline AI viva → signed attestation → tamper-proof credential badge), and **Coding Jr / Pratham AI**.

### 6. Executive Pitch Deck & Engineering Note (`Pitch`)
- 6-slide, 3-minute Vice Chancellor / CTO pitch deck with spoken scripts and a built-in countdown timer.
- Engineering note summarizing tools used, time breakdown, and a concrete Week-One pilot roadmap.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide Icons
- **3D Graphics:** Three.js (WebGL PBR with procedural `CanvasTexture`, `InstancedMesh`, `RoomEnvironment` PMREM reflections, and raycasting)
- **Local Reference Runtime (exportable):** Ollama + `Qwen2.5-3B-Instruct` (`3.09B` params · `Q4_K_M` ~`2.5 GB` GGUF · `32K` context) + `bge-small-en-v1.5` (`33M`) + ChromaDB + Rank-BM25
- **Testing:** Node.js native test runner via `tsx`

---

## Getting Started

### Prerequisites
- **Node.js** `20+` (recommended) and `npm`

### Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (http://localhost:3000)
npm run dev
```

### Build, Type-Check & Test

```bash
# Type-check with TypeScript
npm run lint

# Run unit tests for RAG, university scoring, exports, and cost model
npx tsx --test src/utils/rag.test.ts src/utils/universities.test.ts src/utils/submission.test.ts src/utils/ecosystem.test.ts

# Create a production build
npm run build

# Preview the production build
npm run preview
```

---

## Project Structure

```text
├── index.html                        # HTML entry point & Obsidian Edge metadata
├── package.json                      # Dependencies and npm scripts
├── vite.config.ts                    # Vite + React + Tailwind configuration
├── tsconfig.json                     # TypeScript compiler configuration
└── src/
    ├── main.tsx                      # App bootstrap
    ├── index.css                     # Tailwind v4 tokens, scrollbar & slider styles
    ├── App.tsx                       # Shell navigation, hero, proof strip & view router
    ├── components/
    │   ├── AssistantView.tsx         # Live citation-grounded Q&A & repo export view
    │   ├── EvaluationView.tsx        # 25-question benchmark, ablation & failure analysis
    │   ├── UniversitiesView.tsx      # Weighted scorer table synced with 3D India map
    │   ├── CostAndEcosystemView.tsx  # Cloud vs. Edge calculator, DPDP table & ecosystem
    │   ├── PitchAndNoteView.tsx      # 6-slide pitch deck, timer & engineering note
    │   └── three/
    │       ├── EdgeCoreScene.tsx     # Interactive 3D Edge Compute Core sculpture
    │       └── IndiaCampusMap3D.tsx  # Extruded 3D India map & 25 campus towers
    ├── data/
    │   ├── curriculumCorpus.ts       # Indexed 48-page B.Tech AI & DS syllabus chunks
    │   ├── evaluationSet.ts          # 25 benchmark Q&As, ablations & 3 worst failures
    │   ├── universities.ts           # 25 private Indian universities (NIRF 2025, lat/lng)
    │   ├── ecosystem.ts              # Ecosystem nodes, cost formula & DPDP compliance data
    │   └── pitchAndNote.ts           # Pitch slides, speaker scripts & engineering note
    └── utils/
        ├── rag.ts                    # Hybrid BM25 + vector retrieval & abstention gate
        ├── universities.ts           # Weighted scoring & ranking utilities
        ├── submission.ts             # Downloadable local repo & dataset export helpers
        └── *.test.ts                 # Unit tests for core logic
```

---

## Public Research Sources

- **Model Specs:** `Qwen2.5-3B-Instruct` (`3.09B` parameters, `Q4_K_M` ~`2.5 GB`, `32K` context window)
- **Rankings:** **NIRF 2025** Engineering standings (e.g., BITS Pilani `#11`, SRM `#14`, VIT `#16`, SOA `#22`, Amrita `#23`, Thapar `#29`, Chandigarh University `#30`)
- **Regulation:** **India DPDP Act 2023** (Section 8(5) safeguards penalty ceiling, 72-hour breach notification mandate, Section 9 minor consent)
- **Ecosystem Context:** Public product portals for Reducate.ai, Planto.ai (`PlantoOS`, `Medhara`, `Vani`), Coding Pro, ItsCredible, and Coding Jr

---

## Notes on Environment Variables

The web showcase runs fully client-side with zero required API keys. See `.env.example` for optional hosting variables.
