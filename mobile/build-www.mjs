/* Copies the web app into www/ and adds the native bridge bundle. */
import { build } from 'esbuild';
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), out = join(here, 'www');
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const p of ['css', 'js', 'fonts', 'assets', 'icons']) cpSync(join(root, p), join(out, p), { recursive: true });
await build({ entryPoints: [join(here, 'src/native.js')], bundle: true, minify: true, format: 'iife', target: 'chrome90', outfile: join(out, 'js/native.js') });
const html = readFileSync(join(root, 'index.html'), 'utf8')
  .replace(/<link rel="manifest"[^>]*>\n/, '')
  .replace('<script src="js/data.js">', '<script src="js/native.js"></script>\n<script src="js/data.js">');
if (!html.includes('js/native.js')) throw new Error('native bridge was not injected');
writeFileSync(join(out, 'index.html'), html);
console.log('www ready');
