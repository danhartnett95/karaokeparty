/* Karaoke Party — DEMO MODE (for the design preview only; never deployed to karaokeparty.io).
   Stands in for Spotify and the lyrics service so every screen works without logging in.
   Songs, artists, album art and lyrics here are made up. No music plays. */
(function () {
  'use strict';

  // ---------- storage that always works (the preview frame may block localStorage) ----------
  function memoryStorage() {
    const m = new Map();
    return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k),
      clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } };
  }
  let persistent = true;
  for (const name of ['localStorage', 'sessionStorage']) {
    try { const s = window[name]; s.setItem('__kp_t', '1'); s.removeItem('__kp_t'); }
    catch (e) { if (name === 'localStorage') persistent = false; try { Object.defineProperty(window, name, { value: memoryStorage(), configurable: true }); } catch (e2) { /* ignore */ } }
  }
  const LS = window.localStorage;

  // Logged-in "Spotify" session so the game skips the login screen
  LS.setItem('spotifyAccessToken', 'demo-access');
  LS.setItem('spotifyRefreshToken', 'demo-refresh');
  LS.setItem('spotifyTokenExpiresAt', String(Date.now() + 365 * 864e5));

  // ---------- made-up music library ----------
  const LANDING = '4xUYhdcMjWStxOGWsTCfya';
  const CATEGORIES = {
    '7wdYvn9s0RJtNZzKiEcJxg': 'All 2000s', '13OyKBqoMBb8VVo7lkUJfk': 'All 90s', '4llfQFXs5fFVcwMNEXl6cc': 'All 80s',
    '13WDXtfk6a2qHg37syIpZn': 'All 70s', '1FF0ZcjKMp4pXZEbQdv4Oy': 'Punk & Alt Rock', '6GiV8bx7Qsdsyu43lkSmSw': 'Hip-Hop & Rap',
    '1q7zj9fY6uksSbMDMBrMjQ': 'All 2010s', '07ENpT7fw3SbuzBuMIwIfg': 'All 2020s', '3Xro0Z8bTqTMqsEIqVMnOU': 'Country',
    '6BkeJZZXFyCIe8ioZcTPSh': 'Classic Rock', '11y6TdxNbv3xF1Kt3IGzrs': 'Dance & EDM'
  };
  const WORD_A = ['Neon', 'Midnight', 'Electric', 'Golden', 'Velvet', 'Paper', 'Silver', 'Wild', 'Broken', 'Summer', 'Lonely', 'Cosmic', 'Sugar', 'Diamond', 'Desert', 'Crystal', 'Backseat', 'Downtown', 'Satellite', 'Sunday'];
  const WORD_B = ['Heartbeat', 'Highway', 'Dreams', 'Lights', 'Fever', 'Skyline', 'Radio', 'Echoes', 'Rodeo', 'Thunder', 'Parade', 'Hearts', 'Weekend', 'Daydream', 'Getaway', 'Romance', 'Shadows', 'Freeway', 'Disco', 'Lullaby'];
  const EXTRAS = ['', '', '', '', ' (Remastered)', ' (feat. Nova Kid)', ' - Radio Edit', ''];
  const ARTISTS = ['The Velvet Static', 'Luna Rivers', 'DJ Afterglow', 'Marcus Gold', 'The Night Owls', 'Kacey Lane', 'Big Tex & the Wranglers', 'Saint Cassidy', 'Echo Park Social Club', 'Jayde Monroe', 'MC Lowkey', 'The Cassette Kids', 'Ruby Vega', 'Northbound', 'Lil Stardust', 'The Copper Pennies'];
  const LYRIC = ['We were dancing in the neon light', 'Turn it up', 'Hold on to tonight', 'Driving with the windows down and the radio loud', 'Oh oh oh', 'Under the city lights we sing along', 'Just one more song before the morning comes', 'Take me back to the start of the summer when we were young', 'Hey hey', 'Every heartbeat keeps on calling out your name', 'Never let it fade', 'Lights go down and the crowd goes wild', 'Sing it back to me', 'Spinning round and round', 'This is our song'];

  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  function art(seed) {
    const h = hash(seed), hue = h % 360, hue2 = (hue + 40 + (h >>> 8) % 120) % 360, shape = (h >>> 4) % 3;
    const fg = shape === 0 ? `<circle cx="320" cy="320" r="${140 + (h >>> 12) % 90}" fill="hsl(${hue2} 90% 62%)"/>`
      : shape === 1 ? `<rect x="150" y="150" width="340" height="340" rx="40" transform="rotate(${(h >>> 9) % 45} 320 320)" fill="hsl(${hue2} 85% 60%)"/>`
      : `<path d="M0 ${420 + (h >>> 10) % 120} Q320 ${160 + (h >>> 7) % 160} 640 ${400 + (h >>> 13) % 140} V640 H0Z" fill="hsl(${hue2} 80% 58%)"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 70% 45%)"/><stop offset="1" stop-color="hsl(${(hue + 200) % 360} 60% 18%)"/></linearGradient></defs><rect width="640" height="640" fill="url(#g)"/>${fg}</svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  const tracksCache = {};
  function tracksFor(pid) {
    if (tracksCache[pid]) return tracksCache[pid];
    const n = pid === LANDING ? 12 : 60;
    const items = [];
    for (let i = 0; i < n; i++) {
      const h = hash(pid + i);
      const name = `${WORD_A[h % WORD_A.length]} ${WORD_B[(h >>> 5) % WORD_B.length]}${EXTRAS[(h >>> 11) % EXTRAS.length]}`;
      const artist = ARTISTS[(h >>> 15) % ARTISTS.length];
      items.push({ track: { uri: `spotify:track:demo${pid.slice(0, 6)}${String(i).padStart(3, '0')}`, name, duration_ms: 170000 + (h % 90) * 1000,
        artists: [{ id: 'demoartist' + ((h >>> 15) % ARTISTS.length), name: artist }],
        album: { name: `${WORD_B[(h >>> 3) % WORD_B.length]} Sessions`, images: [{ url: art(pid + i), width: 640, height: 640 }] } } });
    }
    return (tracksCache[pid] = items);
  }
  function lrcFor(uri) {
    const h = hash(uri); const lines = []; let t = 6 + (h % 10);
    for (let i = 0; i < 70; i++) {
      const s = Math.floor(t); lines.push(`[${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}.${String(Math.round((t % 1) * 100)).padStart(2, '0')}] ${LYRIC[(h + i * 7) % LYRIC.length]}`);
      t += (i % 9 === 8) ? 12 : 2.4 + ((h >>> (i % 20)) % 20) / 10; // a longer instrumental gap now and then
    }
    return lines.join('\n');
  }
  const hasLyrics = uri => hash(uri) % 7 !== 3; // about 1 in 7 songs has no lyrics (album art only), like real games
  const slowLyrics = () => LS.getItem('kpDemoSlowLyrics') === '1';

  // ---------- pretend Spotify player (shared by the "Web API" and the "SDK") ----------
  const S = { playing: false, uri: null, posAt: 0, startedAt: 0, volume: 1 };
  const pos = () => (S.playing ? S.posAt + (Date.now() - S.startedAt) : S.posAt);
  window.__kpDemoPlayer = S;

  class Player {
    constructor(o) { this.l = {}; this.o = o; }
    addListener(e, cb) { this.l[e] = cb; return true; }
    removeListener() { return true; }
    connect() { setTimeout(() => { this.l.ready && this.l.ready({ device_id: 'demo-device' }); }, 150); return Promise.resolve(true); }
    disconnect() {}
    activateElement() { return Promise.resolve(); }
    async getCurrentState() { return S.uri ? { paused: !S.playing, position: pos(), duration: 200000, track_window: { current_track: { uri: S.uri } } } : null; }
    async setVolume(v) { S.volume = v; }
    async getVolume() { return S.volume; }
    async pause() { S.posAt = pos(); S.playing = false; }
    async resume() { S.startedAt = Date.now(); S.playing = true; }
    async togglePlay() { return S.playing ? this.pause() : this.resume(); }
    async seek(ms) { S.posAt = ms; S.startedAt = Date.now(); }
  }
  window.Spotify = { Player };

  // ---------- answer the game's network calls in the page ----------
  const realFetch = window.fetch.bind(window);
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
  const none = () => new Response(null, { status: 204 });
  window.fetch = async function (input, init) {
    let url; try { url = new URL(typeof input === 'string' ? input : input.url, location.href); } catch (e) { return realFetch(input, init); }
    const m = ((init && init.method) || 'GET').toUpperCase();
    const p = url.pathname;
    if (url.host === 'accounts.spotify.com') return json({ access_token: 'demo-access', refresh_token: 'demo-refresh', expires_in: 3600 });
    if (url.host === 'lrclib.net') {
      await new Promise(r => setTimeout(r, slowLyrics() ? 120 : 10));
      const name = url.searchParams.get('track_name') || '';
      if (p === '/api/get') {
        const all = Object.values(tracksCache).flat().map(x => x.track);
        const t = all.find(x => x.name.startsWith(name) || name.startsWith(x.name.split(' (')[0].split(' - ')[0]));
        if (!t || !hasLyrics(t.uri)) return json({ statusCode: 404 }, 404);
        return json({ trackName: name, artistName: t.artists[0].name, duration: Math.round(t.duration_ms / 1000), instrumental: false, syncedLyrics: lrcFor(t.uri) });
      }
      return json([]);
    }
    if (url.host !== 'api.spotify.com') return realFetch(input, init);
    await new Promise(r => setTimeout(r, 40));
    if (p === '/v1/me/player/play' && m === 'PUT') {
      let b = {}; try { b = JSON.parse((init && init.body) || '{}'); } catch (e) { /* ignore */ }
      if (b.uris && b.uris[0]) { S.uri = b.uris[0]; S.posAt = b.position_ms || 0; } S.startedAt = Date.now(); S.playing = true; return none();
    }
    if (p === '/v1/me/player/pause') { S.posAt = pos(); S.playing = false; return none(); }
    if (p === '/v1/me/player/seek') { S.posAt = Number(url.searchParams.get('position_ms')) || 0; S.startedAt = Date.now(); return none(); }
    if (p === '/v1/me/player/volume') { S.volume = Number(url.searchParams.get('volume_percent')) / 100; return none(); }
    if (p === '/v1/me/player' && m === 'GET') return json(S.uri ? { is_playing: S.playing, progress_ms: pos(), device: { id: 'demo-device', volume_percent: Math.round(S.volume * 100) }, item: { uri: S.uri, name: '', artists: [] } } : { is_playing: false, device: { id: 'demo-device' }, item: null });
    if (p.startsWith('/v1/me/player')) return none();
    if (p === '/v1/me') return json({ id: 'demo', display_name: 'Demo', product: 'premium' });
    if (p === '/v1/me/playlists') return json({ items: [], next: null });
    const pl = /^\/v1\/playlists\/([^/]+)(\/tracks)?$/.exec(p);
    if (pl) {
      const pid = pl[1]; const items = tracksFor(pid);
      if (!pl[2]) return json({ id: pid, name: pid === LANDING ? 'Landing Screen Karaoke Party' : (CATEGORIES[pid] || 'Mixed Bag'), public: true, collaborative: false, owner: { display_name: 'Demo' }, tracks: { total: items.length } });
      if (!slowLyrics() && typeof window.storeKaraokeLyrics === 'function' && typeof window.parseLrcLyrics === 'function') {
        // Lyrics "already downloaded" so the board appears right away (tick "slow lyrics" in the panel to see the loading screen)
        for (const { track } of items) {
          try { if (window.getStoredKaraokeLyrics && window.getStoredKaraokeLyrics(track.uri) !== undefined) continue;
            window.storeKaraokeLyrics(track.uri, hasLyrics(track.uri) ? { lines: window.parseLrcLyrics(lrcFor(track.uri)), matched: track.name } : null); } catch (e) { /* ignore */ }
        }
      }
      return json({ items, next: null, total: items.length });
    }
    if (p === '/v1/artists') return json({ artists: (url.searchParams.get('ids') || '').split(',').map((id, k) => ({ id, name: id, popularity: 35 + (hash(id) + k) % 60 })) });
    return json({});
  };

  // ---------- demo panel: jump straight to any screen ----------
  const VIEWS = [
    ['connect', 'Connect screen'], ['title', 'Title screen'], ['teams', 'Pick teams'], ['names', 'Team names'], ['categories', 'Categories'],
    ['loading', 'Lyrics loading'], ['board', 'Game board'], ['card', 'Song card'], ['revealed', 'Song revealed'],
    ['karaoke', 'Karaoke lyrics'], ['winner', 'Winner screen']
  ];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function until(fn, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { try { const v = fn(); if (v) return v; } catch (e) { /* keep waiting */ } await wait(60); } throw new Error('timed out'); }
  const $ = s => document.querySelector(s);
  const shown = el => !!el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';
  const tap = el => { if (!el) throw new Error('missing'); el.click(); };

  async function toTitle() {
    if (!shown($('#continueBtn'))) { await until(() => shown($('#connectContinueBtn'))); tap($('#connectContinueBtn')); }
    await until(() => shown($('#continueBtn')));
  }
  async function toTeams() { await toTitle(); tap($('#continueBtn')); await until(() => shown($('.team-count-btn[data-team-count="3"]'))); }
  async function toNames() {
    await toTeams(); tap($('.team-count-btn[data-team-count="3"]')); await until(() => document.querySelectorAll('.team-name-input').length >= 3);
    ['The Rockstars', 'Mic Droppers', 'High Notes'].forEach((n, i) => { const el = document.querySelectorAll('.team-name-input')[i]; el.value = n; el.dispatchEvent(new Event('input', { bubbles: true })); });
    // pick a different colour for each team, the way a player would (clicking a swatch)
    const want = ['#ff0000', '#00ffff', '#ffff00'];
    document.querySelectorAll('.team-color-options').forEach((box, i) => {
      const opts = [...box.querySelectorAll('.team-color-option')];
      const pick = opts.find(o => (o.dataset.value || '').toLowerCase() === want[i]) || opts[i * 2] || opts[0];
      if (pick) pick.click();
    });
    try { checkTeamNamingComplete(); } catch (e) { /* ignore */ }
    try { const sel = document.querySelector('.team-color-select.open, .open'); if (sel) sel.classList.remove('open'); } catch (e) { /* ignore */ }
  }
  async function toCategories() { await toNames(); tap($('#teamNamingContinueBtn')); await until(() => document.querySelectorAll('.playlist-button').length >= 6 && shown($('.playlist-button'))); }
  async function startGame() {
    await toCategories(); const b = document.querySelectorAll('.playlist-button'); [0, 8, 4, 1, 5, 9].forEach(i => b[i] && b[i].click());
    tap($('#categoryContinueBtn'));
  }
  async function toBoard() {
    await startGame();
    await until(() => document.querySelectorAll('.question-cell').length === 30 && shown($('#board')) && (!$('#loadingSpinner') || $('#loadingSpinner').classList.contains('hidden')), 120000);
    try { const sc = [1200, 800, 1500]; teams.forEach((t, i) => { t.score = sc[i] || 0; t.correctSongs = [3, 2, 4][i] || 0; }); updateScoreboard(); } catch (e) { /* ignore */ }
  }
  async function openCard(wantLyrics) {
    await toBoard(); await wait(300);
    const cells = [...document.querySelectorAll('.question-cell:not(.disabled)')];
    let cell = cells[1];
    if (wantLyrics) cell = cells.find(c => { try { return hasLyrics(tileSpotifyTracks[+c.dataset.category][+c.dataset.value].uri); } catch (e) { return false; } }) || cell;
    tap(cell); await until(() => $('#modal').classList.contains('show'));
  }
  async function reveal(wantLyrics) { await openCard(wantLyrics); await wait(1500); tap($('#revealBtn')); await wait(400); }
  const RUN = {
    connect: async () => {}, title: toTitle, teams: toTeams, names: toNames, categories: toCategories,
    loading: async () => { LS.setItem('kpDemoSlowLyrics', '1'); await startGame(); },
    board: toBoard, card: () => openCard(false), revealed: () => reveal(false),
    karaoke: async () => { await reveal(true); await until(() => shown($('#karaokeBtn'))); S.posAt = 30000; S.startedAt = Date.now(); S.playing = true; tap($('#karaokeBtn')); },
    winner: async () => { await toBoard(); try { showWinnerCelebration(); } catch (e) { /* ignore */ } }
  };

  function go(view) {
    if (view === 'loading' || LS.getItem('kpDemoSlowLyricsPinned') === '1') LS.removeItem('karaokeLyricsStore.v1');
    if (view !== 'loading') LS.setItem('kpDemoSlowLyrics', LS.getItem('kpDemoSlowLyricsPinned') === '1' ? '1' : '0');
    LS.setItem('kpDemoView', view);
    if (persistent) { location.reload(); return; }
    run(view); // storage can't survive a reload here: drive it from the current page
  }
  async function run(view) {
    setStatus('Going to ' + (VIEWS.find(v => v[0] === view) || [, view])[1] + '…');
    try { await RUN[view](); setStatus(''); const d = document.getElementById('kpDemo'); if (d && view !== 'connect') d.open = false; } catch (e) { setStatus('Could not reach that screen. Try again.'); }
    highlight(view);
  }

  let statusEl, listEl;
  function setStatus(t) { if (statusEl) { statusEl.textContent = t; statusEl.hidden = !t; } }
  function highlight(view) { if (listEl) listEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-current', b.dataset.view === view ? 'true' : 'false')); }

  function buildPanel() {
    const css = document.createElement('style');
    css.textContent = `
#kpDemo{position:fixed;left:12px;bottom:12px;z-index:2147483000;font:13px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#e9eefc}
#kpDemo>summary{list-style:none;cursor:pointer;background:#0d1433;border:1px solid #3d4f99;border-radius:999px;padding:8px 14px;box-shadow:0 4px 14px rgba(0,0,0,.45);user-select:none;display:inline-block}
#kpDemo>summary::-webkit-details-marker{display:none}
#kpDemo[open]>summary{border-radius:12px 12px 0 0;border-bottom-color:transparent}
#kpDemo .kp-body{background:#0d1433;border:1px solid #3d4f99;border-radius:0 12px 12px 12px;padding:10px;width:220px;box-shadow:0 8px 24px rgba(0,0,0,.5)}
#kpDemo .kp-list{display:grid;gap:4px}
#kpDemo button{font:inherit;color:inherit;text-align:left;background:#16204a;border:1px solid transparent;border-radius:8px;padding:7px 10px;cursor:pointer}
#kpDemo button:hover{border-color:#ff2e97}
#kpDemo button[aria-current=true]{background:#ff2e97;color:#fff}
#kpDemo button:focus-visible{outline:2px solid #22e4ff;outline-offset:1px}
#kpDemo label{display:flex;gap:8px;align-items:center;margin-top:8px;cursor:pointer}
#kpDemo .kp-note{margin:8px 0 0;color:#9aa8d6;font-size:12px}
#kpDemo .kp-status{margin:8px 0 0;color:#ffd166}`;
    document.head.appendChild(css);
    const d = document.createElement('details'); d.id = 'kpDemo';
    d.open = true;
    d.innerHTML = `<summary>Demo mode: jump to a screen</summary><div class="kp-body"><div class="kp-list"></div>
<label><input type="checkbox" id="kpTv"> TV-safe mode</label>
<label><input type="checkbox" id="kpSlow"> Slow lyrics loading</label>
<p class="kp-status" hidden></p>
<p class="kp-note">Made-up songs and lyrics, no music. Press H to hide this panel.</p></div>`;
    document.body.appendChild(d);
    listEl = d.querySelector('.kp-list'); statusEl = d.querySelector('.kp-status');
    listEl.innerHTML = VIEWS.map(([v, label]) => `<button type="button" data-view="${v}">${label}</button>`).join('');
    listEl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.view); });
    const tv = d.querySelector('#kpTv');
    try { tv.checked = document.body.classList.contains('tv-safe'); } catch (e) { /* ignore */ }
    tv.addEventListener('change', () => { try { setTvSafeMode(tv.checked); } catch (e) { document.body.classList.toggle('tv-safe', tv.checked); } });
    const slow = d.querySelector('#kpSlow'); slow.checked = LS.getItem('kpDemoSlowLyricsPinned') === '1';
    slow.addEventListener('change', () => { LS.setItem('kpDemoSlowLyricsPinned', slow.checked ? '1' : '0'); LS.setItem('kpDemoSlowLyrics', slow.checked ? '1' : '0'); });
    addEventListener('keydown', e => { if ((e.key === 'h' || e.key === 'H') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) d.hidden = !d.hidden; });
  }

  addEventListener('load', () => {
    buildPanel();
    // Return to the screen you were on (also after the preview is updated, which reloads the page)
    const view = LS.getItem('kpDemoView') || 'board';
    setTimeout(() => run(view), 400);
  });
})();
