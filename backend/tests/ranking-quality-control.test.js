import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { checkRankingReport } from '../src/services/quality-control.js';

function report() {
  return {
    version: 2, blockers: [], warnings: [], duplicates: [],
    sources: [{ id: randomUUID() }],
    narration: { required: false, audible: false },
    truePeak: -1.2
  };
}

test('ranking quality gate accepts a complete clean report', () => {
  assert.doesNotThrow(() => checkRankingReport(report()));
});

test('ranking quality gate rejects render, narration, freeze, black-frame and duplicate blockers', () => {
  const renderBlocker = report();
  renderBlocker.blockers.push('Audio clipping.');
  assert.throws(() => checkRankingReport(renderBlocker), /Audio clipping/);

  const narration = report();
  narration.narration.required = true;
  assert.throws(() => checkRankingReport(narration), /Required voiceover missing/);

  for (const warning of [
    'Check still footage at 1.20s.',
    'Check black footage at 2.40s.',
    'Repeated source selection.'
  ]) {
    const value = report();
    value.warnings.push(warning);
    assert.throws(() => checkRankingReport(value));
  }

  const duplicate = report();
  duplicate.duplicates.push([1, 2]);
  assert.throws(() => checkRankingReport(duplicate), /duplicate clips detected/);
});

test('ranking quality gate rejects incomplete source and quality reports', () => {
  const value = report();
  value.sources = [];
  assert.throws(() => checkRankingReport(value), /complete source and quality report/);
});
