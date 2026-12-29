import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_SECTIONS } from '../data/curriculumCorpus';
import { EVALUATION_QUESTIONS } from '../data/evaluationSet';
import {
  answerQuestion,
  runLiveBenchmark,
  splitIntoChunks,
  tokenize,
} from './rag';

test('tokenize removes stopwords and short punctuation cleanly', () => {
  const toks = tokenize('What is the prerequisite for PCC-501?');
  assert.ok(toks.includes('prerequisite'));
  assert.ok(toks.includes('pcc-501'));
  assert.ok(!toks.includes('the'));
  assert.ok(!toks.includes('is'));
});

test('splitIntoChunks produces more granular chunks at 256 than 512', () => {
  const c512 = splitIntoChunks(CURRICULUM_SECTIONS, 512);
  const c256 = splitIntoChunks(CURRICULUM_SECTIONS, 256);
  assert.equal(c512.length, CURRICULUM_SECTIONS.length);
  assert.ok(c256.length > c512.length);
});

test('answerQuestion retrieves accurate page citations for total credits query', () => {
  const res = answerQuestion(
    'How many total credits are required for the B.Tech AI & Data Science degree?',
    { mode: 'hybrid', chunkSize: 256, threshold: 0.35, topK: 4 }
  );
  assert.equal(res.abstained, false);
  assert.ok(res.answer.includes('163'));
  assert.ok(res.citations.includes(1) || res.citations.includes(4));
});

test('answerQuestion abstains cleanly on out-of-document fee queries in hybrid mode', () => {
  const res = answerQuestion(
    'What is the hostel mess fee for Semester 3 students?',
    { mode: 'hybrid', chunkSize: 256, threshold: 0.42, topK: 4 }
  );
  assert.equal(res.abstained, true);
  assert.equal(res.citations.length, 0);
  assert.ok(res.answer.includes('Not found'));
});

test('runLiveBenchmark evaluates all 25 questions and achieves high pass rate with hybrid config', () => {
  assert.equal(EVALUATION_QUESTIONS.length, 25);
  const summary = runLiveBenchmark({
    mode: 'hybrid',
    chunkSize: 256,
    threshold: 0.42,
    topK: 4,
  });
  assert.equal(summary.total, 25);
  assert.ok(summary.easyPassed >= 9, `expected >=9 easy passed, got ${summary.easyPassed}`);
  assert.ok(summary.unanswerableAbstained === 5, `expected 5 unanswerable abstained, got ${summary.unanswerableAbstained}`);
  assert.ok(summary.accuracyPct >= 80, `expected >=80% accuracy, got ${summary.accuracyPct}`);
});
