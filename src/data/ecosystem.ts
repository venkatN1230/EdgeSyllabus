export interface EcosystemNode {
  id: string;
  name: string;
  domain: string;
  layer: 'Campus Edge' | 'Agent Runtime' | 'Credential Trust' | 'K-12 Pipeline';
  audience: string;
  roleInBlueprint: string;
  publicSignal: string;
}

export const ECOSYSTEM_NODES: EcosystemNode[] = [
  {
    id: 'planto-os',
    name: 'PlantoOS & Medhara',
    domain: 'planto.ai',
    layer: 'Agent Runtime',
    audience: 'CTOs, CIOs & IT Leaders',
    roleInBlueprint:
      'Provides the agent runtime, role-based access control, and local memory substrate so department copilots stay inside campus firewalls.',
    publicSignal: 'Operating system for agentic workflows with zero-leakage governance.',
  },
  {
    id: 'vani',
    name: 'Vani On-Device Agent',
    domain: 'planto.ai',
    layer: 'Campus Edge',
    audience: 'Faculty, Students & Analysts',
    roleInBlueprint:
      'Mirrors EdgeSyllabus directly — reads active local workspace PDFs, keeps memory on disk, and answers offline using <4B quantized models.',
    publicSignal: 'Local disk memory & zero outbound cloud calls on student laptops.',
  },
  {
    id: 'coding-pro',
    name: 'Coding Pro AI Campus',
    domain: 'codingpro.online',
    layer: 'Campus Edge',
    audience: 'Vice Chancellors & Deans',
    roleInBlueprint:
      'Distribution engine across private Indian engineering universities: AI CoEs, B.Tech AI/DS tracks, automated viva exams, and mock interviews.',
    publicSignal: 'Higher-ed AI Centres of Excellence and placement readiness suites.',
  },
  {
    id: 'itscredible',
    name: 'ItsCredible (ex-ValidateMe)',
    domain: 'itscredible.com',
    layer: 'Credential Trust',
    audience: 'Registrars & Recruiters',
    roleInBlueprint:
      'Original integration: after an offline AI viva or capstone defense clears rubric checks, issue tamper-proof blockchain badges verifiable by recruiters.',
    publicSignal: 'Blockchain-backed certificates, offer letters, and agentic HR verification.',
  },
  {
    id: 'coding-jr',
    name: 'Coding Jr & Pratham AI',
    domain: 'codingjr.school',
    layer: 'K-12 Pipeline',
    audience: 'School Owners & Principals',
    roleInBlueprint:
      'Follow-on wedge for DPDP Act Section 9 compliance: schools teaching minors require verifiable parental consent — offline labs eliminate third-party child-data transfer.',
    publicSignal: 'K-12 coding & AI curriculum with virtual AI labs and teacher training.',
  },
];

export interface CostModelPreset {
  id: 'compact' | 'flagship' | 'mega';
  label: string;
  students: number;
  queriesPerDay: number;
  activeDaysPerYear: number;
}

export const COST_MODEL_PRESETS: CostModelPreset[] = [
  {
    id: 'compact',
    label: 'Thapar / PES (10k)',
    students: 10500,
    queriesPerDay: 8,
    activeDaysPerYear: 220,
  },
  {
    id: 'flagship',
    label: 'VIT / Amrita (25k)',
    students: 25000,
    queriesPerDay: 10,
    activeDaysPerYear: 220,
  },
  {
    id: 'mega',
    label: 'SRM / LPU (50k)',
    students: 50000,
    queriesPerDay: 12,
    activeDaysPerYear: 240,
  },
];

// Transparent public pricing assumptions (USD -> INR ~ ₹84/USD)
export const PRICING_ASSUMPTIONS = {
  inrPerUsd: 84,
  avgInputTokensPerQuery: 1450, // 4 retrieved chunks + system prompt + user question
  avgOutputTokensPerQuery: 260,
  frontierCloudInputUsdPerM: 2.5,
  frontierCloudOutputUsdPerM: 10.0,
  midCloudInputUsdPerM: 0.4,
  midCloudOutputUsdPerM: 1.6,
  // Local electricity / amortized edge laptop lab overhead per 1M queries (~₹0.002/query)
  edgeOverheadInrPerQuery: 0.004,
};

export interface CostComparison {
  annualQueries: number;
  frontierCloudAnnualInr: number;
  midCloudAnnualInr: number;
  edgeAnnualInr: number;
  annualSavingsVsMidInr: number;
  annualSavingsVsFrontierInr: number;
  perStudentFrontierInr: number;
  perStudentMidInr: number;
}

export function calculateCampusAiCost(
  students: number,
  queriesPerDay: number,
  activeDaysPerYear: number
): CostComparison {
  const safeStudents = Math.max(100, students);
  const annualQueries = safeStudents * queriesPerDay * activeDaysPerYear;
  const totalInM = (annualQueries * PRICING_ASSUMPTIONS.avgInputTokensPerQuery) / 1_000_000;
  const totalOutM = (annualQueries * PRICING_ASSUMPTIONS.avgOutputTokensPerQuery) / 1_000_000;

  const frontierUsd =
    totalInM * PRICING_ASSUMPTIONS.frontierCloudInputUsdPerM +
    totalOutM * PRICING_ASSUMPTIONS.frontierCloudOutputUsdPerM;
  const midUsd =
    totalInM * PRICING_ASSUMPTIONS.midCloudInputUsdPerM +
    totalOutM * PRICING_ASSUMPTIONS.midCloudOutputUsdPerM;

  const frontierCloudAnnualInr = Math.round(frontierUsd * PRICING_ASSUMPTIONS.inrPerUsd);
  const midCloudAnnualInr = Math.round(midUsd * PRICING_ASSUMPTIONS.inrPerUsd);
  const edgeAnnualInr = Math.round(annualQueries * PRICING_ASSUMPTIONS.edgeOverheadInrPerQuery);

  return {
    annualQueries,
    frontierCloudAnnualInr,
    midCloudAnnualInr,
    edgeAnnualInr,
    annualSavingsVsMidInr: Math.max(0, midCloudAnnualInr - edgeAnnualInr),
    annualSavingsVsFrontierInr: Math.max(0, frontierCloudAnnualInr - edgeAnnualInr),
    perStudentFrontierInr: Math.round(frontierCloudAnnualInr / safeStudents),
    perStudentMidInr: Math.round(midCloudAnnualInr / safeStudents),
  };
}

export function formatInrCroreLakh(inr: number): string {
  if (inr >= 10_000_000) {
    return `₹${(inr / 10_000_000).toFixed(2)} Cr`;
  }
  if (inr >= 100_000) {
    return `₹${(inr / 100_000).toFixed(1)} L`;
  }
  return `₹${inr.toLocaleString('en-IN')}`;
}

export const DPDP_COMPLIANCE_ROWS = [
  {
    clause: 'Section 8(5) · Reasonable Safeguards',
    exposure: 'Up to ₹250 Cr penalty ceiling',
    edgeMitigation: 'Unpublished exam banks, thesis drafts, and student PII stay on-device.',
  },
  {
    clause: 'Breach Reporting Mandate',
    exposure: '72-hour DPBI notification window',
    edgeMitigation: 'Zero centralized third-party prompt logs removes a major breach surface.',
  },
  {
    clause: 'Section 9 · Minors Data (K-12)',
    exposure: 'Verifiable parental consent required',
    edgeMitigation: 'Crucial for Coding Jr / Pratham AI labs — zero cross-border child data flow.',
  },
  {
    clause: 'UGC / AICTE Academic Integrity',
    exposure: 'Disclosed vs. hidden AI usage audits',
    edgeMitigation: 'Mandatory page citations + local audit logs align with institutional policies.',
  },
];
