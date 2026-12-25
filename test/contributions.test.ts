import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertSane, toLevel } from '../src/contributions.ts';
import type { Calendar } from '../src/contributions.ts';

const calendar = (total: number, weeks = 1): Calendar => ({
  name: 'Test',
  total,
  weeks: Array.from({ length: weeks }, () => [{ date: '2026-01-04', count: total, level: 1 as const }]),
});

test('toLevel maps GitHub quartile names to 0-4', () => {
  assert.deepEqual(
    ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'].map(toLevel),
    [0, 1, 2, 3, 4],
  );
});

test('toLevel rejects a level GitHub has not documented', () => {
  assert.throws(() => toLevel('FIFTH_QUARTILE'), /Unknown contribution level/);
});

test('assertSane accepts a first run, growth and a modest dip', () => {
  assert.doesNotThrow(() => assertSane(null, calendar(0)));
  assert.doesNotThrow(() => assertSane(calendar(100), calendar(120)));
  assert.doesNotThrow(() => assertSane(calendar(100), calendar(60)));
});

test('assertSane refuses a collapsed total or an empty calendar', () => {
  assert.throws(() => assertSane(calendar(200), calendar(80)), /fell from 200 to 80/);
  assert.throws(() => assertSane(null, calendar(10, 0)), /empty calendar/);
});
