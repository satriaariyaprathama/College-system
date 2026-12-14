/**
 * Generates the Kuliah Hub (college-system) app icons (SVG, PNG, ICO).
 *
 * Design concept: "Scholar Trajectory Crest"
 *   - Deep obsidian squircle base (#111C33 -> #060A13) with soft telemetry halo
 *   - Diagonal ascending academic trajectory arc (#2563EB -> #38BDF8 -> #34D399)
 *   - Tilted faceted 2-tone mortarboard crest with emerald tassel node
 *   - Destination north goal star (#34D399 + #ECFDF5 core)
 *   - Maskable & Apple variants use full-bleed background with safe-zone scaling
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
      <stop offset="0%" stop-color="#111C33" />
      <stop offset="100%" stop-color="#060A13" />
    </linearGradient>
    <radialGradient id="centerGlow" cx="272" cy="236" r="210" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.28" />
      <stop offset="55%" stop-color="#0EA5E9" stop-opacity="0.09" />
      <stop offset="100%" stop-color="#060A13" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="borderGrad" x1="20" y1="20" x2="492" y2="492" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.65" />
      <stop offset="50%" stop-color="#3B82F6" stop-opacity="0.25" />
      <stop offset="100%" stop-color="#34D399" stop-opacity="0.35" />
    </linearGradient>
    <linearGradient id="arcGrad" x1="112" y1="364" x2="394" y2="146" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#2563EB" />
      <stop offset="52%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#34D399" />
    </linearGradient>
    <linearGradient id="capTopGrad" x1="145" y1="150" x2="355" y2="275" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#7DD3FC" />
      <stop offset="48%" stop-color="#3B82F6" />
      <stop offset="100%" stop-color="#1D4ED8" />
    </linearGradient>
    <linearGradient id="capBaseGrad" x1="190" y1="260" x2="310" y2="330" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1E3A8A" />
      <stop offset="100%" stop-color="#0F172A" />
    </linearGradient>
  </defs>`;

/** Emblem geometry: ascending trajectory arc, tilted scholar crest, emerald goal star. */
const EMBLEM = `<!-- Ascending academic trajectory arc -->
  <path d="M114 358 C176 382 288 334 384 158" stroke="#060A13" stroke-width="34" stroke-linecap="round" />
  <path d="M114 358 C176 382 288 334 384 158" stroke="url(#arcGrad)" stroke-width="18" stroke-linecap="round" />
  <circle cx="114" cy="358" r="11" fill="#3B82F6" stroke="#060A13" stroke-width="4" />
  <circle cx="182" cy="364" r="7" fill="#38BDF8" />

  <!-- Tilted Scholar Mortarboard + Wing Crest -->
  <g transform="rotate(-8 250 236)">
    <path d="M180 250 V294 C180 314 212 328 250 328 C288 328 320 314 320 294 V250" fill="url(#capBaseGrad)" stroke="#38BDF8" stroke-width="8" stroke-linejoin="round" />
    <path d="M250 144 L366 208 L250 270 L134 208 Z" stroke="#060A13" stroke-width="20" stroke-linejoin="round" />
    <path d="M250 144 L366 208 L250 270 L134 208 Z" fill="url(#capTopGrad)" stroke="#BAE6FD" stroke-opacity="0.55" stroke-width="4" stroke-linejoin="round" />
    <path d="M250 144 L366 208 L250 270 Z" fill="#0B1120" fill-opacity="0.22" />
    <path d="M250 172 L314 208 L250 244 L186 208 Z" stroke="#E0F2FE" stroke-opacity="0.34" stroke-width="4" fill="none" />
    <circle cx="250" cy="208" r="10" fill="#E0F2FE" />
    <path d="M258 210 L344 234 V288" stroke="#34D399" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="344" cy="295" r="12" fill="#34D399" stroke="#060A13" stroke-width="4" />
  </g>

  <!-- Destination North / Goal Spark Star -->
  <path d="M392 108 L402 134 L428 144 L402 154 L392 180 L382 154 L356 144 L382 134 Z" fill="#34D399" />
  <circle cx="392" cy="144" r="6" fill="#ECFDF5" />`;

function buildStandardSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  ${DEFS}

  <!-- Obsidian squircle base + telemetry halo -->
  <rect width="512" height="512" rx="116" fill="url(#bgGrad)" />
  <circle cx="272" cy="236" r="210" fill="url(#centerGlow)" />
  <circle cx="256" cy="256" r="186" stroke="#38BDF8" stroke-opacity="0.12" stroke-width="5" stroke-dasharray="14 18" />
  <rect x="12" y="12" width="488" height="488" rx="104" stroke="url(#borderGrad)" stroke-width="5" />

  <!-- Scholar Trajectory Crest -->
  <g>
  ${EMBLEM}
  </g>
</svg>`;
}

function buildMaskableSvg(scale = 0.84) {
  // Full-bleed background, no rounded corners or border. Scaled so all geometry
  // stays cleanly inside Android's 80% adaptive safe zone & iOS full-bleed square.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  ${DEFS}

  <!-- Full-bleed obsidian base -->
  <rect width="512" height="512" fill="url(#bgGrad)" />
  <circle cx="256" cy="256" r="210" fill="url(#centerGlow)" />
  <circle cx="256" cy="256" r="172" stroke="#38BDF8" stroke-opacity="0.12" stroke-width="5" stroke-dasharray="14 18" />

  <!-- Scholar Trajectory Crest (safe zone) -->
  <g transform="translate(256 256) scale(${scale}) translate(-256 -248)">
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

  // 5. 180x180 Apple touch icons (full-bleed so iOS clips cleanly without corner seams)
  const appleSvgBuffer = Buffer.from(buildMaskableSvg(0.9));
  const appleBuffer = await sharp(appleSvgBuffer).resize(180, 180).png().toBuffer();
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
