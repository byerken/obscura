/* Obscura networking: host-authoritative rooms relayed through public MQTT-over-WebSocket brokers.
 * The host's browser runs the game; guests send actions and receive personalised views.
 * No game server and no WebRTC/NAT issues, so the site works on any static host.
 *
 * Topics (per room):  <BASE>/<CODE>/meta   "closed" broadcast (also the host's last-will, so guests learn if it drops)
 *                     <BASE>/<CODE>/h      guest -> host (a guest "knocks" first; the host answers "here")
 *                     <BASE>/<CODE>/c/<cid> host -> one guest
 */
(function (root) {
  'use strict';
  const BASE = 'obscura-gg/v1';
  const BROKERS = [
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://broker.emqx.io:8084/mqtt',
    'wss://test.mosquitto.org:8081/mqtt',
  ];
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const HEARTBEAT = 4000, TIMEOUT = 14000;

  const rid = n => { let s = ''; const c = 'abcdefghijklmnopqrstuvwxyz0123456789'; for (let i = 0; i < n; i++) s += c[Math.floor(Math.random() * c.length)]; return s; };
  function randomCode() { let s = ''; for (let i = 0; i < 4; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; return s; }
  function available() { return !!(root.mqtt && root.mqtt.connect); }
  const enc = o => JSON.stringify(o);
  const dec = b => { try { return JSON.parse(typeof b === 'string' ? b : new TextDecoder().decode(b)); } catch (e) { return null; } };

  function connect(url, opts) {
    return new Promise((resolve, reject) => {
      const c = root.mqtt.connect(url, Object.assign({ connectTimeout: 7000, reconnectPeriod: 0, clean: true, clientId: 'obs_' + rid(12) }, opts || {}));
      const done = ok => { c.removeAllListeners('connect'); c.removeAllListeners('error'); ok ? resolve(c) : (c.end(true), reject(new Error('connect failed'))); };
      c.once('connect', () => done(true));
      c.once('error', () => done(false));
      setTimeout(() => { if (!c.connected) done(false); }, 8000);
    });
  }
  // Is a host listening on this code? Knock and wait for "here" on our own topic.
  function probe(client, code, ms, cid, keep) {
    return new Promise(resolve => {
      const mine = `${BASE}/${code}/c/${cid}`;
      let found = false, done = false;
      const onMsg = (t, payload) => { if (t === mine) { const m = dec(payload); if (m && m.t === 'here') { found = true; finish(); } } };
      const finish = () => {
        if (done) return; done = true;
        client.removeListener('message', onMsg);
        if (!keep || !found) client.unsubscribe(mine);
        resolve(found);
      };
      client.on('message', onMsg);
      client.subscribe(mine, { qos: 1 }, () => client.publish(`${BASE}/${code}/h`, enc({ cid, t: 'knock' }), { qos: 1 }));
      setTimeout(finish, ms);
    });
  }

  /** Host a room. handlers: onReady(api), onData(conn, msg), onLeave(conn), onError(msg) */
  function host(handlers) {
    const api = { code: null, conns: new Map(), closed: false, client: null };
    let hb = null, client = null;
    (async () => {
      for (const url of BROKERS) {
        try {
          // pick a free code
          let code = null;
          const probeClient = await connect(url);
          for (let i = 0; i < 6 && !code; i++) { const c = randomCode(); if (!(await probe(probeClient, c, 1200, rid(12)))) code = c; }
          probeClient.end(true);
          if (!code) continue;
          const meta = `${BASE}/${code}/meta`;
          client = await connect(url, { will: { topic: meta, payload: 'closed', retain: false, qos: 1 } });
          if (api.closed) { client.end(true); return; }
          api.client = client; api.code = code; api.broker = url;
          client.subscribe(`${BASE}/${code}/h`, { qos: 1 });
          client.on('message', (topic, payload) => {
            const m = dec(payload);
            if (!m || typeof m.cid !== 'string' || m.cid.length > 40) return;
            if (m.t === 'knock') { client.publish(`${BASE}/${code}/c/${m.cid}`, enc({ t: 'here' }), { qos: 1 }); return; }
            let conn = api.conns.get(m.cid);
            if (m.t === 'bye') { if (conn) { api.conns.delete(m.cid); handlers.onLeave(conn); } return; }
            if (!conn) {
              if (m.t !== 'hello') return;
              conn = { cid: m.cid, lastSeen: Date.now() };
              api.conns.set(m.cid, conn);
            }
            conn.lastSeen = Date.now();
            if (m.t === 'ping') return;
            handlers.onData(conn, m);
          });
          client.on('close', () => { if (!api.closed) handlers.onError('Lost connection to the relay. Your room has closed.'); api.closed = true; clearInterval(hb); });
          hb = setInterval(() => {
            const now = Date.now();
            for (const [cid, conn] of api.conns) if (now - conn.lastSeen > TIMEOUT) { api.conns.delete(cid); handlers.onLeave(conn); }
          }, 2000);
          handlers.onReady(api);
          return;
        } catch (e) { /* try next broker */ }
      }
      handlers.onError('Couldn\'t reach any relay server. Check your connection and try again.');
    })();
    api.send = (conn, msg) => { if (client && client.connected && api.code) client.publish(`${BASE}/${api.code}/c/${conn.cid}`, enc(msg), { qos: 0 }); };
    api.close = () => {
      api.closed = true; clearInterval(hb);
      if (client) { try { client.publish(`${BASE}/${api.code}/meta`, 'closed', { qos: 1 }, () => client.end(true)); setTimeout(() => client.end(true), 800); } catch (e) { /* ignore */ } }
    };
    return api;
  }

  /** Join a room. handlers: onOpen(api), onData(msg), onClose(), onError(msg) */
  function join(code, handlers, cid) {
    code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '');
    cid = cid || rid(16);
    const api = { code, cid, closed: false };
    let client = null, hb = null, lastHost = Date.now();
    (async () => {
      // knock on every broker at once; the first one with a host answering wins
      let winner = null;
      const tries = BROKERS.map(async url => {
        let c;
        try { c = await connect(url); } catch (e) { return; }
        if (api.closed || winner) { c.end(true); return; }
        const ok = await probe(c, code, 6000, cid, true);
        if (ok && !winner && !api.closed) { winner = { c, url }; } else c.end(true);
      });
      await Promise.race([Promise.all(tries), new Promise(r => { const iv = setInterval(() => { if (winner || api.closed) { clearInterval(iv); r(); } }, 100); })]);
      if (api.closed) { if (winner) winner.c.end(true); return; }
      if (!winner) { handlers.onError('No open room with that code. Check it and try again.'); return; }
      client = winner.c; api.broker = winner.url;
      const mine = `${BASE}/${code}/c/${cid}`, meta = `${BASE}/${code}/meta`;
      client.subscribe(meta, { qos: 1 });
      client.on('message', (topic, payload) => {
        if (topic === meta) { if (String(payload) === 'closed') end(); return; }
        if (topic !== mine) return;
        lastHost = Date.now();
        const m = dec(payload); if (m) handlers.onData(m);
      });
      client.on('close', () => end());
      lastHost = Date.now();
      hb = setInterval(() => {
        api.send({ t: 'ping' });
        if (Date.now() - lastHost > TIMEOUT + 4000) end();
      }, HEARTBEAT);
      handlers.onOpen(api);
    })();
    function end() { if (api.closed) return; api.closed = true; clearInterval(hb); try { client && client.end(true); } catch (e) { /* ignore */ } handlers.onClose(); }
    api.send = msg => { if (client && client.connected) client.publish(`${BASE}/${code}/h`, enc(Object.assign({ cid }, msg)), { qos: 1 }); };
    api.close = () => { if (api.closed) return; api.closed = true; clearInterval(hb); try { api.send({ t: 'bye' }); setTimeout(() => client && client.end(true), 300); } catch (e) { /* ignore */ } };
    return api;
  }

  root.Net = { available, host, join, randomCode };
})(window);
