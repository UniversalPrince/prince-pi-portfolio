import { readFileSync, readdirSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = ['/', '/quick', '/resume', '/privacy'];

// Any console error, blocked resource or broken file fails the test that caused it.
test.beforeEach(async ({ page }) => {
  page.problems = [];
  page.on('console', (m) => m.type() === 'error' && page.problems.push(m.text()));
  page.on('pageerror', (e) => page.problems.push(String(e)));
  // Vercel adds the analytics script on the live site only; the stand-in sends a page view, so a security rule that blocks it fails the tests.
  await page.route('**/_vercel/insights/script.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "fetch('/_vercel/insights/view', { method: 'POST' })" }));
  await page.route('**/_vercel/insights/view', (r) => r.fulfill({ body: 'ok' }));
  await page.route('https://www.youtube-nocookie.com/**', (r) => r.fulfill({ contentType: 'text/html', body: 'player' }));
});
test.afterEach(({ page }) => { expect(page.problems).toEqual([]); });

const enter = async (page) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Tap to enter' }).click({ position: { x: 60, y: 150 } });
  await expect(page.locator('#intro')).toHaveCount(0);
};

const chooseMusic = async (page) => {
  await page.locator('#nlabel').click();
  await page.getByRole('button', { name: 'Choose music' }).click();
};

for (const path of PAGES) {
  test(`${path} loads, fits the screen and is accessible`, async ({ page }) => {
    expect((await page.goto(path)).status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.emulateMedia({ reducedMotion: 'reduce' }); // everything visible, so everything gets checked
    if (path === '/') { await page.getByRole('button', { name: 'Tap to enter' }).click({ position: { x: 60, y: 150 } }); await expect(page.locator('#intro')).toHaveCount(0); }
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  });
}

test('SEO basics are on every page', async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    expect((await page.title()).length).toBeLessThanOrEqual(65);
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /.{50,160}/);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', new RegExp(`^http.*${path}$`));
  }
  await page.goto('/');
  expect(JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph']).toHaveLength(2);
});

test('every internal link, image and #section exists', async ({ page, request }) => {
  for (const path of [...PAGES, '/404']) {
    await page.goto(path);
    const { files, hashes } = await page.evaluate(() => ({
      files: [...document.querySelectorAll('a[href^="/"], img, link[href^="/"], script[src]:not([src^="/_vercel"])')].map((e) => new URL(e.href || e.src, location).pathname),
      hashes: [...document.querySelectorAll('a[href^="#"]')].map((a) => a.hash).filter((h) => !document.querySelector(h)),
    }));
    expect(hashes).toEqual([]);
    for (const f of new Set(files)) expect((await request.get(f)).status(), f).toBe(200);
  }
  for (const f of ['/robots.txt', '/sitemap.xml', '/og.jpg', '/favicon.ico']) expect((await request.get(f)).status(), f).toBe(200);
});

test('unknown address shows the 404 page', async ({ page }) => {
  expect((await page.goto('/nope')).status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('jumped the railing');
  page.problems = page.problems.filter((p) => !p.includes('404')); // the browser logs the 404 itself
});

test('security headers are sent and private files are not', async ({ request }) => {
  const h = (await request.get('/')).headers();
  expect(h['content-security-policy']).toContain("script-src 'self';");
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['strict-transport-security']).toContain('max-age=');
  for (const f of ['/.env', '/.git/config', '/package.json', '/vercel.json', '/..%2fpackage.json']) expect((await request.get(f)).status(), f).toBe(404);
});

test('the preloader finishes by itself, and a broken picture cannot block it', async ({ page }) => {
  await page.route('**/img/fan.webp', (r) => r.abort());
  await page.goto('/');
  await expect(page.locator('#introsay')).toHaveText(/loading/);
  await expect(page.locator('#introsay')).toHaveText('tap to enter');
  await expect(page.locator('#intro')).toHaveClass(/done/);
  await expect(page.locator('.whole')).toBeVisible();
  await expect(page.locator('.cut').first()).toBeHidden();
  page.problems = page.problems.filter((p) => !p.includes('ERR_FAILED')); // the picture this test broke on purpose
});

test('entering starts the song, and mute stops it', async ({ page }) => {
  await enter(page);
  await expect(page.locator('#sound')).toHaveText('mute');
  await expect(page.locator('#notes .now')).toHaveCount(1);
  await page.locator('#sound').click();
  await expect(page.locator('#sound')).toHaveText('sound');
  await expect(page.locator('#notes .now')).toHaveCount(0);
});

test('menu opens, jumps to a section and closes', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'index' }).click();
  await page.locator('#menu').getByRole('link', { name: 'contact' }).click();
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.getByRole('link', { name: 'prince007bgs@gmail.com' })).toBeInViewport();
});

test('resume is one click from the first screen and downloads', async ({ page }) => {
  await enter(page);
  await page.locator('#top').getByRole('link', { name: 'Resume' }).click();
  await expect(page).toHaveURL(/\/resume$/);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Download PDF' }).click()]);
  expect(file.suggestedFilename()).toBe('Prince_Raj_Resume.pdf');
});

test('photo wall switches between the four sides', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'the shopkeeper' }).click();
  await expect(page.getByText('Merge conflicts are fine.')).toBeVisible();
  await expect(page.locator('[data-panel]:visible')).toHaveCount(1);
});

test('YouTube loads only after a song is picked, and it keeps playing after the window closes', async ({ page }) => {
  const calls = [];
  page.on('request', (r) => new URL(r.url()).hostname !== 'localhost' && calls.push(r.url()));
  await enter(page);
  await page.getByRole('button', { name: 'Pick a song' }).click();
  expect(calls).toEqual([]);
  await page.getByRole('button', { name: 'Believer' }).click();
  await expect(page.locator('#player iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/7wtfhZwyrcc\?/);
  await expect(page.locator('#song')).toHaveText('Believer');
  await expect(page.locator('#sound')).toHaveText('stop'); // the π song makes room
  const player = () => page.frame({ url: /youtube-nocookie/ });
  await player().evaluate(() => { window.started = true; });
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.locator('#songs')).toHaveClass('mini');
  await expect(page.locator('#player iframe')).toBeInViewport({ ratio: 1 });
  const box = await page.locator('#player iframe').boundingBox();
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(200); // YouTube's smallest allowed player
  await chooseMusic(page); // back to the big window
  await page.keyboard.press('Escape');
  await expect(page.locator('#songs')).toHaveClass('mini');
  expect(await player().evaluate(() => window.started)).toBe(true); // never reloaded
  await page.locator('#sound').click();
  await expect(page.locator('#player iframe')).toHaveCount(0);
  await expect(page.locator('#songs')).toBeHidden();
});

test('playlists play on the site, and the π song replaces them', async ({ page }) => {
  await enter(page);
  await page.getByRole('link', { name: 'relax' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.locator('#player iframe')).toHaveAttribute('src', /list=PLUU-vHKDQklQTIY5SU24C1bkk6IMERI74&autoplay/);
  for (const link of await page.locator('[data-list]').all()) { // every playlist on the page has a row in the radio
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await link.click();
    await expect(page.locator('#player iframe')).toHaveAttribute('src', new RegExp((await link.getAttribute('href')).split('list=')[1]));
  }
  // the last playlist is open: its own songs are listed, one tap plays it and the next ones follow
  const first = page.locator('#songlist button:not(.back)').first();
  await expect(page.locator('#songlist p')).toContainText('the old box: tap any song');
  expect(await page.locator('#songlist button').count()).toBeGreaterThan(100);
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#song')).toHaveText(await first.textContent());
  await expect(page.locator('#player iframe')).toHaveAttribute('src', /embed\/[\w-]{11}\?playlist=([\w-]{11},){49}[\w-]{11}&autoplay=1/);
  expect((await new AxeBuilder({ page }).include('#songs').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.getByRole('button', { name: 'All songs and playlists' }).click();
  await expect(page.locator('#songlist').getByRole('button', { name: 'Believer' })).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Play π' }).click();
  await expect(page.locator('#player iframe')).toHaveCount(0);
  await expect(page.locator('#sound')).toHaveText('mute');
});

test('the opening sound can be changed and is remembered', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Pick a song' }).click();
  await page.getByLabel('Background sound when the site opens').selectOption('Heat Waves');
  await enter(page);
  await expect(page.locator('#player iframe')).toHaveAttribute('src', /mRD0-GxqHVo/);
  await expect(page.locator('#songs')).toHaveClass('mini');
  await expect(page.locator('#sound')).toHaveText('stop');
  await chooseMusic(page);
  await page.getByLabel('Background sound when the site opens').selectOption('nothing');
  await enter(page);
  await expect(page.locator('#player iframe')).toHaveCount(0);
  await expect(page.locator('#sound')).toHaveText('sound');
});

test('the notch shows what is playing, opens on tap and stops the song', async ({ page }) => {
  await enter(page);
  await expect(page.locator('#ntitle')).toHaveText('The digits of π');
  await page.locator('#nlabel').click();
  await expect(page.locator('#nlabel')).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('button', { name: 'Choose music' }).click();
  await page.getByRole('button', { name: 'Believer' }).click();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.locator('#ntitle')).toHaveText('Believer');
  await page.locator('#sound').click();
  await expect(page.locator('#player iframe')).toHaveCount(0);
  await expect(page.locator('#sound')).toHaveText('sound');
});

test('the footer is uncovered and usable at the end of the page', async ({ page }) => {
  await enter(page);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.getByText('π never ends. this page does.')).toBeInViewport();
  await page.getByRole('contentinfo').getByRole('button', { name: 'Copy' }).click({ trial: true }); // fails if the page still covers it
});

test('3-1-4 on the dot opens the hidden scene', async ({ page }) => {
  await enter(page);
  const dot = page.locator('#dot');
  for (const n of [3, 1, 4]) { for (let i = 0; i < n; i++) await dot.evaluate((e) => e.click()); await page.waitForTimeout(820); }
  await expect(page.getByRole('heading', { name: "Director's cut" })).toBeVisible();
  await page.getByRole('button', { name: 'Lights on' }).click();
  await expect(page.locator('#secret')).toBeHidden();
});

test('nothing private or unfinished is in the files', () => {
  const text = readdirSync('dist', { recursive: true }).filter((f) => /\.(html|js|css|txt|xml)$/.test(f)).map((f) => readFileSync(`dist/${f}`, 'utf8')).join('\n');
  expect(text).not.toMatch(/__SITE__|\{\{|\[film|lorem ipsum/i);
  expect(text).not.toMatch(/(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b(?!\d)/); // Indian mobile numbers
  expect(text).not.toMatch(/api[_-]?key|secret[_-]?key|BEGIN [A-Z ]*PRIVATE KEY|ghp_|sk-[a-z0-9]{20}/i);
});
