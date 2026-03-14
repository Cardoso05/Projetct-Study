#!/usr/bin/env node
/**
 * Gera ícones PWA placeholder (192x192 e 512x512).
 * Instale sharp: npm install -D sharp
 * Execute: node scripts/generate-icons.mjs
 */

import { createWriteStream } from 'fs';
import { mkdir } from 'fs/promises';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const ICONS_DIR = join(ROOT, 'public', 'icons');

async function main() {
  let sharp;
  try {
    sharp = (await import('sharp')).default;
  } catch {
    console.warn('Instale sharp para gerar ícones: npm install -D sharp');
    process.exit(1);
  }

  await mkdir(ICONS_DIR, { recursive: true });

  const svg = `
    <svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#6366f1"/>
          <stop offset="100%" style="stop-color:#8b5cf6"/>
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="96" fill="url(#g)"/>
      <text x="256" y="300" font-family="system-ui,sans-serif" font-size="200" font-weight="bold" fill="white" text-anchor="middle">E</text>
    </svg>
  `;

  for (const size of [192, 512]) {
    const buf = await sharp(Buffer.from(svg))
      .resize(size, size)
      .png()
      .toBuffer();
    const out = join(ICONS_DIR, `icon-${size}x${size}.png`);
    createWriteStream(out).write(buf);
    console.log(`Gerado: ${out}`);
  }

  const apple = await sharp(Buffer.from(svg))
    .resize(180, 180)
    .png()
    .toBuffer();
  createWriteStream(join(ICONS_DIR, 'apple-touch-icon.png')).write(apple);
  console.log('Gerado: public/icons/apple-touch-icon.png');
}

main().catch(console.error);
