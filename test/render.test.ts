import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Calendar, Day, Level } from '../src/contributions.ts';
import { render } from '../src/render.ts';

const DAY_MS = 86_400_000;

/** Consecutive days from `start`, split into Sunday-based weeks like GitHub's calendar. */
function calendarFrom(start: string, levels: Level[], name = 'Test'): Calendar {
  const weeks: Day[][] = [];
  levels.forEach((level, i) => {
    const date = new Date(Date.parse(`${start}T00:00:00Z`) + i * DAY_MS);
    if (weeks.length === 0 || date.getUTCDay() === 0) weeks.push([]);
    weeks.at(-1)!.push({ date: date.toISOString().slice(0, 10), count: level * 10, level });
  });
  return { name, total: levels.reduce<number>((sum, level) => sum + level * 10, 0), weeks };
}

const occurrences = (text: string, needle: string): number => text.split(needle).length - 1;

// Wednesday 2026-01-28 to Tuesday 2026-03-10: partial first and last weeks, two month changes.
const levels = Array.from({ length: 42 }, (_, i) => (i % 5) as Level);
const sample = calendarFrom('2026-01-28', levels, 'Ada <Lovelace> & Co');

test('render draws one cell per day plus the five legend cells', () => {
  const svg = render(sample, 'light');
  assert.equal(occurrences(svg, 'href="#c"'), 42 + 5);
  assert.equal(occurrences(svg, 'class="w"'), sample.weeks.length);
});

test('render places a partial first week on the right weekday rows', () => {
  const svg = render(sample, 'light');
  // The first day is a Wednesday (row 3), so its column starts at y=45, not y=0.
  const firstColumn = svg.slice(svg.indexOf('<g class="w"'), svg.indexOf('</g>', svg.indexOf('<g class="w"')));
  assert.equal(occurrences(firstColumn, 'href="#c"'), 4);
  assert.match(firstColumn, /y="45"/);
  assert.doesNotMatch(firstColumn, /y="0"/);
});

test('render colours cells by level', () => {
  const svg = render(sample, 'light');
  for (const level of [0, 1, 2, 3, 4]) {
    const expected = levels.filter((l) => l === level).length + 1; // plus the legend key
    assert.equal(occurrences(svg, `class="l${level}"/>`), expected);
  }
});

test('render labels months, reports the total and escapes the name', () => {
  const svg = render(sample, 'dark');
  assert.match(svg, />Feb</);
  assert.match(svg, />Mar</);
  assert.doesNotMatch(svg, />Jan</); // one column wide, too cramped to label
  assert.match(svg, new RegExp(`>${sample.total.toLocaleString('en-US')}</tspan> contributions in the last year<`));
  assert.match(svg, /Ada &lt;Lovelace&gt; &amp; Co/);
  assert.doesNotMatch(svg, /NaN|undefined/);
});

test('render embeds both font weights only when fonts are supplied', () => {
  const embedded = render(sample, 'light', { regular: 'AAAA', semibold: 'BBBB' });
  assert.equal(occurrences(embedded, '@font-face'), 2);
  assert.match(embedded, /font-weight:400;src:url\(data:font\/woff2;base64,AAAA\)/);
  assert.match(embedded, /font-weight:600;src:url\(data:font\/woff2;base64,BBBB\)/);
  assert.equal(occurrences(render(sample, 'light'), '@font-face'), 0);
});

test('render is deterministic, themes differ, and an empty calendar is refused', () => {
  assert.equal(render(sample, 'light'), render(sample, 'light'));
  assert.notEqual(render(sample, 'light'), render(sample, 'dark'));
  assert.throws(() => render({ name: 'x', total: 0, weeks: [] }, 'light'), /empty calendar/);
});
