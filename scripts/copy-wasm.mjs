import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../node_modules/sql.js/dist');
const publicDir = path.resolve(__dirname, '../public');

const wasmFiles = ['sql-wasm.wasm', 'sql-wasm-browser.wasm'];
fs.mkdirSync(publicDir, { recursive: true });

for (const file of wasmFiles) {
  const src = path.join(distDir, file);
  const dest = path.join(publicDir, file);
  if (!fs.existsSync(src)) {
    console.error(`${file} not found in ${distDir}`);
    process.exit(1);
  }
  fs.copyFileSync(src, dest);
  console.log(`Copied ${file} -> ${dest}`);
}
