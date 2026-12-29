import type { ScoringWeights, UniversityRecord } from '../data/universities';

export interface ScoredUniversity extends UniversityRecord {
  weightedScore: number; // 0 to 100
  rank: number;
}

export function computeWeightedScore(
  record: UniversityRecord,
  weights: ScoringWeights
): number {
  const totalWeight =
    weights.aiReadiness +
    weights.studentScale +
    weights.labEcosystem +
    weights.budgetCapacity +
    weights.regionalReach;

  if (totalWeight <= 0) return 0;

  const raw =
    record.scores.aiReadiness * weights.aiReadiness +
    record.scores.studentScale * weights.studentScale +
    record.scores.labEcosystem * weights.labEcosystem +
    record.scores.budgetCapacity * weights.budgetCapacity +
    record.scores.regionalReach * weights.regionalReach;

  // Scores are 0..10, convert cleanly to 0..100
  return Number(((raw / totalWeight) * 10).toFixed(1));
}

export function rankUniversities(
  records: UniversityRecord[],
  weights: ScoringWeights
): ScoredUniversity[] {
  const withScore = records.map((r) => ({
    ...r,
    weightedScore: computeWeightedScore(r, weights),
    rank: 0,
  }));

  withScore.sort((a, b) => {
    if (b.weightedScore !== a.weightedScore) return b.weightedScore - a.weightedScore;
    if (b.approxStudents !== a.approxStudents) return b.approxStudents - a.approxStudents;
    return a.name.localeCompare(b.name);
  });

  return withScore.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildUniversitiesCsv(rows: ScoredUniversity[]): string {
  const headers = [
    'Rank',
    'University',
    'City',
    'State',
    'Weighted Fit Score (0-100)',
    'NIRF / Public Standing',
    'Approx Student Strength',
    'AI Readiness (0-10)',
    'Student Scale (0-10)',
    'Lab Ecosystem (0-10)',
    'Budget Capacity (0-10)',
    'Regional Reach (0-10)',
    'Product Fit',
    'Public Source',
    'Why It Fits',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.rank,
        r.name,
        r.city,
        r.state,
        r.weightedScore.toFixed(1),
        r.nirfBand,
        r.approxStudents,
        r.scores.aiReadiness,
        r.scores.studentScale,
        r.scores.labEcosystem,
        r.scores.budgetCapacity,
        r.scores.regionalReach,
        r.productFit,
        r.publicSource,
        r.whyGoodFit,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n');
}
