/**
 * Generates the Kuliah Hub app icons (SVG, PNG, ICO).
 *
 * Design concept: "The Scholar Book & Cap"
 *   - Dark Obsidian Squircle Base (#0F172A -> #070B14)
 *   - Precision Gradient Border & Ambient Center Glow
 *   - Top Half: Executive Mortarboard Cap (Graduation Diamond Roof #60A5FA -> #2563EB)
 *   - Central Hub Node & Graduation Tassel (#34D399 / #10B981)
 *   - Bottom Half: Open Scholar Book (#38BDF8 -> #0284C7 & #34D399 -> #059669)
 *
 * Targets:
 *   - public/icon.svg, src/app/icon.svg
 *   - public/icon.png, src/app/icon.png (512x512)
 *   - public/icon-192.png (192x192)
 *   - public/icon-512.png (512x512)
 *   - public/apple-icon.png, src/app/apple-icon.png (180x180)
 *   - src/app/favicon.ico
 */
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const appDir = join(rootDir, 'src', 'app');
const publicDir = join(rootDir, 'public');

const SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#070B14" />
    </linearGradient>
    <linearGradient id="borderGrad" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#1E293B" stop-opacity="0.2" />
    </linearGradient>
    <linearGradient id="capGrad" x1="256" y1="78" x2="256" y2="262" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#60A5FA" />
      <stop offset="100%" stop-color="#2563EB" />
    </linearGradient>
    <linearGradient id="bookLeftGrad" x1="116" y1="252" x2="246" y2="416" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#0284C7" />
    </linearGradient>
    <linearGradient id="bookRightGrad" x1="396" y1="252" x2="266" y2="416" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#34D399" />
      <stop offset="100%" stop-color="#059669" />
    </linearGradient>
    <radialGradient id="centerGlow" cx="256" cy="220" r="190" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#070B14" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- 1. Dark Obsidian Squircle Base -->
  <rect width="512" height="512" rx="116" fill="url(#bgGrad)" />
  <circle cx="256" cy="220" r="190" fill="url(#centerGlow)" />
  <rect x="14" y="14" width="484" height="484" rx="104" fill="none" stroke="url(#borderGrad)" stroke-width="6" />

  <!-- 2. BOTTOM HALF: Open Scholar Book (Knowledge & Portfolio Pages) -->
  <!-- Left Book Wing -->
  <path d="M116 258 C164 258, 214 276, 244 304 L244 418 C214 390, 164 374, 116 374 Z" fill="url(#bookLeftGrad)" />
  <!-- Right Book Wing -->
  <path d="M396 258 C348 258, 298 276, 268 304 L268 418 C298 390, 348 374, 396 374 Z" fill="url(#bookRightGrad)" />
  <!-- Subtle Book Spine Base Curve -->
  <path d="M148 412 C192 412, 232 424, 256 438 C280 424, 320 412, 364 412" stroke="#38BDF8" stroke-opacity="0.45" stroke-width="10" stroke-linecap="round" fill="none" />

  <!-- 3. TOP HALF: Executive Mortarboard Cap (Graduation Diamond Roof) -->
  <path d="M256 78 L440 170 L256 262 L72 170 Z" fill="url(#capGrad)" />
  <!-- Subtle Inner Diamond Bevel Highlight -->
  <path d="M256 96 L404 170 L256 244 L108 170 Z" stroke="#93C5FD" stroke-opacity="0.3" stroke-width="4" fill="none" />

  <!-- 4. CENTRAL HUB NODE & GRADUATION TASSEL (Rumbai Toga) -->
  <!-- Tassel Cord from Hub Center to Right Edge & Dropping Down -->
  <path d="M256 170 L406 196 L406 296" stroke="#34D399" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none" />
  <!-- Tassel Emerald Pendant -->
  <circle cx="406" cy="306" r="18" fill="#10B981" />
  <circle cx="406" cy="306" r="8" fill="#D1FAE5" />
  <!-- Central Hub Node -->
  <circle cx="256" cy="170" r="20" fill="#0F172A" />
  <circle cx="256" cy="170" r="10" fill="#E0F2FE" />
</svg>`;

async function buildIcons() {
  mkdirSync(appDir, { recursive: true });
  mkdirSync(publicDir, { recursive: true });

  const svgBuffer = Buffer.from(SVG_CONTENT);

  // 1. Save SVG files
  const appSvgPath = join(appDir, 'icon.svg');
  const publicSvgPath = join(publicDir, 'icon.svg');
  writeFileSync(appSvgPath, SVG_CONTENT, 'utf-8');
  writeFileSync(publicSvgPath, SVG_CONTENT, 'utf-8');
  console.log(`✓ SVG saved: ${appSvgPath}`);
  console.log(`✓ SVG saved: ${publicSvgPath}`);

  // 2. Generate 512x512 PNGs
  const png512Buffer = await sharp(svgBuffer).resize(512, 512).png().toBuffer();
  writeFileSync(join(appDir, 'icon.png'), png512Buffer);
  writeFileSync(join(publicDir, 'icon.png'), png512Buffer);
  writeFileSync(join(publicDir, 'icon-512.png'), png512Buffer);
  console.log(`✓ PNG 512x512 saved: src/app/icon.png, public/icon.png, public/icon-512.png`);

  // 3. Generate 192x192 PNG
  const png192Buffer = await sharp(svgBuffer).resize(192, 192).png().toBuffer();
  writeFileSync(join(publicDir, 'icon-192.png'), png192Buffer);
  console.log(`✓ PNG 192x192 saved: public/icon-192.png`);

  // 4. Generate 180x180 Apple Touch Icons
  const appleBuffer = await sharp(svgBuffer).resize(180, 180).png().toBuffer();
  writeFileSync(join(appDir, 'apple-icon.png'), appleBuffer);
  writeFileSync(join(publicDir, 'apple-icon.png'), appleBuffer);
  console.log(`✓ Apple touch icon 180x180 saved: src/app/apple-icon.png, public/apple-icon.png`);

  // 5. Generate Multi-Resolution ICO (16x16, 32x32, 48x48)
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
  const icoAppPath = join(appDir, 'favicon.ico');
  writeFileSync(icoAppPath, icoBuffer);
  console.log(`✓ ICO saved: ${icoAppPath}`);

  console.log('\nAll The Scholar Book & Cap icons generated successfully!');
}

buildIcons().catch((err) => {
  console.error('Failed to generate icons:', err);
  process.exit(1);
});
