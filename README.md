# PRINCE.π

My portfolio. Plain HTML, CSS and JavaScript: no framework, no server, no database, no API keys.

## Run it

```
npm ci
npx playwright install chromium   # first time only, for the tests
npm start                         # http://localhost:4173
npm test
```

## Where things are

| Change this | In this file |
|---|---|
| Words on the main page | `src/index.html` |
| 30-second page | `src/quick.html` |
| Resume | replace `src/Prince_Raj_Resume.pdf` and its picture `src/img/resume.webp` |
| Songs in the radio | the `SONGS` list at the top of `src/js/main.js` |
| Opening sound for everyone | the `OPENING` line at the top of `src/js/main.js` |
| Songs inside the playlists | GitHub: **Actions > refresh playlists > Run workflow** (after you add songs on YouTube) |
| Security headers | `vercel.json` |

## Put it online (free)

1. Push this folder to a new GitHub repository.
2. On vercel.com, sign in with GitHub, choose **Add New > Project**, pick the repository and press **Deploy**. The settings come from `vercel.json`.
3. In the project's **Settings > Domains**, set the address you want. Redeploy once after changing it, so the sitemap and share links use it.

Every push to `main` then goes live by itself, and every pull request gets its own preview link.
To undo a bad release: **Deployments**, open the last good one, **Instant Rollback**.

To stop a broken change going live, protect `main` on GitHub (**Settings > Rules**), require the `test` check, and work through pull requests.

## After it's live

- Test the headers at securityheaders.com and the speed at pagespeed.web.dev.
- Add the site to Google Search Console and submit `/sitemap.xml`.
- Add a free uptime alert (UptimeRobot, for example).
- Visitor counts: **Analytics > Enable** in the Vercel project, then redeploy once.
- Turn on two-factor login for GitHub and Vercel. Those two accounts are the real keys to this site.

## Checks that run on every push

Secret scan of the full history, dependency audit, and browser tests on laptop and phone sizes: pages, links, accessibility, security headers, song player, resume download, and a check that no phone number or unfinished text is in the files.
