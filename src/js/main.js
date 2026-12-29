(() => {
  'use strict';
  const PI = '3141592653589793238462643383279502884197169399375105820974944592';
  // What plays when someone taps to enter: 'pi', 'off', or a song title from the list below. Visitors can pick their own in the radio.
  const OPENING = 'pi';
  // Title, artist, YouTube video id. The last rows play a whole playlist.
  const SONGS = [
    ['Sadi Gali', 'Lehmber Hussainpuri', 'w_HaezV0DqI'],
    ['Agar Tum Saath Ho', 'Arijit Singh, Alka Yagnik', 'sK7riqg2mr4'],
    ['Heat Waves', 'Glass Animals', 'mRD0-GxqHVo'],
    ['Khairiyat', 'Arijit Singh', 'hoNb6HuNmU0'],
    ['Excuses', 'AP Dhillon', 'vX2cDW8LUWk'],
    ['Believer', 'Imagine Dragons', '7wtfhZwyrcc'],
    ['Raataan Lambiyan', 'Jubin Nautiyal, Asees Kaur', 'gvyUuxdRdR4'],
    ['STAY', 'The Kid LAROI, Justin Bieber', 'kTJczUoc26U'],
    ['Namo Namo', 'Amit Trivedi', 'dx4Teh-nv3A'],
    ['Unstoppable', 'Sia', '0GEODMHnQDs'],
    ['best', 'playlist, 475 songs', 'videoseries?list=PLUU-vHKDQklRKPvUAUTQZI9il9Qp1KO2U'],
    ['faster', 'playlist, 212 songs', 'videoseries?list=PLUU-vHKDQklRnOjqqEdzf4Pks3HZcw99S'],
    ['mood dance', 'playlist', 'videoseries?list=PLUU-vHKDQklSMcv-vcwpg1XLNy56LOUH4'],
    ['beats', 'playlist', 'videoseries?list=PLUU-vHKDQklSeLIfmNy9kemgLNm0Q3Da4'],
    ['relax', 'playlist', 'videoseries?list=PLUU-vHKDQklQTIY5SU24C1bkk6IMERI74'],
    ['the old box', 'playlist', 'videoseries?list=PLUU-vHKDQklTGQA1esuUGIKS1D2BFGYAc'],
  ];
  const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
  const root = $('#root'), hero = $('#top'), menu = $('#menu'), music = $('#music'), trail = $('#trail'), songs = $('#songs'), secret = $('#secret');
  const player = $('#player'), page = $('main'), notch = $('#notch'), index = $('#indexbtn');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n) => Math.max(0, Math.min(1, n));

  /* ---------- scroll ---------- */
  // One loop drives every scene: --p is a scene's scroll progress, data-on marks cues that have been reached.
  const scenes = $$('[data-scene]').map((el) => ({
    el, p: -1, reveal: el.matches('[data-reveal]'), track: el.querySelector('.track'), pin: !!el.querySelector('.pin') && !el.matches('.film'),
    cues: [...el.querySelectorAll('[data-at]')].map((c) => ({ c, at: +c.dataset.at, to: +(c.dataset.to || 9) })),
  }));
  const mouse = { x: 0, y: 0, mx: 0, my: 0, t: -1e9 };
  let raf = 0, playing = false, path = [];
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

  function frame() {
    raf = 0;
    const vh = innerHeight, live = vh < 2000 && !still.matches; // very tall windows are screenshots and search crawlers: show the finished page
    root.classList.toggle('live', live);
    let busy = false;
    for (const s of scenes) {
      if (s.track) { // the strip scrolls 1:1, so the scene is as tall as the strip is long; stacked cards on a phone need no run
        const run = live ? Math.max(0, s.track.offsetWidth - root.offsetWidth) : 0;
        if (run !== s.run) { s.run = run; s.el.style.setProperty('--run', run + 'px'); s.el.style.height = run ? vh + run + 'px' : ''; }
      }
      const b = s.el.getBoundingClientRect(), run = b.height - vh;
      const top = s.reveal && !still.matches ? page.getBoundingClientRect().bottom : b.top; // the curtain footer stands still, so go by the page lifting off it
      const goal = clamp(s.pin || s.run ? -b.top / run : (vh - top) / (vh + b.height));
      const p = !live ? .5 : s.p < 0 || Math.abs(goal - s.p) < .0005 ? goal : s.p + (goal - s.p) * .2;
      if (p === s.p) continue;
      busy = busy || (live && p !== goal); s.p = p; s.el.style.setProperty('--p', p.toFixed(4));
      for (const q of s.cues) q.c.toggleAttribute('data-on', p >= q.at && p < q.to);
    }
    const r = root.getBoundingClientRect(), shown = 4 + Math.round(clamp(-r.top / Math.max(1, r.height - vh)) * 12);
    $('#digits').textContent = '3.' + PI.slice(1, Math.min(shown - 1, 5));
    if (live) {
      const tx = mouse.t < 0 ? 0 : mouse.x / innerWidth - .5, ty = mouse.t < 0 ? 0 : mouse.y / vh - .5;
      mouse.mx += (tx - mouse.mx) * .1; mouse.my += (ty - mouse.my) * .1;
      if (Math.abs(tx - mouse.mx) + Math.abs(ty - mouse.my) > .002) busy = true;
      root.style.setProperty('--mx', mouse.mx.toFixed(3)); root.style.setProperty('--my', mouse.my.toFixed(3));
      busy = drawTrail() || busy;
    }
    if (busy) wake();
  }
  // Digits chase the pointer; with no pointer (or on a phone) they circle by themselves while the song plays.
  function drawTrail() {
    const box = music.getBoundingClientRect(), kids = trail.children;
    if (box.bottom < 0 || box.top > innerHeight) return false;
    const now = performance.now(), fresh = now - mouse.t < 1200 && mouse.y > box.top && mouse.y < box.bottom;
    if (fresh || playing) {
      const a = now / 620, x = fresh ? mouse.x - box.left : box.width * (.5 + .4 * Math.cos(a)), y = fresh ? mouse.y - box.top : box.height * (.46 + .3 * Math.sin(a * 2));
      const h = path[0]; path.unshift(h ? { x: h.x + (x - h.x) * .3, y: h.y + (y - h.y) * .3 } : { x, y });
    } else path.pop();
    path.length = Math.min(path.length, kids.length * 3);
    for (let i = 0; i < kids.length; i++) {
      const q = path[i * 3], k = kids[i].style;
      k.opacity = q ? 1 - i / kids.length : 0;
      if (q) k.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%) rotate(${Math.sin(i + now / 300) * 16}deg)`;
    }
    return path.length > 0;
  }

  /* ---------- the π song: each plucked note is the next digit, over Am F C G ---------- */
  let ctx, out, bus, echo, hiss, clock, step = 0, digit = 0, next = 0;
  function play() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    stopSong(); // one station at a time
    if (!ctx) {
      ctx = new AC(); out = ctx.createGain(); bus = ctx.createBiquadFilter(); echo = ctx.createGain();
      const d = ctx.createDelay(1), fb = ctx.createGain();
      bus.type = 'lowpass'; bus.frequency.value = 5200; d.delayTime.value = .34; fb.gain.value = .3; out.gain.value = .5; echo.gain.value = .35;
      echo.connect(d); d.connect(fb); fb.connect(d); d.connect(bus); bus.connect(out); out.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate * .08, ctx.sampleRate);
      const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / h.length, 3);
    }
    ctx.resume(); next = Math.max(next, ctx.currentTime + .1);
    clearInterval(clock); clock = setInterval(schedule, 60);
    setPlaying(true);
  }
  function stop() { clearInterval(clock); if (ctx) ctx.suspend(); setPlaying(false); }
  function setPlaying(on) {
    playing = on;
    $('#tune').textContent = on ? 'Stop π' : 'Play π';
    $('#radio').setAttribute('aria-label', on ? 'Pause the song' : 'Play the song');
    $$('[data-dance]').forEach((e) => e.classList.toggle('dance', on)); $$('[data-ghost]').forEach((e) => { e.hidden = !on; });
    if (!on) $$('#notes .now').forEach((e) => e.classList.remove('now'));
    showNow(); wake();
  }
  // The notch says what is playing, and opens for a moment when a new song starts.
  let peek, was = '';
  function showNow() {
    const song = player.querySelector('iframe') ? $('#song').textContent : '', now = song || (playing ? 'The digits of π' : '');
    notch.classList.toggle('on', !!now);
    $('#sound').textContent = song ? 'stop' : playing ? 'mute' : 'sound';
    $('#ntitle').textContent = now || 'Nothing playing';
    $('#nsub').textContent = song ? $('#artist').textContent : playing ? 'Every note is the next digit.' : 'Pick something, or play the π tune.';
    if (song && now !== was) { notch.classList.add('say'); clearTimeout(peek); peek = setTimeout(() => notch.classList.remove('say'), 2600); }
    if (!now) notch.classList.remove('say');
    was = now;
  }
  function toggleNotch(open) { notch.classList.toggle('open', open); $('#nlabel').setAttribute('aria-expanded', open); }
  function tone(midi, at, len, vol, type, wet) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + (len > 1.2 ? .25 : .008)); g.gain.exponentialRampToValueAtTime(.0001, at + len);
    o.connect(g); g.connect(bus); if (wet) g.connect(echo); o.start(at); o.stop(at + len + .05);
  }
  function drum(at, from, to, len, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + len * .6);
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g); g.connect(bus); o.start(at); o.stop(at + len + .02);
  }
  function shaker(at) {
    const n = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 5000; n.buffer = hiss; g.gain.value = .07; n.connect(f); f.connect(g); g.connect(out); n.start(at);
  }
  function showNote(i) {
    if (!playing) return;
    const from = Math.floor(i / 14) * 14;
    [...$('#notes').children].forEach((e, k) => { e.textContent = PI[from + k] || ''; e.classList.toggle('now', from + k === i); });
  }
  function schedule() {
    const scale = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79], chords = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]];
    while (next < ctx.currentTime + .2) {
      const s = step % 8, ch = chords[Math.floor(step / 8) % 4], t = next + (s % 2 ? .035 : 0);
      if (s === 0) ch.slice(1).forEach((m) => tone(m, t, 2.7, .035, 'triangle'));
      if (s === 0 || s === 3 || s === 6) tone(ch[0], t, .55, .2, 'sine');
      if (s === 0 || s === 5) drum(t, 130, 48, .28, .32);
      if (s === 3 || s === 6) drum(t, 330, 210, .16, .13);
      if (s % 2) shaker(t);
      if (s !== 1 && s !== 4) {
        const i = digit++ % PI.length, m = scale[+PI[i]] + 12;
        tone(m, t, .85, .13, 'triangle', true); tone(m + 12, t, .3, .03, 'sine', true);
        setTimeout(showNote, Math.max(0, (t - ctx.currentTime) * 1000), i);
      }
      step++; next += .33;
    }
  }

  /* ---------- buttons ---------- */
  let entered = false, taps = [], last = 0, tapTimer;
  // Preloader: waits for the first screen's pictures, but never less than 1 second or more than 4, and a tap skips it.
  (async () => {
    const intro = $('#intro'), say = $('#introsay'), pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
    const waits = [...hero.querySelectorAll('img')].map((i) => i.decode().catch(() => {})).concat(pause(350), pause(700), pause(1000));
    let got = 0;
    waits.forEach((w) => w.then(() => {
      if (intro.matches('.ready')) return;
      got++; intro.style.setProperty('--x', 1 - got / waits.length); say.textContent = `loading ${Math.round(got / waits.length * 100)}%`;
    }));
    await Promise.race([Promise.all(waits), pause(4000)]);
    intro.classList.add('ready'); intro.style.setProperty('--x', 0); say.textContent = 'tap to enter';
    await pause(520); intro.classList.add('done');
  })();
  function enter() {
    if (entered) return;
    entered = true; $('#intro').classList.add('ready', 'done');
    if (opening === 'pi') play(); else if (opening !== 'off') { playSong(SONGS.find((s) => s[0] === opening)); dock(); }
    const intro = $('#intro'), a = $('#introdot'), f = a.getBoundingClientRect(), t = $('#dot').getBoundingClientRect();
    hero.classList.add('go');
    if (still.matches) { intro.remove(); return; }
    const x = t.left + t.width / 2 - f.left - f.width / 2, y = t.top + t.height / 2 - f.top - f.height / 2, s = t.width / f.width;
    a.animate([{ transform: 'none', easing: 'cubic-bezier(.3,0,.7,1)' }, { transform: `translate(${x * .45}px,${y - 120}px) scale(${(1 + s) / 2})`, offset: .5, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: `translate(${x}px,${y}px) scale(${s})` }], { duration: 1250, fill: 'forwards' });
    hero.classList.add('away');
    setTimeout(() => { hero.classList.remove('away'); intro.remove(); }, 1300);
  }
  function toggleMenu(open) {
    const b = index.getBoundingClientRect();
    menu.style.setProperty('--m', `${b.top}px ${menu.clientWidth - b.right}px ${menu.clientHeight - b.bottom}px ${b.left}px`);
    void menu.offsetWidth; // start growing from the button's own spot
    menu.classList.toggle('open', open); index.setAttribute('aria-expanded', open); index.firstChild.textContent = open ? 'close' : 'index';
  }
  // 3 taps, pause, 1 tap, pause, 4 taps.
  function tapDot() {
    const now = Date.now();
    if (now - last > 800 || !taps.length) taps.push(1); else taps[taps.length - 1]++;
    last = now; taps = taps.slice(-3);
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => { if (taps.join('') === '314') { taps = []; secret.showModal(); } }, 850);
  }
  async function copyMail(b) {
    try { await navigator.clipboard.writeText('prince007bgs@gmail.com'); b.textContent = 'Copied'; } catch { b.textContent = 'Select it on the left'; }
    setTimeout(() => { b.textContent = 'Copy'; }, 2500);
  }
  const acts = {
    enter, dot: tapDot, copy: copyMail, sound: () => (playing ? stop() : play()), hush: () => (player.querySelector('iframe') ? stopSong() : acts.sound()), notch: () => toggleNotch(!notch.classList.contains('open')), menu: () => toggleMenu(!menu.classList.contains('open')),
    songs: openRadio, close: (b) => b.closest('dialog').close(),
  };
  $$('[data-act]').forEach((b) => b.addEventListener('click', () => acts[b.dataset.act](b)));
  $$('#menu a').forEach((a) => a.addEventListener('click', () => toggleMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { toggleMenu(false); index.focus(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleNotch(false); });
  document.addEventListener('pointerdown', (e) => { if (!notch.contains(e.target)) toggleNotch(false); });
  // tabbing into the footer lifts the page off it
  $('[data-reveal]').addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible') && page.getBoundingClientRect().bottom > 80) scrollTo(0, scrollY + page.getBoundingClientRect().bottom); });
  $$('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    const i = b.dataset.pick;
    $$('[data-pick]').forEach((e) => e.setAttribute('aria-pressed', e.dataset.pick === i));
    $$('[data-dot]').forEach((e) => { e.hidden = e.dataset.dot !== i; }); $$('[data-panel]').forEach((e) => { e.hidden = e.dataset.panel !== i; });
  }));

  /* ---------- Prince's radio ---------- */
  const select = $('#opening'), blank = player.innerHTML;
  const rows = SONGS.map((s) => {
    const b = document.createElement('button'), t = document.createElement('b'), a = document.createElement('span');
    b.type = 'button'; b.setAttribute('aria-pressed', 'false'); t.textContent = s[0]; a.textContent = s[1]; b.append(t, a);
    b.addEventListener('click', () => playSong(s));
    return b;
  });
  const box = $('#songlist'), back = document.createElement('button');
  back.type = 'button'; back.className = 'back'; back.textContent = '← All songs and playlists';
  back.addEventListener('click', () => { showMain(); rows[0].focus(); });
  const mark = (b) => $$('#songlist button').forEach((e) => e.setAttribute('aria-pressed', e === b));
  let view = 0, songNames;
  box.append(...rows);
  function showMain() { view++; box.replaceChildren(...rows); box.scrollTop = 0; }
  // A playlist opens as a list of its own songs; tapping one plays it, then the ones after it.
  async function showPlaylist(s) {
    const mine = ++view, note = document.createElement('p');
    note.textContent = 'Getting the songs…'; note.setAttribute('role', 'status'); box.replaceChildren(back, note); box.scrollTop = 0;
    try {
      songNames ??= await (await fetch('/playlists.json')).json();
      const list = songNames[s[2].split('list=')[1]];
      if (mine !== view) return; // they moved on while it loaded
      note.textContent = `${s[0]}: tap any song`;
      box.append(...list.map(([, name], i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', 'false');
        // YouTube takes the songs that follow as a list of ids; 50 keeps the address short
        b.addEventListener('click', () => { load(`${list[i][0]}?playlist=${list.slice(i + 1, i + 51).map((x) => x[0]).join(',')}&`, name, `from my playlist "${s[0]}"`); mark(b); });
        return b;
      }));
    } catch { if (mine === view) note.textContent = "Couldn't get the song names, but the playlist still plays."; }
  }

  function playSong(s) {
    const [title, artist, id] = s;
    load(id + (id.includes('?') ? '&' : '?'), title, artist);
    if (id.includes('list=')) showPlaylist(s); else { showMain(); mark(rows[SONGS.indexOf(s)]); }
  }
  function load(address, title, artist) {
    const f = document.createElement('iframe');
    stop();
    f.src = `https://www.youtube-nocookie.com/embed/${address}autoplay=1&playsinline=1&rel=0`;
    f.title = `${title} on YouTube`; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    player.replaceChildren(f);
    $('#song').textContent = title; $('#artist').textContent = artist;
    $('.songbox').scrollTop = 0; showNow();
  }
  function openRadio() {
    stop(); songs.close(); songs.classList.remove('mini'); songs.showModal();
  }
  // The iframe never moves in the page, because moving it would restart the song.
  function dock() { songs.classList.add('mini'); songs.show(); document.activeElement.blur(); }
  function stopSong() {
    if (!player.querySelector('iframe')) return;
    player.innerHTML = blank; $('#song').textContent = "Prince's picks"; $('#artist').textContent = ''; showMain(); mark(null); showNow();
    if (songs.matches('.mini')) songs.close();
  }
  songs.addEventListener('close', () => { if (!songs.open && player.querySelector('iframe')) dock(); });
  $$('[data-list]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // still a normal link for a new tab
    e.preventDefault(); openRadio(); playSong(SONGS.find((s) => a.href.endsWith(s[2].split('?')[1])));
  }));

  // The visitor's own opening sound is remembered in their browser only.
  let saved;
  try { saved = localStorage.getItem('opening'); } catch { /* storage is blocked: use the default */ }
  const choices = [['pi', 'the digits of π'], ['off', 'nothing'], ...SONGS.map((s) => [s[0], s[0]])];
  let opening = choices.some(([v]) => v === saved) ? saved : OPENING;
  select.append(...choices.map(([v, label]) => new Option(label, v))); select.value = opening;
  select.addEventListener('change', () => { opening = select.value; try { localStorage.setItem('opening', opening); } catch { /* works until the page closes */ } });

  addEventListener('resize', wake); still.addEventListener('change', wake);
  addEventListener('scroll', wake, { passive: true });
  $$('.glow').forEach((g) => g.addEventListener('pointermove', (e) => {
    const b = g.getBoundingClientRect();
    g.style.setProperty('--a', Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI + 90 + 'deg');
  }));
  addEventListener('pointermove', (e) => { Object.assign(mouse, { x: e.clientX, y: e.clientY, t: performance.now() }); wake(); });
  document.addEventListener('visibilitychange', () => { if (ctx && playing) document.hidden ? ctx.suspend() : ctx.resume(); });
  wake();
})();
