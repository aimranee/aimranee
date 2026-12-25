import type { Calendar } from './contributions.ts';

export type Theme = 'light' | 'dark';

/** Base64-encoded WOFF2 files embedded so the text renders the same everywhere. */
export interface Fonts {
  regular: string;
  semibold: string;
}

const CELL = 12;
const PITCH = 15;
/** Left edge of the header; weekday labels sit between it and the grid. */
const EDGE = 16;
const LEFT = 48;
const TOP = 84;

// GitHub's own UI stack, led by the embedded subset of its typeface.
const SANS = "'Profile Sans',-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif";
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const WEEKDAYS: [row: number, label: string][] = [
  [1, 'Mon'],
  [3, 'Wed'],
  [5, 'Fri'],
];

interface Palette {
  ink: string;
  muted: string;
  /** GitHub's default contribution colours, from empty to busiest. */
  cells: [string, string, string, string, string];
}

const PALETTES: Record<Theme, Palette> = {
  light: {
    ink: '#1f2328',
    muted: '#59636e',
    cells: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
  },
  dark: {
    ink: '#f0f6fc',
    muted: '#9198a1',
    cells: ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'],
  },
};

const escapeXml = (text: string): string =>
  text.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c] ?? c);

const weekday = (date: string): number => new Date(`${date}T00:00:00Z`).getUTCDay();
const monthOf = (date: string): number => Number(date.slice(5, 7)) - 1;

const fontFace = (weight: number, base64: string): string =>
  `@font-face{font-family:'Profile Sans';font-weight:${weight};src:url(data:font/woff2;base64,${base64}) format('woff2')}`;

/** Columns that open a new month, dropping a leading label too cramped to fit. */
function monthLabels(weeks: Calendar['weeks']): { column: number; label: string }[] {
  const labels: { column: number; label: string }[] = [];
  weeks.forEach((week, column) => {
    const month = monthOf(week[0].date);
    if (column === 0 || month !== monthOf(weeks[column - 1][0].date)) labels.push({ column, label: MONTHS[month] });
  });
  if (labels.length > 1 && labels[1].column - labels[0].column < 3) labels.shift();
  return labels;
}

export function render(calendar: Calendar, theme: Theme, fonts?: Fonts): string {
  const { name, total, weeks } = calendar;
  if (weeks.length === 0) throw new Error('Cannot draw an empty calendar');

  const p = PALETTES[theme];
  const right = LEFT + weeks.length * PITCH - (PITCH - CELL);
  const width = right + EDGE;
  const legendY = TOP + 7 * PITCH + 12;
  const legendRight = right - 36;
  const height = legendY + CELL + 14;
  const count = total.toLocaleString('en-US');

  const columns = weeks.map((week, column) => {
    const cells = week
      .map((day) => `<use href="#c" y="${weekday(day.date) * PITCH}" class="l${day.level}"/>`)
      .join('');
    return `<g class="w" style="animation-delay:${column * 12}ms" transform="translate(${LEFT + column * PITCH} ${TOP})">${cells}</g>`;
  });

  const months = monthLabels(weeks).map(
    ({ column, label }) => `<text x="${LEFT + column * PITCH}" y="${TOP - 8}">${label}</text>`,
  );
  const weekdays = WEEKDAYS.map(
    ([row, label]) => `<text x="${EDGE}" y="${TOP + row * PITCH + CELL - 2}">${label}</text>`,
  );
  const legendCells = p.cells.map(
    (_, level) => `<use href="#c" x="${legendRight - (5 - level) * PITCH + (PITCH - CELL)}" y="${legendY}" class="l${level}"/>`,
  );

  const fontFaces = fonts ? `${fontFace(400, fonts.regular)}\n${fontFace(600, fonts.semibold)}\n` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="title desc">
<title id="title">${escapeXml(name)}</title>
<desc id="desc">Contribution graph: ${count} contributions in the last year.</desc>
<style>
${fontFaces}text{font-family:${SANS}}
.l0{fill:${p.cells[0]}}.l1{fill:${p.cells[1]}}.l2{fill:${p.cells[2]}}.l3{fill:${p.cells[3]}}.l4{fill:${p.cells[4]}}
.w{animation:rise .5s ease-out backwards}
@keyframes rise{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.w{animation:none}}
</style>
<defs><rect id="c" width="${CELL}" height="${CELL}" rx="2.5"/></defs>
<text x="${EDGE}" y="40" font-size="24" font-weight="600" fill="${p.ink}">${escapeXml(name)}</text>
<text x="${right}" y="40" font-size="14" fill="${p.muted}" text-anchor="end"><tspan font-weight="600" fill="${p.ink}">${count}</tspan> contributions in the last year</text>
<g font-size="12" fill="${p.muted}">
${months.join('')}
${weekdays.join('')}
<text x="${legendRight - 5 * PITCH - 4}" y="${legendY + CELL - 2}" text-anchor="end">Less</text>
<text x="${right}" y="${legendY + CELL - 2}" text-anchor="end">More</text>
</g>
${columns.join('\n')}
${legendCells.join('')}
</svg>
`;
}
