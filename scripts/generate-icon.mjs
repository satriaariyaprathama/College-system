/**
 * Generates the Kuliah Hub (college-system) app icons (SVG, PNG, ICO).
 *
 * Design concept: "Academic Flight Compass & Scholar Crest"
 *   - Obsidian navy squircle base (#0F172A -> #070B14) with telemetry halo rings
 *   - Thin #3B82F6 flight-deck border (standard variant only)
 *   - Compass bezel (`#38BDF8` -> `#2563EB`) enclosing a faceted delta flight wing
 *   - Emerald (#34D399) compass hub + horizon nodes (open horizon instrument line)
 *   - Maskable variant is full-bleed: no rounded corners / border, all emblem
 *     geometry kept inside the central 80% safe zone (radius <= ~190px).
 *
 * Targets:
 *   - public/icon.svg, src/app/icon.svg
 *   - public/icon.png, src/app/icon.png, public/icon-512.png (512x512)
 *   - public/icon-192.png (192x192)
 *   - public/icon-maskable-192.png (192x192 maskable), public/icon-maskable-512.png (512x512 maskable)
 *   - public/apple-icon.png, src/app/apple-icon.png (180x180)
 *   - src/app/favicon.ico, public/favicon.ico (16, 32, 48 multi-resolution)
 */
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const appDir = join(rootDir, 'src', 'app');
const publicDir = join(rootDir, 'public');

const DEFS = `<defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#070B14" />
    </linearGradient>
    <linearGradient id="ringGrad" x1="118" y1="112" x2="394" y2="376" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="55%" stop-color="#3B82F6" />
      <stop offset="100%" stop-color="#2563EB" />
    </linearGradient>
    <linearGradient id="borderGrad" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.55" />
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.16" />
    </linearGradient>
    <linearGradient id="wingGrad" x1="256" y1="118" x2="256" y2="330" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#2563EB" />
    </linearGradient>
    <linearGradient id="horizonGrad" x1="150" y1="352" x2="362" y2="352" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#10B981" />
      <stop offset="50%" stop-color="#34D399" />
      <stop offset="100%" stop-color="#10B981" />
    </linearGradient>
    <radialGradient id="centerGlow" cx="256" cy="240" r="182" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#070B14" stop-opacity="0" />
    </radialGradient>
  </defs>`;

/** Emblem geometry: compass bezel, open-horizon instrument line, delta flight wing. */
const EMBLEM = `<!-- Compass bezel -->
  <circle cx="256" cy="244" r="132" stroke="url(#ringGrad)" stroke-width="16" />
  <!-- Open horizon: dark casing then emerald instrument line -->
  <path d="M140 352 H372" stroke="#070B14" stroke-width="30" stroke-linecap="round" />
  <path d="M152 352 H360" stroke="url(#horizonGrad)" stroke-width="15" stroke-linecap="round" />
  <!-- Emerald compass hub + horizon nodes -->
  <circle cx="196" cy="352" r="8" fill="#34D399" />
  <circle cx="316" cy="352" r="8" fill="#34D399" />
  <circle cx="256" cy="352" r="17" fill="#34D399" stroke="#070B14" stroke-width="6" />
  <circle cx="256" cy="352" r="6" fill="#D1FAE5" />
  <!-- Delta flight wing (north needle) with faceted right half -->
  <path d="M256 124 L344 322 L256 272 L168 322 Z" fill="url(#wingGrad)" />
  <path d="M256 124 L344 322 L256 272 Z" fill="#0B1120" fill-opacity="0.24" />
  <!-- Mortarboard inner bevel -->
  <path d="M256 158 L310 218 L256 278 L202 218 Z" stroke="#E0F2FE" stroke-opacity="0.26" stroke-width="5" fill="none" />`;

function buildStandardSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  ${DEFS}

  <!-- Obsidian squircle base + telemetry halo -->
  <rect width="512" height="512" rx="112" fill="url(#bgGrad)" />
  <circle cx="256" cy="240" r="182" fill="url(#centerGlow)" />
  <circle cx="256" cy="244" r="190" stroke="#3B82F6" stroke-opacity="0.10" stroke-width="5" stroke-dasharray="12 20" />
  <rect x="12" y="12" width="488" height="488" rx="100" stroke="url(#borderGrad)" stroke-width="6" />

  <!-- Academic Flight Compass & Scholar Crest -->
  <g>
  ${EMBLEM}
  </g>
</svg>`;
}

function buildMaskableSvg() {
  // Full-bleed background, no rounded corners or border. Emblem scaled to
  // 0.86 and re-centred so every element stays inside the 80% safe zone.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  ${DEFS}

  <!-- Full-bleed obsidian base (maskable) -->
  <rect width="512" height="512" fill="url(#bgGrad)" />
  <circle cx="256" cy="252" r="200" fill="url(#centerGlow)" />
  <circle cx="256" cy="252" r="182" stroke="#3B82F6" stroke-opacity="0.10" stroke-width="5" stroke-dasharray="12 20" />

  <!-- Academic Flight Compass & Scholar Crest (safe zone) -->
  <g transform="translate(256 256) scale(0.86) translate(-256 -244) translate(0 6)">
  ${EMBLEM}
  </g>
</svg>`;
}

async function buildIcons() {
  mkdirSync(appDir, { recursive: true });
  mkdirSync(publicDir, { recursive: true });

  const svgContent = buildStandardSvg();
  const maskableSvgContent = buildMaskableSvg();
  const svgBuffer = Buffer.from(svgContent);
  const maskableSvgBuffer = Buffer.from(maskableSvgContent);

  // 1. SVG files
  writeFileSync(join(appDir, 'icon.svg'), svgContent, 'utf-8');
  writeFileSync(join(publicDir, 'icon.svg'), svgContent, 'utf-8');
  console.log('✓ SVG saved: src/app/icon.svg');
  console.log('✓ SVG saved: public/icon.svg');

  // 2. 512x512 PNGs (standard)
  const png512Buffer = await sharp(svgBuffer).resize(512, 512).png().toBuffer();
  writeFileSync(join(appDir, 'icon.png'), png512Buffer);
  writeFileSync(join(publicDir, 'icon.png'), png512Buffer);
  writeFileSync(join(publicDir, 'icon-512.png'), png512Buffer);
  console.log('✓ PNG 512x512 saved: src/app/icon.png, public/icon.png, public/icon-512.png');

  // 3. 192x192 PNG (standard)
  const png192Buffer = await sharp(svgBuffer).resize(192, 192).png().toBuffer();
  writeFileSync(join(publicDir, 'icon-192.png'), png192Buffer);
  console.log('✓ PNG 192x192 saved: public/icon-192.png');

  // 4. Maskable PNGs (full-bleed)
  const maskable512Buffer = await sharp(maskableSvgBuffer).resize(512, 512).png().toBuffer();
  writeFileSync(join(publicDir, 'icon-maskable-512.png'), maskable512Buffer);
  console.log('✓ PNG 512x512 maskable saved: public/icon-maskable-512.png');

  const maskable192Buffer = await sharp(maskableSvgBuffer).resize(192, 192).png().toBuffer();
  writeFileSync(join(publicDir, 'icon-maskable-192.png'), maskable192Buffer);
  console.log('✓ PNG 192x192 maskable saved: public/icon-maskable-192.png');

  // 5. 180x180 Apple touch icons
  const appleBuffer = await sharp(svgBuffer).resize(180, 180).png().toBuffer();
  writeFileSync(join(appDir, 'apple-icon.png'), appleBuffer);
  writeFileSync(join(publicDir, 'apple-icon.png'), appleBuffer);
  console.log('✓ Apple touch icon 180x180 saved: src/app/apple-icon.png, public/apple-icon.png');

  // 6. Multi-resolution ICO (16x16, 32x32, 48x48)
  const icoSizes = [16, 32, 48];
  const icoImages = [];
  for (const size of icoSizes) {
    const buf = await sharp(svgBuffer).resize(size, size).png().toBuffer();
    icoImages.push({ size, buffer: buf });
  }

  const count = icoImages.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // 1 = ICO
  header.writeUInt16LE(count, 4); // Number of images

  let offset = 6 + count * 16;
  const entries = [];
  for (const img of icoImages) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(img.size, 0); // Width
    entry.writeUInt8(img.size, 1); // Height
    entry.writeUInt8(0, 2); // Color palette
    entry.writeUInt8(0, 3); // Reserved
    entry.writeUInt16LE(1, 4); // Color planes
    entry.writeUInt16LE(32, 6); // Bits per pixel
    entry.writeUInt32LE(img.buffer.length, 8); // Size of image data
    entry.writeUInt32LE(offset, 12); // Offset
    entries.push(entry);
    offset += img.buffer.length;
  }

  const icoBuffer = Buffer.concat([header, ...entries, ...icoImages.map((i) => i.buffer)]);
  writeFileSync(join(appDir, 'favicon.ico'), icoBuffer);
  writeFileSync(join(publicDir, 'favicon.ico'), icoBuffer);
  console.log('✓ ICO saved: src/app/favicon.ico, public/favicon.ico');

  console.log('\nAll Academic Flight Compass & Scholar Crest icons generated successfully!');
}

buildIcons().catch((err) => {
  console.error('Failed to generate icons:', err);
  process.exit(1);
});
