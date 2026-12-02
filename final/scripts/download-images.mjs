/**
 * Downloads the product photos listed in scripts/product-images.json from Unsplash
 * (free license) into public/images/products/<type>-<n>.jpg, resized to 600 px wide.
 * Files that already exist are skipped.
 *
 * Run:  node scripts/download-images.mjs
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'public/images/products');
const sources = JSON.parse(readFileSync(resolve(root, 'scripts/product-images.json'), 'utf8'));
mkdirSync(outDir, { recursive: true });

let downloaded = 0;
let bytes = 0;
for (const [type, ids] of Object.entries(sources)) {
  if (type.startsWith('_')) continue;
  for (const [index, id] of ids.entries()) {
    const file = resolve(outDir, `${type}-${index + 1}.jpg`);
    if (existsSync(file)) continue;
    const url = `https://images.unsplash.com/photo-${id}?w=600&h=400&fit=crop&q=65&fm=jpg`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${type}-${index + 1}: HTTP ${response.status} for ${url}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    writeFileSync(file, buffer);
    downloaded += 1;
    bytes += buffer.length;
  }
}
console.log(`Downloaded ${downloaded} photos (${(bytes / 1024 / 1024).toFixed(2)} MB) to ${outDir}`);
