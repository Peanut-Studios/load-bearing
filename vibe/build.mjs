// Packs the game for vibe-games.com: node vibe/build.mjs -> build/vibe/ and build/load-bearing-vibe-<version>.zip
// The store wants one classic script, its own SDK for saves, and nothing from outside the package. game/ is not touched.
import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { ACHIEVEMENTS } from './achievements.js';

process.chdir(path.join(import.meta.dirname, '..'));
const out = 'build/vibe', swap = (text, from, to) => { if (text.split(from).length !== 2) throw new Error(`expected exactly once: ${from}`); return text.replace(from, () => to); };
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });

const plugin = { name: 'vibe', setup(b) {
  b.onResolve({ filter: /^\.\/save\.js$/ }, (a) => (a.importer.endsWith(path.join('game', 'js', 'main.js')) ? { path: path.resolve('vibe/save.js') } : null));
  b.onLoad({ filter: /game[\\/]js[\\/]audio\.js$/ }, (a) => ({ loader: 'js', contents: swap(fs.readFileSync(a.path, 'utf8'), `new Worker(new URL('./audio_worker.js', import.meta.url), { type: 'module' })`, `new Worker('audio_worker.js')`) }));
} };
const bundle = async (entry, format, plugins = []) => (await build({ entryPoints: [entry], bundle: true, format, plugins, target: 'es2022', charset: 'utf8', legalComments: 'none', write: false, logLevel: 'warning' })).outputFiles[0].text;
const game = `(async () => {\n${await bundle('vibe/entry.js', 'esm', [plugin])}})();\n`; // the game awaits its fonts and its save, so the whole script is one async function
for (const no of ['import.meta', 'eval(']) if (game.includes(no)) throw new Error(`${no} is left in the bundle`);
fs.writeFileSync(`${out}/game.js`, game); fs.writeFileSync(`${out}/audio_worker.js`, await bundle('game/js/audio_worker.js', 'iife'));

fs.cpSync('game/assets', `${out}/assets`, { recursive: true }); fs.mkdirSync(`${out}/css`);
fs.writeFileSync(`${out}/css/style.css`, fs.readFileSync('game/css/style.css', 'utf8') + fs.readFileSync('vibe/extra.css', 'utf8'));
fs.writeFileSync(`${out}/index.html`, swap(fs.readFileSync('game/index.html', 'utf8'), '<script type="module" src="js/main.js"></script>', '<script src="/sdk/v1/platform-sdk.js"></script>\n<script src="game.js"></script>'));
const manifest = { ...JSON.parse(fs.readFileSync('vibe/manifest.json', 'utf8')), achievements: ACHIEVEMENTS.map(({ id, name, description }) => ({ id, name, description })) };
fs.writeFileSync(`${out}/manifest.json`, JSON.stringify(manifest, null, 2) + '\n');

const files = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative(out, path.join(f.parentPath, f.name)));
for (const f of files) if (!/^[A-Za-z0-9._\-/ ]+$/.test(f)) throw new Error(`file name not allowed: ${f}`);
const zip = path.resolve(`build/load-bearing-vibe-${manifest.version}.zip`); fs.rmSync(zip, { force: true }); execFileSync('zip', ['-qrX', zip, ...files.sort()], { cwd: out });
console.log(`${files.length} files, ${(fs.statSync(zip).size / 1024).toFixed(0)} KB zipped: ${path.relative('.', zip)}`);
