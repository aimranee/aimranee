// Draws the profile graphics. Run `npm run build` after editing.
//   stack      the stack as a stepped cross-section, with the test line through every layer
//   languages  the two languages most of the work is written in
//   contact    one more band, linked from the README
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const HEADLINE = ['I build web applications end to end,', 'from the interface down to the database.'];
const TESTS = 'Tests through every layer: Vitest, Playwright';
const LAYERS = [
  { name: 'INTERFACE', tools: 'React · Next.js · Tailwind CSS' },
  { name: 'API', tools: 'Java · Node.js · NestJS · Prisma' },
  { name: 'DATA', tools: 'PostgreSQL · Supabase' },
];
/** First entry is set across the full width, the second sits under it with both notes beside it. */
const LANGUAGES = [
  { name: 'TYPESCRIPT', note: 'TypeScript in the interface and in Node' },
  { name: 'JAVA', note: 'Java first on the back end' },
];
const CONTACT = { name: 'LINKEDIN', note: 'The quickest way to reach me' };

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
/** The accent line, and the column of notes that hangs off it. Shared by every graphic. */
const LINE_X = 436;
const NOTE_X = LINE_X + 22;
const ORIGIN_Y = 132;
/** Archivo's capital height, as a share of the font size. */
const CAP = 0.686;
/** Sized so the first language spans the graphic from edge to edge. */
const GIANT = 178;

const DISPLAY = "'Archivo Display','Arial Narrow',Arial,sans-serif";
const TEXT = "'Archivo Text',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const SETTLE = 'settle .6s cubic-bezier(.2,.7,.2,1) backwards';

type Fonts = { display: string; text: string };

const ROOT = new URL('../', import.meta.url);
const font = async (name: string): Promise<string> =>
  (await readFile(new URL(`fonts/${name}.woff2`, ROOT))).toString('base64');

const fontFace = (family: string, weight: number, base64: string): string =>
  `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${base64}) format('woff2')}`;

/** Wraps a graphic in the shared frame: fonts, base type styles and keyframes. */
function svg(o: { height: number; alt: string; fonts: Fonts; css: string; animated: string; body: string }): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${o.height}" width="${WIDTH}" height="${o.height}" role="img" aria-labelledby="desc">
<desc id="desc">${o.alt}</desc>
<style>
${fontFace('Archivo Display', 900, o.fonts.display)}
${fontFace('Archivo Text', 500, o.fonts.text)}
text{font-family:${TEXT};font-weight:500;font-size:18px}
.d{font-family:${DISPLAY};font-weight:900;font-size:86px}
${o.css}
@keyframes fade{from{opacity:0}}
@keyframes settle{from{opacity:0;transform:translateY(-14px)}}
@media (prefers-reduced-motion:reduce){${o.animated}{animation:none}}
</style>
${o.body}
</svg>
`;
}

function renderStack(p: Palette, fonts: Fonts): string {
  const bandTop = (i: number): number => BAND.top + i * (BAND.height + BAND.gap);
  const bandMid = (i: number): number => bandTop(i) + BAND.height / 2;
  const lineEnd = bandMid(LAYERS.length - 1);
  const lineLength = lineEnd - ORIGIN_Y - 6;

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
<text x="${NOTE_X}" y="${bandMid(i) + 6}" fill="${text}">${layer.tools}</text>
</g>`;
  });

  const nodes = LAYERS.map(
    (_, i) =>
      `<circle class="n" style="animation-delay:${900 + i * 190}ms" cx="${LINE_X}" cy="${bandMid(i)}" r="6.5" fill="${p.accent}" stroke="${p.layers[i].fill}" stroke-width="3"/>`,
  );

  return svg({
    height: bandTop(LAYERS.length - 1) + BAND.height + EDGE,
    alt: `${HEADLINE.join(' ')} ${LAYERS.map((l) => `${l.name}: ${l.tools}.`).join(' ')} ${TESTS}.`,
    fonts,
    css: `.h{font-size:34px;fill:${p.ink};animation:fade .6s ease-out backwards}
.b{animation:${SETTLE}}
.t{animation:fade .5s .7s ease-out backwards}
.l{stroke-dasharray:${lineLength};animation:draw .8s .8s ease-in-out backwards}
.n{animation:fade .25s ease-out backwards}
@keyframes draw{from{stroke-dashoffset:${lineLength}}}`,
    animated: '.h,.b,.t,.l,.n',
    body: `${headline.join('\n')}
${bands.join('\n')}
<g class="t">
<circle cx="${LINE_X}" cy="${ORIGIN_Y}" r="6" fill="none" stroke="${p.accent}" stroke-width="3"/>
<text x="${NOTE_X}" y="${ORIGIN_Y + 6}" fill="${p.accent}">${TESTS}</text>
</g>
<line class="l" x1="${LINE_X}" y1="${ORIGIN_Y + 6}" x2="${LINE_X}" y2="${lineEnd}" stroke="${p.accent}" stroke-width="3"/>
${nodes.join('\n')}`,
  });
}

function renderLanguages(p: Palette, fonts: Fonts): string {
  const cap = Math.round(GIANT * CAP);
  const gap = 18;
  const baseline = (i: number): number => EDGE + cap + i * (cap + gap);
  const [first, second] = LANGUAGES;
  // The notes share the second row: one level with the top of its capitals, one with the foot.
  const top = baseline(1) - cap;
  const noteY = [top + 30, baseline(1) - 30];

  const words = LANGUAGES.map(
    (language, i) =>
      `<text x="${EDGE}" y="${baseline(i)}" class="d g w" style="animation-delay:${i * 130}ms"${
        i === 0 ? ` textLength="${WIDTH - 2 * EDGE}"` : ''
      }>${language.name}</text>`,
  );

  const notes = LANGUAGES.map(
    (language, i) => `<g class="n" style="animation-delay:${420 + i * 130}ms">
<circle cx="${LINE_X}" cy="${noteY[i]}" r="6.5" fill="${p.accent}"/>
<text x="${NOTE_X}" y="${noteY[i] + 6}">${language.note}</text>
</g>`,
  );

  return svg({
    height: baseline(1) + EDGE,
    alt: `I work mostly in TypeScript and Java. ${first.note}. ${second.note}.`,
    fonts,
    css: `text{fill:${p.ink}}
.g{font-size:${GIANT}px}
.w{animation:${SETTLE}}
.n{animation:fade .4s ease-out backwards}`,
    animated: '.w,.n',
    body: `${words.join('\n')}
<line class="n" style="animation-delay:420ms" x1="${LINE_X}" y1="${noteY[0]}" x2="${LINE_X}" y2="${noteY[1]}" stroke="${p.accent}" stroke-width="3"/>
${notes.join('\n')}`,
  });
}

function renderContact(p: Palette, fonts: Fonts): string {
  const { fill, text } = p.layers[2];
  const mid = EDGE + BAND.height / 2;
  return svg({
    height: BAND.height + 2 * EDGE,
    alt: `${CONTACT.note}: LinkedIn.`,
    fonts,
    css: '',
    animated: '.none',
    body: `<rect x="${EDGE}" y="${EDGE}" width="${WIDTH - 2 * EDGE}" height="${BAND.height}" fill="${fill}"/>
<text x="${EDGE + 22}" y="${EDGE + 76}" class="d" fill="${text}">${CONTACT.name}</text>
<circle cx="${LINE_X}" cy="${mid}" r="6.5" fill="${p.accent}"/>
<text x="${NOTE_X}" y="${mid + 6}" fill="${text}">${CONTACT.note}</text>`,
  });
}

const GRAPHICS = { stack: renderStack, languages: renderLanguages, contact: renderContact };

const fonts: Fonts = { display: await font('archivo-display'), text: await font('archivo-text') };
await mkdir(new URL('assets/', ROOT), { recursive: true });
for (const [name, render] of Object.entries(GRAPHICS)) {
  for (const theme of ['light', 'dark'] as const) {
    await writeFile(new URL(`assets/${name}-${theme}.svg`, ROOT), render(PALETTES[theme], fonts));
  }
}
console.log(`Drew ${Object.keys(GRAPHICS).join(', ')} in light and dark`);
