const { mkdirSync, writeFileSync, readFileSync } = require('node:fs');

const [exitCode, delay] = JSON.parse(process.argv[2]);
const slug = process.argv[3];
const input = process.argv[4];
const theme = `src/themes/${slug}`;
mkdirSync(theme, { recursive: true });
writeFileSync(`${theme}/index.ts`, readFileSync(`${input}/source.ts`));
writeFileSync(`${theme}/theme.meta.ts`, 'export const meta = {};');
writeFileSync(`${theme}/tokens.css`, '');
writeFileSync(`${theme}/cms-html-source.ts`, 'export const cmsHtmlSource = `<div class="flex"></div>`;');
console.log(`Imported theme "${slug}" with 1 part(s):`);
console.log(`  ${theme}/index.ts`);
console.log('SHOCOTTE_TOP_SECTIONS:[{"id":"imported","type":"html","bodyHtml":"<div>Candidate TOP</div>"}]');
setTimeout(() => process.exit(exitCode), delay);
