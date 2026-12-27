// Saves the song names of every playlist in src/js/main.js to src/playlists.json. Needs yt-dlp; GitHub runs it from the "refresh playlists" action.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const lists = [...readFileSync('src/js/main.js', 'utf8').matchAll(/videoseries\?list=([\w-]+)/g)].map((m) => m[1]);
const out = {};
for (const id of lists) {
  const text = execFileSync('yt-dlp', ['--flat-playlist', '--print', '%(id)s\t%(duration)s\t%(title)s', `https://www.youtube.com/playlist?list=${id}`], { encoding: 'utf8', maxBuffer: 1e8 });
  out[id] = text.trim().split('\n').map((l) => l.split('\t')).filter(([, , t]) => t && !/^\[(private|deleted) video\]$/i.test(t))
    .map(([v, d, t]) => [v, t.trim(), Math.round(+d) || 0]);
  console.log(id, out[id].length);
  if (out[id].length < 5) throw new Error(`Only ${out[id].length} songs came back for ${id}; keeping the old file.`);
}
writeFileSync('src/playlists.json', JSON.stringify(out).replaceAll('],[', '],\n[') + '\n');
