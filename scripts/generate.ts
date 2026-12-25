import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { assertSane, fetchCalendar } from '../src/contributions.ts';
import type { Calendar } from '../src/contributions.ts';
import { render } from '../src/render.ts';
import type { Fonts, Theme } from '../src/render.ts';

const ROOT = new URL('../', import.meta.url);
const DATA = new URL('data/calendar.json', ROOT);
const THEMES: Theme[] = ['light', 'dark'];

async function readStored(): Promise<Calendar | null> {
  try {
    return JSON.parse(await readFile(DATA, 'utf8')) as Calendar;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

async function loadCalendar(offline: boolean): Promise<Calendar> {
  const stored = await readStored();
  if (offline) {
    if (!stored) throw new Error('No data/calendar.json to render from; run without --offline first.');
    return stored;
  }

  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN;
  const login = process.env.PROFILE_LOGIN ?? process.env.GITHUB_REPOSITORY_OWNER;
  if (!token) throw new Error('Set GH_TOKEN (or GITHUB_TOKEN) to a GitHub token.');
  if (!login) throw new Error('Set PROFILE_LOGIN to the GitHub username to draw.');

  const fetched = await fetchCalendar(login, token);
  assertSane(stored, fetched);
  await mkdir(new URL('data/', ROOT), { recursive: true });
  await writeFile(DATA, `${JSON.stringify(fetched)}\n`);
  return fetched;
}

const readFont = async (weight: number): Promise<string> =>
  (await readFile(new URL(`fonts/profile-sans-${weight}.woff2`, ROOT))).toString('base64');

const calendar = await loadCalendar(process.argv.includes('--offline'));
const fonts: Fonts = { regular: await readFont(400), semibold: await readFont(600) };

await mkdir(new URL('assets/', ROOT), { recursive: true });
for (const theme of THEMES) {
  await writeFile(new URL(`assets/contributions-${theme}.svg`, ROOT), render(calendar, theme, fonts));
}
console.log(`Drew ${calendar.weeks.length} weeks (${calendar.total} contributions) for ${THEMES.join(' and ')} themes.`);
