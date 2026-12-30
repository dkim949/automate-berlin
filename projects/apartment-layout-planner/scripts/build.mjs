import { delimiter } from 'node:path';
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

const load = (path) => readFile(path, 'utf8');
const [shell, style, references, gallery, study, mobile, notice, bundle] = await Promise.all([
  load('src/index.html'),
  load('src/studio.css'),
  load('src/references.css'),
  load('src/gallery.css'),
  load('src/study.css'),
  load('src/mobile.css'),
  load(new URL('../LICENSE', import.meta.resolve('three'))),
  build({
    nodePaths: process.env.NODE_PATH?.split(delimiter) ?? [],
    entryPoints: ['src/app.js'],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    minify: true,
    legalComments: 'inline',
    write: false,
    target: 'es2020',
    charset: 'utf8',
  }),
]);
const source = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const output = shell
  .replace('/*CSS*/', () => style + references + gallery + study + mobile)
  .replace('/*JS*/', () => '/*\n' + notice + '\n*/\n' + source);

await writeFile('index.html', output);
console.log('Built index.html, ' + Math.round(Buffer.byteLength(output) / 1024) + ' KiB');
