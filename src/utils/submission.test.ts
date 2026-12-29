import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEvaluationCsv,
  buildLocalEvalPy,
  buildOnePageNoteMarkdown,
  buildQuestionsJson,
  buildRequirementsTxt,
} from './submission';

test('buildEvaluationCsv produces header plus 25 question rows', () => {
  const csv = buildEvaluationCsv();
  const lines = csv.split('\n');
  assert.equal(lines.length, 26);
  assert.ok(lines[0].includes('Baseline Verdict'));
});

test('buildOnePageNoteMarkdown includes failures, tools, and week one roadmap', () => {
  const md = buildOnePageNoteMarkdown();
  assert.ok(md.includes('Tools & Stack Disclosure'));
  assert.ok(md.includes('Three Worst Failures'));
  assert.ok(md.includes('Week-One Roadmap'));
});

test('runnable local repo builders output valid questions JSON, requirements, and eval script', () => {
  const qs = JSON.parse(buildQuestionsJson());
  assert.equal(qs.length, 25);
  assert.ok(buildRequirementsTxt().includes('ollama'));
  assert.ok(buildRequirementsTxt().includes('psutil'));
  assert.ok(buildLocalEvalPy().includes('BEFORE VS AFTER SUMMARY'));
});
