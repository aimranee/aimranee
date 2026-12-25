// Draws the profile graphic: the stack as a stepped cross-section, with the
// test line running through every layer. Run `npm run build` after editing.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const HEADLINE = ['I build web applications end to end,', 'from the interface down to the database.'];
const TESTS = 'Tests through every layer: Vitest, Playwright';
const LAYERS = [
  { name: 'INTERFACE', tools: 'React · Next.js · Tailwind CSS' },
  { name: 'API', tools: 'Node.js · NestJS · Prisma' },
  { name: 'DATA', tools: 'PostgreSQL · Supabase' },
];

type Theme = 'light' | 'dark';

interface Palette {
  ink: string;
  accent: string;
  /** Fill and text colour per layer, shallowest first. */
  layers: { fill: string; text: string }[];
}

const PALETTES: Record<Theme, Palette> = {
  light: {
    ink: '#0f1114',
    accent: '#d9360f',
    layers: [
      { fill: '#e6e8eb', text: '#0f1114' },
      { fill: '#a9afb7', text: '#0f1114' },
      { fill: '#0f1114', text: '#ffffff' },
    ],
  },
  dark: {
    ink: '#f0f6fc',
    accent: '#ff6a3d',
    layers: [
      { fill: '#212833', text: '#f0f6fc' },
      { fill: '#3d4652', text: '#f0f6fc' },
      { fill: '#f0f6fc', text: '#0d1117' },
    ],
  },
};

const WIDTH = 856;
const EDGE = 16;
/** Each layer steps this far to the right of the one above. */
const STEP = 48;
const BAND = { top: 160, height: 92, gap: 6, width: WIDTH - 2 * EDGE - STEP * (LAYERS.length - 1) };
/** The test line, and the column of tool names that hangs off it. */
const LINE_X = 436;
const TOOLS_X = LINE_X + 22;
const ORIGIN_Y = 132;

const DISPLAY = "'Archivo Display','Arial Narrow',Arial,sans-serif";
const TEXT = "'Archivo Text',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

const ROOT = new URL('../', import.meta.url);
const font = async (name: string): Promise<string> =>
  (await readFile(new URL(`fonts/${name}.woff2`, ROOT))).toString('base64');

const fontFace = (family: string, weight: number, base64: string): string =>
  `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${base64}) format('woff2')}`;

function render(theme: Theme, fonts: { display: string; text: string }): string {
  const p = PALETTES[theme];
  const bandTop = (i: number): number => BAND.top + i * (BAND.height + BAND.gap);
  const bandMid = (i: number): number => bandTop(i) + BAND.height / 2;
  const lineEnd = bandMid(LAYERS.length - 1);
  const lineLength = lineEnd - ORIGIN_Y - 6;
  const height = bandTop(LAYERS.length - 1) + BAND.height + EDGE;

  const headline = HEADLINE.map(
    (line, i) => `<text x="${EDGE}" y="${46 + i * 42}" class="h" style="animation-delay:${i * 90}ms">${line}</text>`,
  );

  const bands = LAYERS.map((layer, i) => {
    const x = EDGE + i * STEP;
    const y = bandTop(i);
    const { fill, text } = p.layers[i];
    return `<g class="b" style="animation-delay:${180 + i * 130}ms">
<rect x="${x}" y="${y}" width="${BAND.width}" height="${BAND.height}" fill="${fill}"/>
<text x="${x + 22}" y="${y + 76}" class="d" fill="${text}">${layer.name}</text>
<text x="${TOOLS_X}" y="${bandMid(i) + 6}" font-size="18" fill="${text}">${layer.tools}</text>
</g>`;
  });

  const nodes = LAYERS.map(
    (_, i) =>
      `<circle class="n" style="animation-delay:${900 + i * 190}ms" cx="${LINE_X}" cy="${bandMid(i)}" r="6.5" fill="${p.accent}" stroke="${p.layers[i].fill}" stroke-width="3"/>`,
  );

  const alt = `${HEADLINE.join(' ')} ${LAYERS.map((l) => `${l.name}: ${l.tools}.`).join(' ')} ${TESTS}.`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" height="${height}" role="img" aria-labelledby="desc">
<desc id="desc">${alt}</desc>
<style>
${fontFace('Archivo Display', 900, fonts.display)}
${fontFace('Archivo Text', 500, fonts.text)}
text{font-family:${TEXT};font-weight:500}
.d{font-family:${DISPLAY};font-weight:900;font-size:86px}
.h{font-size:34px;fill:${p.ink};animation:fade .6s ease-out backwards}
.b{animation:settle .6s cubic-bezier(.2,.7,.2,1) backwards}
.t{animation:fade .5s .7s ease-out backwards}
.l{stroke-dasharray:${lineLength};animation:draw .8s .8s ease-in-out backwards}
.n{animation:fade .25s ease-out backwards}
@keyframes fade{from{opacity:0}}
@keyframes settle{from{opacity:0;transform:translateY(-14px)}}
@keyframes draw{from{stroke-dashoffset:${lineLength}}}
@media (prefers-reduced-motion:reduce){.h,.b,.t,.l,.n{animation:none}}
</style>
${headline.join('\n')}
${bands.join('\n')}
<g class="t">
<circle cx="${LINE_X}" cy="${ORIGIN_Y}" r="6" fill="none" stroke="${p.accent}" stroke-width="3"/>
<text x="${TOOLS_X}" y="${ORIGIN_Y + 6}" font-size="18" fill="${p.accent}">${TESTS}</text>
</g>
<line class="l" x1="${LINE_X}" y1="${ORIGIN_Y + 6}" x2="${LINE_X}" y2="${lineEnd}" stroke="${p.accent}" stroke-width="3"/>
${nodes.join('\n')}
</svg>
`;
}

const fonts = { display: await font('archivo-display'), text: await font('archivo-text') };
await mkdir(new URL('assets/', ROOT), { recursive: true });
for (const theme of ['light', 'dark'] as const) {
  await writeFile(new URL(`assets/stack-${theme}.svg`, ROOT), render(theme, fonts));
}
console.log('Drew assets/stack-light.svg and assets/stack-dark.svg');
