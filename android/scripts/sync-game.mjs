// Makes the app's offline copy of the game from panda/index.html.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const at = path => new URL(path, import.meta.url);
const out = at('../app/src/main/assets/');
let html = readFileSync(at('../../panda/index.html'), 'utf8');

function swap(pattern, replacement, what) {
  const next = html.replace(pattern, replacement);
  if (next === html) throw new Error(`panda/index.html changed: could not find ${what}`);
  html = next;
}

// Use the bundled font instead of Google Fonts.
swap(/<link\b[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\n?/g, '', 'the Google Fonts links');
swap('<style>', `<style>
@font-face{font-family:Fredoka;src:url(fredoka.woff2) format("woff2");font-weight:300 700;font-display:block}`, 'the style block');

// Fire tablets can have a web engine older than light-dark(), which would lose every colour.
const COLOUR = String.raw`(?:[^(),;]|\([^()]*\))+`;
const pair = new RegExp(String.raw`(--[\w-]+):light-dark\((${COLOUR}),(${COLOUR})\)`, 'g');
const dark = [...html.matchAll(pair)].map(([, name, , value]) => `${name}:${value}`).join(';');
swap(pair, '$1:$2', 'the light-dark() colours');
swap('</style>', `@media(prefers-color-scheme:dark){:root{${dark}}}\n</style>`, 'the end of the style block');

if (html.includes('light-dark(')) throw new Error('A light-dark() colour was not converted');
const links = html.match(/https?:\/\/(?!www\.w3\.org\/)[^\s"'`<)]+/g);
if (links) throw new Error(`The app must work offline, but the game links to: ${links.join(', ')}`);

mkdirSync(out, { recursive: true });
writeFileSync(new URL('index.html', out), html);
copyFileSync(at('../third_party/fredoka/fredoka.woff2'), new URL('fredoka.woff2', out));
