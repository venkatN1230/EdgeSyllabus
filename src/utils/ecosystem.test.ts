import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCampusAiCost, formatInrCroreLakh } from '../data/ecosystem';

test('calculateCampusAiCost scales accurately and yields positive savings vs cloud', () => {
  const res = calculateCampusAiCost(25000, 10, 220);
  assert.equal(res.annualQueries, 55_000_000);
  assert.ok(res.frontierCloudAnnualInr > res.midCloudAnnualInr);
  assert.ok(res.midCloudAnnualInr > res.edgeAnnualInr);
  assert.equal(res.annualSavingsVsMidInr, res.midCloudAnnualInr - res.edgeAnnualInr);
});

test('formatInrCroreLakh formats lakhs and crores clearly', () => {
  assert.equal(formatInrCroreLakh(15_000_000), '₹1.50 Cr');
  assert.equal(formatInrCroreLakh(2_450_000), '₹24.5 L');
  assert.equal(formatInrCroreLakh(45_000), '₹45,000');
});
