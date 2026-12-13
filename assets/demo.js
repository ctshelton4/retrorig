/* RetroRig phone remote, demo mode.
   The real page talks to the rig at home over Wi-Fi. Here every /api call is answered in the browser
   from sample data (demo-data.js), so the whole page works but nothing leaves this tab. */
(function () {
  var D = window.DEMO, w = window;
  var realFetch = w.fetch.bind(w);
  var S = JSON.parse(JSON.stringify(D.state));
  var tv = JSON.parse(JSON.stringify(D.tv));
  var settings = JSON.parse(JSON.stringify(D.settings));
  var watch = JSON.parse(JSON.stringify(D.watch));
  var idle = JSON.parse(JSON.stringify(D.idle));
  var startedAt = 0, potato = 0;
  var songs = D.songs, song = 0, music = { installed: true, running: true, window: true, playing: false, song: '', artist: '', volume: 80 };

  function games() { return D.games; }
  function byId(id) { return games().filter(function (g) { return g.id === id; })[0]; }
  function nowState() {
    var s = JSON.parse(JSON.stringify(S));
    if (s.nowPlaying) { var sec = Math.floor((Date.now() - startedAt) / 1000); s.playingSeconds = sec; s.playingMinutes = Math.floor(sec / 60); }
    s.potato = potato;
    return s;
  }
  function musicState() {
    var m = JSON.parse(JSON.stringify(music));
    if (m.playing) { m.song = songs[song][0]; m.artist = songs[song][1]; }
    return m;
  }
  function launch(g) { S.nowPlaying = g.title; S.app = 'retroarch'; startedAt = Date.now(); }
  function reply(o, code) {
    return new Promise(function (r) { setTimeout(function () { r(new Response(JSON.stringify(o), { status: code || 200, headers: { 'Content-Type': 'application/json' } })); }, 120 + Math.random() * 180); });
  }
  function err(msg, code) { return reply({ error: msg }, code || 409); }

  function route(path, q, m, b) {
    if (m === 'GET') {
      switch (path) {
        case '/api/state': return reply(nowState());
        case '/api/stats': return reply(D.stats);
        case '/api/health': return reply(D.health);
        case '/api/doctor': return reply(D.doctor);
        case '/api/picks': return reply(D.picks);
        case '/api/idle': return reply(idle);
        case '/api/music': return reply(musicState());
        case '/api/tv': return reply(tv);
        case '/api/watch': return reply(watch);
        case '/api/settings': return reply(settings);
        case '/api/pause': return reply({ enabled: true, open: false, emulator: S.nowPlaying ? 'retroarch' : '', title: S.nowPlaying, combo: 'back+x', actions: S.nowPlaying ? D.pauseActions : [] });
        case '/api/now':
          if (!S.nowPlaying) return reply(D.now);
          var g = games().filter(function (x) { return x.title === S.nowPlaying; })[0] || {};
          var n = JSON.parse(JSON.stringify(D.now));
          n.playing = true; n.title = S.nowPlaying; n.platform = g.platform || ''; n.app = 'retroarch'; n.minutes = Math.floor((Date.now() - startedAt) / 60000);
          return reply(n);
        case '/api/games':
          var t = (q.get('q') || '').toLowerCase(), lim = +(q.get('limit') || 40);
          var PC = ['Banjo-Kazooie', "Legend of Zelda, The: Majora's Mask", 'Legend of Zelda, The: Ocarina of Time', 'Mario Kart 64', 'Paper Mario', 'Star Fox 64', 'Super Mario 64'];
          var pcOnly = q.get('pc') === '1';
          var list = games().map(function (x) { x.pc = x.platform === 'Nintendo 64' && PC.indexOf(x.title) >= 0; return x; })
            .filter(function (x) { return (!t || x.title.toLowerCase().indexOf(t) >= 0 || (x.platform || '').toLowerCase().indexOf(t) >= 0) && (!pcOnly || x.pc); });
          return reply(list.slice(0, lim));
        case '/api/platforms': return reply(D.platforms);
      }
      if (path.indexOf('/api/queue/') === 0) return reply(nowState());
      return err('Not in the demo', 404);
    }
    if (m === 'DELETE' && path.indexOf('/api/queue/') === 0) {
      var qi = parseInt(path.slice(11), 10);
      if (qi >= 0 && qi < S.queue.length) S.queue.splice(qi, 1);
      return reply(nowState());
    }
    switch (path) {
      case '/api/play':
        if (S.nowPlaying) return err('A game is running. Quit it first.');
        var pg = b.id ? byId(b.id) : null;
        if (!pg && b.index !== undefined && S.queue[b.index]) { pg = byId(S.queue[b.index].id); S.queue.splice(b.index, 1); }
        if (!pg) return err('Pick a game first', 400);
        launch(pg); return reply(nowState());
      case '/api/queue':
        var qg = byId(b.id); if (!qg) return err('unknown game', 404);
        if (S.queue.length >= 20) return err('queue full');
        S.queue.push({ added: new Date().toTimeString().slice(0, 5), id: qg.id, title: qg.title, platform: qg.platform, who: b.who || 'TV' });
        return reply(nowState());
      case '/api/queue/next':
        if (!S.queue.length) return err('The queue is empty', 404);
        var nx = byId(S.queue[0].id); S.queue.shift(); if (nx) launch(nx); return reply(nowState());
      case '/api/surprise':
        if (S.nowPlaying) return err('A game is running. Quit it first.');
        var pool = games().filter(function (x) { return x.stars >= 3.5; }); if (!pool.length) pool = games();
        var sg = pool[Math.floor(Math.random() * pool.length)]; launch(sg);
        return reply({ id: sg.id, title: sg.title, platform: sg.platform });
      case '/api/potato':
        potato = +b.minutes || 0; return reply({ minutes: potato });
      case '/api/pause':
        if (b.action === 'quit') { S.nowPlaying = ''; S.app = ''; }
        return reply({ ok: true });
      case '/api/idle':
        if (b.now) idle.active = true; if (b.wake) idle.active = false; return reply(idle);
      case '/api/settings':
        Object.keys(b).forEach(function (k) { settings.values[k] = b[k]; }); return reply(settings);
      case '/api/doctor': return reply({ running: false });
      case '/api/snap': return err('Snap grabs whatever is on the TV. In the demo there is no TV, so try it on the real rig.', 409);
      case '/api/report': return reply({ ok: true, id: 'demo' });
      case '/api/music':
        if (b.cmd === 'play') music.playing = !music.playing;
        else if (b.cmd === 'next') { song = (song + 1) % songs.length; music.playing = true; }
        else if (b.cmd === 'prev') { song = (song + songs.length - 1) % songs.length; music.playing = true; }
        else if (b.volume !== undefined) music.volume = Math.max(0, Math.min(100, +b.volume));
        else if (b.delta !== undefined) music.volume = Math.max(0, Math.min(100, music.volume + +b.delta));
        return reply(musicState());
      case '/api/tv/power': tv.on = !!b.on; watch.on = tv.on; tv.power = tv.on ? 'Active' : 'Off'; return reply(tv);
      case '/api/tv/volume':
        if (b.mute !== undefined) tv.muted = !!b.mute;
        if (b.volume !== undefined) tv.volume = +b.volume; else if (b.delta !== undefined) tv.volume = Math.max(0, Math.min(100, tv.volume + +b.delta));
        return reply({ ok: true, volume: tv.volume, muted: tv.muted });
      case '/api/tv/input': tv.input = tv.rigInput; tv.app = 'com.webos.app.hdmi4'; watch.onTvApp = false; return reply(tv);
      case '/api/tv/rigInput': case '/api/tv/screen': case '/api/tv/picture': return reply(tv);
      case '/api/tv/pair': return reply(tv);
      case '/api/watch/launch':
        var a = watch.apps.filter(function (x) { return x.id === b.id; })[0];
        watch.onTvApp = true; watch.app = b.id; return reply({ ok: true, note: 'Demo: the TV would open ' + (a ? a.title : 'the app') + ' now' });
      case '/api/watch/key': case '/api/watch/text': return reply({ ok: true });
    }
    return reply({ ok: true });
  }

  w.fetch = function (input, init) {
    var url = new URL(typeof input === 'string' ? input : input.url, location.href);
    var i = url.pathname.indexOf('/api/');
    if (i < 0) return realFetch(input, init);
    var path = url.pathname.slice(i), m = ((init && init.method) || 'GET').toUpperCase(), b = {};
    try { if (init && init.body) b = JSON.parse(init.body); } catch (e) {}
    return route(path, url.searchParams, m, b);
  };

  // Pages that only exist on the rig: the booklet is part of this site, the rest are explained.
  var onRig = { '/now': 'The game guide', '/scores': 'High scores', '/moments': 'Moments', '/replays': 'Replays', '/wrapped': 'Wrapped', '/zine': 'The monthly zine' };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="/"]');
    if (!a) return;
    var h = a.getAttribute('href'), p = h.split('#')[0].split('?')[0];
    e.preventDefault();
    if (p === '/guide') { location.href = '../booklet/' + (h.indexOf('#') >= 0 ? h.slice(h.indexOf('#')) : ''); return; }
    if (p === '/' || p === '') { location.href = './'; return; }
    if (w.RR) RR.toast((onRig[p] || 'That page') + ' lives on the rig at home. This demo is just the phone remote.', { icon: 'info' });
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    if (w.RR) { RR.art = function () { return 'data:,'; }; }
    if (w.self !== w.top) return; // inside the landing page's phone frame: the caption says demo
    var bar = document.createElement('div');
    bar.className = 'demo-bar';
    bar.innerHTML = '<b>Demo</b> Sample data, nothing is connected. At home this page opens from a QR code on the TV. <a href="../">About the rig</a>';
    document.body.insertBefore(bar, document.body.firstChild);
  });
})();
