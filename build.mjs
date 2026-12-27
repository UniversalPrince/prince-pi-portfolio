// Copies src/ to dist/ and fills in the site's address, which Vercel provides (a custom domain is picked up by itself).
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
if (process.env.VERCEL && !host) throw new Error('Turn on "Automatically expose System Environment Variables" in the Vercel project settings, then deploy again.');
const site = host ? `https://${host}` : 'http://localhost:4173';

rmSync('dist', { recursive: true, force: true });
cpSync('src', 'dist', { recursive: true });
for (const f of ['index.html', 'quick.html', 'resume.html', 'privacy.html', 'sitemap.xml', 'robots.txt', 'llms.txt']) {
  writeFileSync(`dist/${f}`, readFileSync(`dist/${f}`, 'utf8').replaceAll('__SITE__', site));
}
console.log(`Built dist/ for ${site}`);
