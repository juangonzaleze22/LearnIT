import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

import { chromium } from '@playwright/test';

const require = createRequire(import.meta.url);
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(scriptDir, '..');
const publicDir = path.join(clientDir, 'public');
const brandDir = path.join(publicDir, 'brand');
const resDir = path.join(clientDir, 'android', 'app', 'src', 'main', 'res');
const previewDir = path.resolve(clientDir, '..', '..', 'test-results', 'brand');

const colors = {
  violet: '#6C5CE7',
  cream: '#FFF8F0',
  coral: '#FF8A5B',
  gold: '#FFC94A',
  ink: '#241E4E',
  coralLine: '#7C342A',
};

const fredokaPackage = require.resolve('@fontsource/fredoka/package.json', {
  paths: [clientDir],
});
const fredokaPath = path.join(
  path.dirname(fredokaPackage),
  'files',
  'fredoka-latin-600-normal.woff2',
);
const fredokaData = await readFile(fredokaPath);
const fredokaLicense = await readFile(path.join(path.dirname(fredokaPackage), 'LICENSE'), 'utf8');
const fredokaFace = `
  @font-face {
    font-family: 'Fredoka';
    src: url('data:font/woff2;base64,${fredokaData.toString('base64')}') format('woff2');
    font-style: normal;
    font-weight: 600;
  }
`;

const paths = {
  outer:
    'M192 104C154 70 104 62 58 78C44 83 36 96 36 112V252C36 269 45 283 60 289L76 296L64 352L112 312C140 309 168 316 192 332C218 308 250 296 286 296H304C329 296 348 277 348 252V112C348 96 340 83 326 78C280 62 230 70 192 104Z',
  left: 'M192 104C154 70 104 62 58 78C44 83 36 96 36 112V252C36 269 45 283 60 289L76 296L64 352L112 312C140 309 168 316 192 332Z',
  right:
    'M192 104C230 70 280 62 326 78C340 83 348 96 348 112V252C348 277 329 296 304 296H286C250 296 218 308 192 332Z',
  leftLines: 'M78 142C102 134 126 134 150 141M78 190C102 182 126 182 150 189',
  rightLines: 'M234 141C258 134 282 134 306 142M234 189C258 182 282 182 306 190',
  spark:
    'M316 24C320 44 328 54 348 58C328 62 320 72 316 92C312 72 304 62 284 58C304 54 312 44 316 24Z',
};

function symbolContent({ outline = colors.violet } = {}) {
  return `
    <path d="${paths.outer}" fill="none" stroke="${outline}" stroke-width="12" stroke-linejoin="round"/>
    <path d="${paths.left}" fill="${colors.cream}"/>
    <path d="${paths.right}" fill="${colors.coral}"/>
    <path d="${paths.leftLines}" fill="none" stroke="${colors.violet}" stroke-width="13" stroke-linecap="round"/>
    <path d="${paths.rightLines}" fill="none" stroke="${colors.coralLine}" stroke-width="13" stroke-linecap="round"/>
    <path d="${paths.spark}" fill="${colors.gold}"/>
  `;
}

function symbolGroup(x, y, size, options) {
  return `<g transform="translate(${x} ${y}) scale(${size / 384})">${symbolContent(options)}</g>`;
}

function svgDocument(width, height, content, { font = false, title = 'LearnIt' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title">
  <title id="title">${title}</title>
  ${font ? `<defs><style>${fredokaFace}</style></defs>` : ''}
  ${content}
</svg>`;
}

function appIconSvg({ rounded = true, symbolScale = 0.75 } = {}) {
  const size = Math.round(512 * symbolScale);
  const offset = (512 - size) / 2;
  return svgDocument(
    512,
    512,
    `
      <rect width="512" height="512" rx="${rounded ? 142 : 0}" fill="${colors.violet}"/>
      ${symbolGroup(offset, offset, size)}
    `,
    { title: 'LearnIt — burbuja de conversación y libro abierto' },
  );
}

function lockupHorizontalSvg() {
  return svgDocument(
    700,
    240,
    `
      <rect x="24" y="24" width="192" height="192" rx="54" fill="${colors.violet}"/>
      ${symbolGroup(48, 48, 144)}
      <text x="258" y="155" fill="${colors.ink}" font-family="Fredoka, sans-serif" font-size="112" font-weight="600" letter-spacing="-4">LearnIt</text>
    `,
    { font: true, title: 'LearnIt' },
  );
}

function lockupStackedSvg() {
  return svgDocument(
    512,
    600,
    `
      <rect x="96" y="28" width="320" height="320" rx="90" fill="${colors.violet}"/>
      ${symbolGroup(136, 68, 240)}
      <text x="256" y="506" text-anchor="middle" fill="${colors.ink}" font-family="Fredoka, sans-serif" font-size="104" font-weight="600" letter-spacing="-4">LearnIt</text>
    `,
    { font: true, title: 'LearnIt' },
  );
}

function monoSymbolSvg() {
  return svgDocument(
    384,
    384,
    `
      <defs>
        <mask id="lines" maskUnits="userSpaceOnUse" x="0" y="0" width="384" height="384">
          <rect width="384" height="384" fill="white"/>
          <path d="${paths.leftLines}${paths.rightLines}" fill="none" stroke="black" stroke-width="13" stroke-linecap="round"/>
        </mask>
      </defs>
      <g fill="currentColor" mask="url(#lines)">
        <path d="${paths.outer}"/>
        <path d="${paths.spark}"/>
      </g>
    `,
    { title: 'LearnIt — símbolo monocromo' },
  );
}

function splashSvg(width, height) {
  const shortSide = Math.min(width, height);
  const symbolSize = Math.round(shortSide * 0.3);
  const fontSize = Math.round(shortSide * 0.1);
  const gap = Math.round(fontSize * 0.35);
  const groupHeight = symbolSize + gap + fontSize;
  const x = (width - symbolSize) / 2;
  const y = (height - groupHeight) / 2;
  return svgDocument(
    width,
    height,
    `
      <rect width="${width}" height="${height}" fill="${colors.cream}"/>
      ${symbolGroup(x, y, symbolSize)}
      <text x="${width / 2}" y="${y + symbolSize + gap + fontSize * 0.82}" text-anchor="middle" fill="${colors.ink}" font-family="Fredoka, sans-serif" font-size="${fontSize}" font-weight="600" letter-spacing="${-fontSize * 0.035}">LearnIt</text>
    `,
    { font: true, title: 'LearnIt' },
  );
}

function adaptiveForegroundSvg() {
  return svgDocument(108, 108, symbolGroup(21, 21, 66), {
    title: 'LearnIt — primer plano de ícono adaptativo',
  });
}

function roundIconSvg() {
  return svgDocument(
    512,
    512,
    `
      <circle cx="256" cy="256" r="256" fill="${colors.violet}"/>
      ${symbolGroup(64, 64, 384)}
    `,
    { title: 'LearnIt' },
  );
}

async function saveSvg(relativePath, svg) {
  const destination = path.join(publicDir, relativePath);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, `${svg}\n`, 'utf8');
}

const svgAssets = new Map([
  ['brand/learnit-symbol.svg', svgDocument(384, 384, symbolContent())],
  ['brand/learnit-app-icon.svg', appIconSvg()],
  ['brand/learnit-logo-horizontal.svg', lockupHorizontalSvg()],
  ['brand/learnit-logo-stacked.svg', lockupStackedSvg()],
  ['brand/learnit-symbol-mono.svg', monoSymbolSvg()],
  ['favicon.svg', appIconSvg()],
]);

for (const [relativePath, svg] of svgAssets) {
  await saveSvg(relativePath, svg);
}
await mkdir(brandDir, { recursive: true });
await writeFile(path.join(brandDir, 'FREDOKA-LICENSE.txt'), fredokaLicense, 'utf8');

await mkdir(previewDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1024, height: 1024 },
  deviceScaleFactor: 1,
});

async function rasterize(svg, destination, width, height) {
  await mkdir(path.dirname(destination), { recursive: true });
  await page.setViewportSize({ width, height });
  await page.setContent(
    `<!doctype html><html><head><style>html,body{margin:0;padding:0;background:transparent}svg{display:block}</style></head><body>${svg}</body></html>`,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.locator('svg').screenshot({
    path: destination,
    omitBackground: true,
    scale: 'css',
  });
  return readFile(destination);
}

async function rasterizePublic(relativePath, svg, width, height = width) {
  return rasterize(svg, path.join(publicDir, relativePath), width, height);
}

await rasterizePublic('favicon-16x16.png', appIconSvg(), 16);
await rasterizePublic('favicon-32x32.png', appIconSvg(), 32);
const icoImages = [];
for (const size of [16, 32, 48]) {
  icoImages.push({
    size,
    data: await rasterize(appIconSvg(), path.join(previewDir, `ico-${size}.png`), size, size),
  });
}
const icoHeader = Buffer.alloc(6);
icoHeader.writeUInt16LE(0, 0);
icoHeader.writeUInt16LE(1, 2);
icoHeader.writeUInt16LE(icoImages.length, 4);
const icoEntries = Buffer.alloc(16 * icoImages.length);
let icoOffset = icoHeader.length + icoEntries.length;
icoImages.forEach(({ size, data }, index) => {
  const offset = index * 16;
  icoEntries.writeUInt8(size === 256 ? 0 : size, offset);
  icoEntries.writeUInt8(size === 256 ? 0 : size, offset + 1);
  icoEntries.writeUInt16LE(1, offset + 4);
  icoEntries.writeUInt16LE(32, offset + 6);
  icoEntries.writeUInt32LE(data.length, offset + 8);
  icoEntries.writeUInt32LE(icoOffset, offset + 12);
  icoOffset += data.length;
});
await writeFile(
  path.join(publicDir, 'favicon.ico'),
  Buffer.concat([icoHeader, icoEntries, ...icoImages.map(({ data }) => data)]),
);

await rasterizePublic('apple-touch-icon.png', appIconSvg({ rounded: false }), 180);
await rasterizePublic('icons/icon-192.png', appIconSvg({ rounded: false }), 192);
await rasterizePublic('icons/icon-512.png', appIconSvg({ rounded: false }), 512);
await rasterizePublic(
  'icons/maskable-512.png',
  appIconSvg({ rounded: false, symbolScale: 0.62 }),
  512,
);

const launcherDensities = [
  ['mdpi', 48, 108],
  ['hdpi', 72, 162],
  ['xhdpi', 96, 216],
  ['xxhdpi', 144, 324],
  ['xxxhdpi', 192, 432],
];
for (const [density, legacySize, foregroundSize] of launcherDensities) {
  const folder = `mipmap-${density}`;
  await rasterize(
    appIconSvg(),
    path.join(resDir, folder, 'ic_launcher.png'),
    legacySize,
    legacySize,
  );
  await rasterize(
    roundIconSvg(),
    path.join(resDir, folder, 'ic_launcher_round.png'),
    legacySize,
    legacySize,
  );
  await rasterize(
    adaptiveForegroundSvg(),
    path.join(resDir, folder, 'ic_launcher_foreground.png'),
    foregroundSize,
    foregroundSize,
  );
}

const splashSizes = [
  ['drawable', 480, 320],
  ['drawable-land-mdpi', 480, 320],
  ['drawable-land-hdpi', 800, 480],
  ['drawable-land-xhdpi', 1280, 720],
  ['drawable-land-xxhdpi', 1600, 960],
  ['drawable-land-xxxhdpi', 1920, 1280],
  ['drawable-port-mdpi', 320, 480],
  ['drawable-port-hdpi', 480, 800],
  ['drawable-port-xhdpi', 720, 1280],
  ['drawable-port-xxhdpi', 960, 1600],
  ['drawable-port-xxxhdpi', 1280, 1920],
];
for (const [folder, width, height] of splashSizes) {
  await rasterize(splashSvg(width, height), path.join(resDir, folder, 'splash.png'), width, height);
}

const preview = svgDocument(
  1400,
  1000,
  `
    <rect width="1400" height="1000" rx="32" fill="#F6EFFB"/>
    <rect x="40" y="40" width="840" height="560" rx="36" fill="${colors.cream}"/>
    <rect x="920" y="40" width="440" height="560" rx="36" fill="#151129"/>
    <text x="80" y="100" fill="${colors.ink}" font-family="Fredoka, sans-serif" font-size="32" font-weight="600">LearnIt · Sistema de marca</text>
    <rect x="80" y="150" width="192" height="192" rx="54" fill="${colors.violet}"/>
    ${symbolGroup(104, 174, 144)}
    <text x="340" y="160" fill="#6E6486" font-family="Fredoka, sans-serif" font-size="22">Favicon / launcher</text>
    ${[
      [16, 340],
      [32, 384],
      [48, 448],
      [96, 532],
      [192, 660],
    ]
      .map(
        ([size, x]) =>
          `<g transform="translate(${x} ${350 - size}) scale(${size / 512})"><rect width="512" height="512" rx="142" fill="${colors.violet}"/>${symbolGroup(64, 64, 384)}</g>`,
      )
      .join('')}
    <text x="340" y="390" fill="${colors.ink}" font-family="Fredoka, sans-serif" font-size="22">16 · 32 · 48 · 96 · 192 px</text>
    <g transform="translate(80 480) scale(0.55)">
      <rect x="24" y="24" width="192" height="192" rx="54" fill="${colors.violet}"/>
      ${symbolGroup(48, 48, 144)}
      <text x="258" y="155" fill="${colors.ink}" font-family="Fredoka, sans-serif" font-size="112" font-weight="600" letter-spacing="-4">LearnIt</text>
    </g>
    <g transform="translate(980 110) scale(0.85)">${symbolContent({ outline: '#A99CFF' })}</g>
    <text x="1140" y="505" text-anchor="middle" fill="#F5F0FF" font-family="Fredoka, sans-serif" font-size="56" font-weight="600" letter-spacing="-2">LearnIt</text>
    <rect x="40" y="640" width="840" height="320" rx="36" fill="${colors.cream}"/>
    <g transform="translate(90 690) scale(0.55)">${symbolContent()}</g>
    <text x="330" y="800" fill="${colors.ink}" font-family="Fredoka, sans-serif" font-size="72" font-weight="600" letter-spacing="-3">LearnIt</text>
    <rect x="920" y="640" width="440" height="320" rx="36" fill="${colors.violet}"/>
    <clipPath id="circlePreview"><circle cx="1140" cy="800" r="126"/></clipPath>
    <g clip-path="url(#circlePreview)"><rect x="1014" y="674" width="252" height="252" fill="${colors.violet}"/></g>
    ${symbolGroup(1057, 717, 166, { outline: colors.violet })}
  `,
  { font: true, title: 'LearnIt — vista previa de marca' },
);
await rasterize(preview, path.join(previewDir, 'brand-preview.png'), 1400, 1000);
await rasterize(splashSvg(720, 1280), path.join(previewDir, 'splash-portrait.png'), 720, 1280);
await rasterize(splashSvg(1280, 720), path.join(previewDir, 'splash-landscape.png'), 1280, 720);

await browser.close();
console.log('LearnIt brand assets generated successfully.');
