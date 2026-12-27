// Saves the song names of every playlist in src/js/main.js to src/playlists.json. Needs yt-dlp; GitHub runs it from the "refresh playlists" action.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

// The playlists also hold classes, news, memes and long mixes; the radio lists songs only.
const NOT_SONGS = /\b(memes?|roast(ed|ing)?|comedy|stand-?up|challenge|news|mathematics|jee mains|course|review|engineering|funny|laugh|trailer|vlog|case study|stock market|unboxing|try not to|reaction|explained|tutorial|how to lose|fat|menes|movie scene|cried|podcast|date status)\b|#(shorts|fyp|temples)|scene hai/i;
const NOISE = /\s*[([][^)\]]*\b(official|video|audio|lyrics?|lyrical|visualizer|full song|hd|4k|8k)\b[^)\]]*[)\]]/gi;
const tidy = (t) => t.replace(NOISE, '').split(/\s*[|｜]\s*/).map((x) => x.replace(/#\S+|^(full |official )?(video|audio|song)( song)?\s*[:-]/gi, '').replace(/^[\s:-]+|[\s:-]+$/g, '')).find((x) => x.length > 1)?.replace(/\s+/g, ' ') ?? t.trim();

const lists = [...readFileSync('src/js/main.js', 'utf8').matchAll(/videoseries\?list=([\w-]+)/g)].map((m) => m[1]);
const out = {};
for (const id of lists) {
  const text = execFileSync('yt-dlp', ['--flat-playlist', '--print', '%(id)s\t%(duration)s\t%(title)s', `https://www.youtube.com/playlist?list=${id}`], { encoding: 'utf8', maxBuffer: 1e8 });
  const seen = new Set();
  out[id] = text.trim().split('\n').map((l) => l.split('\t')).filter(([v, d, t]) => {
    if (!t || t === 'NA' || /^\[(private|deleted) video\]$/i.test(t) || +d > 600 || NOT_SONGS.test(t) || seen.has(v)) return false;
    return seen.add(v);
  }).map(([v, , t]) => [v, tidy(t)]);
  console.log(id, out[id].length);
  if (out[id].length < 5) throw new Error(`Only ${out[id].length} songs came back for ${id}; keeping the old file.`);
}
writeFileSync('src/playlists.json', JSON.stringify(out).replaceAll('],[', '],\n[') + '\n');
