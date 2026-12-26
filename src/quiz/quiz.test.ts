import assert from 'node:assert/strict';
import { test } from 'node:test';
import { heroes } from '../heroes/heroes.ts';
import { questions, resolveQuiz } from './quiz.ts';

function everyAnswer(depth = 0): number[][] {
  if (depth === questions.length) return [[]];
  return questions[depth].options.flatMap((_, option) => everyAnswer(depth + 1).map((rest) => [option, ...rest]));
}

test('every dimension can be reached and none dominates', () => {
  const combinations = everyAnswer();
  const hits = new Map(heroes.map(({ id }) => [id, 0]));
  for (const answers of combinations) hits.set(resolveQuiz(answers), hits.get(resolveQuiz(answers))! + 1);
  for (const [id, count] of hits) {
    const share = count / combinations.length;
    assert.ok(share > 0.07 && share < 0.25, `${id}: ${(share * 100).toFixed(1)}%`);
  }
});

test('answering like one hero lands on that hero', () => {
  assert.equal(resolveQuiz([0, 0, 0, 0, 2]), 'spider-man-1610');
  assert.equal(resolveQuiz([1, 3, 1, 0, 0]), 'spider-man-90214');
  assert.equal(resolveQuiz([2, 2, 2, 1, 3]), 'spider-ham-8311');
});
