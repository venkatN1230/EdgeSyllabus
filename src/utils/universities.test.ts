import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_WEIGHTS, UNIVERSITIES } from '../data/universities';
import {
  buildUniversitiesCsv,
  computeWeightedScore,
  escapeCsvCell,
  rankUniversities,
} from './universities';

test('dataset contains exactly 25 private Indian universities', () => {
  assert.equal(UNIVERSITIES.length, 25);
});

test('computeWeightedScore handles all-zero weights safely', () => {
  const score = computeWeightedScore(UNIVERSITIES[0], {
    aiReadiness: 0,
    studentScale: 0,
    labEcosystem: 0,
    budgetCapacity: 0,
    regionalReach: 0,
  });
  assert.equal(score, 0);
});

test('rankUniversities sorts descending and assigns sequential ranks 1..25', () => {
  const ranked = rankUniversities(UNIVERSITIES, DEFAULT_WEIGHTS);
  assert.equal(ranked.length, 25);
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[24].rank, 25);
  for (let i = 1; i < ranked.length; i += 1) {
    assert.ok(ranked[i - 1].weightedScore >= ranked[i].weightedScore);
  }
});

test('changing dominant weight to studentScale elevates SRM IST to #1', () => {
  const ranked = rankUniversities(UNIVERSITIES, {
    aiReadiness: 0,
    studentScale: 100,
    labEcosystem: 0,
    budgetCapacity: 0,
    regionalReach: 0,
  });
  assert.ok(ranked[0].name.includes('SRM'));
});

test('escapeCsvCell and buildUniversitiesCsv quote commas and double quotes properly', () => {
  assert.equal(escapeCsvCell('Chennai, TN'), '"Chennai, TN"');
  assert.equal(escapeCsvCell('He said "AI"'), '"He said ""AI"""');
  const csv = buildUniversitiesCsv(rankUniversities(UNIVERSITIES, DEFAULT_WEIGHTS));
  const lines = csv.split('\n');
  assert.equal(lines.length, 26); // header + 25 rows
});
