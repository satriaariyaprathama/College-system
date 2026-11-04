/**
 * Generates the Kuliah Hub app icons (SVG, PNG, ICO).
 *
 * Design concept: "Symmetric Command Apex"
 *   - Dark Obsidian Squircle Base (#0F172A -> #070B14)
 *   - Precision Gradient Border & Ambient Radar Top Glow
 *   - The History Base: Lower Foundation Chevron (#2563EB -> #1E3A8A)
 *   - The Control Wing: Primary Trajectory Command Chevron (#60A5FA -> #2563EB)
 *   - The Portfolio Apex Gem: Top 4-Point Emerald Star (#6EE7B7 -> #10B981) + Pure Glow Core (#ECFDF5)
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
    <linearGradient id="wingGrad" x1="256" y1="180" x2="256" y2="345" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#60A5FA" />
      <stop offset="100%" stop-color="#2563EB" />
    </linearGradient>
    <linearGradient id="baseGrad" x1="256" y1="308" x2="256" y2="424" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#1E3A8A" />
    </linearGradient>
    <linearGradient id="gemGrad" x1="256" y1="56" x2="256" y2="172" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6EE7B7" />
      <stop offset="100%" stop-color="#10B981" />
    </linearGradient>
    <radialGradient id="topGlow" cx="256" cy="120" r="180" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#070B14" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- Squircle Dark Obsidian Base -->
  <rect width="512" height="512" rx="116" fill="url(#bgGrad)" />
  <circle cx="256" cy="120" r="180" fill="url(#topGlow)" />
  <rect x="14" y="14" width="484" height="484" rx="104" fill="none" stroke="url(#borderGrad)" stroke-width="6" />

  <!-- 1. THE HISTORY BASE (Lower Foundation Chevron) -->
  <path d="M148 392 L256 310 L364 392 L328 424 L256 368 L184 424 Z" fill="url(#baseGrad)" />

  <!-- 2. THE CONTROL WING (Primary Trajectory Command Chevron) -->
  <path d="M98 308 L256 184 L414 308 L368 346 L256 258 L144 346 Z" fill="url(#wingGrad)" />

  <!-- 3. THE PORTFOLIO APEX GEM (Top 4-Point Emerald Star) -->
  <path d="M256 54 L281 95 L322 114 L281 133 L256 174 L231 133 L190 114 L231 95 Z" fill="url(#gemGrad)" />
  <circle cx="256" cy="114" r="10" fill="#ECFDF5" />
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

  console.log('\nAll Symmetric Command Apex icons generated successfully!');
}

buildIcons().catch((err) => {
  console.error('Failed to generate icons:', err);
  process.exit(1);
});
