// Regression tests for the sync layer (the third <script> in index.html).
// Run: node tests/sync.test.js     (Node 18+, no dependencies)
//
// The REAL shim code is executed in a sandbox against an in-memory fake of
// Supabase, IndexedDB and localStorage. Each "session" is a fresh sandbox that
// shares the storage of the previous one, like reopening a browser tab.
// Bytes are JSON response bodies, the part that grows with the table.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const SHIM = scripts[scripts.length - 1];
const APP = scripts[scripts.length - 2];

let failures = 0, passes = 0;
function check(name, ok, detail) {
  if (ok) { passes++; console.log('  PASS ' + name); }
  else { failures++; console.log('  FAIL ' + name + (detail ? '  -> ' + detail : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------------------------------------------------------------- fake table
function makeTable(n) {
  const pad = 'x'.repeat(2100);                       // ~2,300 chars a row, like the live data
  const base = Date.parse('2026-12-04T09:00:00Z');
  const rows = [];
  for (let i = 0; i < n; i++) rows.push({
    id: 's' + String(i).padStart(5, '0'),
    data: { id: 's' + i, name: 'Startup ' + i, callStatus: 'Called', notes: pad },
    updated_at: new Date(base - i * 60000).toISOString()
  });
  return rows;
}

// ---------------------------------------------------------------- fake Supabase
function makeSupabase(table, log, channels) {
  function builder() {
    const st = { filters: [], order: [], head: false, count: false, from: 0, to: null, limit: null, cols: '*', kind: 'page' };
    const b = {
      select(cols, o) { st.cols = cols; if (o && o.head) st.head = true; if (o && o.count) st.count = true; return b; },
      order(c, o) { st.order.push([c, o && o.ascending === false ? -1 : 1]); return b; },
      range(f, t) { st.from = f; st.to = t; return b; },
      gt(c, v) { st.filters.push(r => r[c] > v); st.kind = 'delta'; return b; },
      eq(c, v) { st.filters.push(r => r[c] === v); return b; },
      in(c, v) { st.filters.push(r => v.includes(r[c])); return b; },
      limit(n) { st.limit = n; return b; },
      maybeSingle() { return b; },
      then(res) {
        let rows = table.filter(r => st.filters.every(f => f(r)));
        rows.sort((a, c) => { for (const [k, d] of st.order) { if (a[k] < c[k]) return -d; if (a[k] > c[k]) return d; } return 0; });
        const total = rows.length;
        if (st.to != null) rows = rows.slice(st.from, st.to + 1);
        if (st.limit != null) rows = rows.slice(0, st.limit);
        rows = rows.slice(0, 1000);                     // Supabase max-rows
        const cols = st.cols.split(',');
        const out = rows.map(r => { const o = {}; cols.forEach(c => { o[c] = r[c]; }); return o; });
        const body = st.head ? '' : JSON.stringify(out);
        log.push({ kind: st.head ? 'head' : st.kind, rows: st.head ? 0 : out.length, bytes: body.length });
        res({ data: st.head ? null : out, count: st.count ? total : null, error: null });
      }
    };
    return b;
  }
  return {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u1', email: 'tester@kdem', user_metadata: {} }, access_token: 't' } } }), signOut: async () => {} },
    from: (t) => t === 'startups' ? builder() : { select() { return this; }, eq() { return this; }, in() { return this; }, maybeSingle: async () => ({ data: { role: 'editor' } }) },
    channel() {
      const ch = { state: 'joined', handler: null, statusCb: null,
        on(_e, _f, h) { ch.handler = h; return ch; },
        subscribe(cb) { ch.statusCb = cb; return ch; } };
      channels.push(ch); return ch;
    },
    removeChannel() {}
  };
}

// ---------------------------------------------------------------- fake IndexedDB
function makeIDB(disk, counters) {
  return {
    open() {
      const rq = {};
      setTimeout(() => {
        const db = {
          createObjectStore() { disk.created = true; },
          transaction() {
            const tx = {
              objectStore() {
                return {
                  get(k) { const r = {}; setTimeout(() => { r.result = disk.map.has(k) ? structuredClone(disk.map.get(k)) : undefined; r.onsuccess && r.onsuccess(); }, 0); return r; },
                  put(v, k) { const c = structuredClone(v); setTimeout(() => { disk.map.set(k, c); counters.puts++; tx.oncomplete && tx.oncomplete(); }, 0); }
                };
              }
            };
            return tx;
          }
        };
        rq.result = db;
        if (!disk.created && rq.onupgradeneeded) rq.onupgradeneeded();
        rq.onsuccess && rq.onsuccess();
      }, 0);
      return rq;
    }
  };
}

// ---------------------------------------------------------------- one browser session
async function session(opts) {
  const log = [], channels = [], intervals = [], counters = { puts: 0 }, snaps = [];
  const listeners = {};
  const doc = {
    visibilityState: 'visible',
    addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f); },
    removeEventListener() {}, getElementById() { return null; },
    body: {}, createElement() { return {}; }
  };
  const ctx = {
    console, structuredClone, Promise, JSON, Date, Math, Object, Array, String, Number, Error,
    setTimeout, clearTimeout,
    setInterval(f, ms) { intervals.push({ f, ms }); return intervals.length; },
    clearInterval() {},
    document: doc,
    localStorage: opts.storage.ls,
    fetch: async () => ({ json: async () => ({ url: 'x', anonKey: 'y', adminEmail: '' }) })
  };
  ctx.window = ctx;
  ctx.addEventListener = () => {}; ctx.removeEventListener = () => {};
  ctx.supabase = { createClient: () => makeSupabase(opts.table, log, channels) };
  if (opts.idb !== false) ctx.indexedDB = makeIDB(opts.storage.idb, counters);
  vm.createContext(ctx);
  vm.runInContext(SHIM, ctx);
  await sleep(20);
  const db = await ctx.claude.use('db');
  const stop = db.collection('startups').onSnapshot(s => snaps.push(s.docs.length));
  return {
    log, channels, intervals, counters, snaps, doc, listeners, stop,
    async subscribe() { for (let i = 0; i < 200 && !channels.length; i++) await sleep(5); channels[channels.length - 1].statusCb('SUBSCRIBED'); },
    refocus() { (listeners.visibilitychange || []).forEach(f => f()); },
    realtime(p) { channels[channels.length - 1].handler(p); },
    kinds() { return log.map(x => x.kind); },
    bytes() { return log.reduce((a, x) => a + x.bytes, 0); },
    clear() { log.length = 0; }
  };
}
function newStorage() {
  const m = {};
  return {
    ls: { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, _m: m },
    idb: { map: new Map(), created: false }
  };
}
const count = (arr, k) => arr.filter(x => x === k).length;

(async () => {
  const N = 1126;

  console.log('1. first visit, nothing saved');
  const store = newStorage(); const table = makeTable(N);
  let s = await session({ storage: store, table });
  await sleep(100);
  check('full download of every row', count(s.kinds(), 'page') === 2 && s.log.filter(x => x.kind === 'page').reduce((a, x) => a + x.rows, 0) === N, s.kinds().join(','));
  check('snapshot holds 1,126 startups', s.snaps[s.snaps.length - 1] === N);
  check('one safety-net poll, every 10 minutes', s.intervals.length === 1 && s.intervals[0].ms === 600000, JSON.stringify(s.intervals.map(i => i.ms)));
  s.clear(); await s.subscribe(); await sleep(100);
  check('socket join runs one delta + one count', JSON.stringify(s.kinds()) === '["delta","head"]', s.kinds().join(','));
  await sleep(1700);
  const saved = store.idb.map.get('rows_v3');
  check('copy saved to IndexedDB with watermark', saved && saved.rows.length === N && !!saved.mark);
  check('no copy left in localStorage', store.ls.getItem('kdem_rows_v2') === null);
  s.stop();

  console.log('2. reopen with the saved copy');
  s = await session({ storage: store, table }); await sleep(100);
  check('paints 1,126 from the saved copy before any request', s.snaps[0] === N && s.log.length === 0, 'requests=' + s.log.length);
  await s.subscribe(); await sleep(100);
  check('exactly one delta + one count on reopen', JSON.stringify(s.kinds()) === '["delta","head"]', s.kinds().join(','));
  check('reopen body bytes under 100', s.bytes() < 100, s.bytes() + ' B');
  s.clear(); s.refocus(); await sleep(100);
  check('tab refocus: one delta + one count, 2 bytes of rows', JSON.stringify(s.kinds()) === '["delta","head"]' && s.bytes() === 2, s.kinds().join(',') + ' ' + s.bytes() + 'B');
  s.clear(); s.doc.visibilityState = 'hidden'; s.intervals[0].f(); await sleep(50);
  check('10-minute poll does nothing in a hidden tab', s.log.length === 0);
  s.doc.visibilityState = 'visible'; s.intervals[0].f(); await sleep(50);
  check('10-minute poll in a visible tab is a delta', JSON.stringify(s.kinds()) === '["delta","head"]', s.kinds().join(','));
  s.stop();

  console.log('3. reopen when the socket never joins');
  s = await session({ storage: store, table }); await sleep(5400);
  check('syncs once after 5 s without the socket', JSON.stringify(s.kinds()) === '["delta","head"]', s.kinds().join(','));
  s.stop();

  console.log('4. edits by other people');
  s = await session({ storage: store, table }); await s.subscribe(); await sleep(100);
  const putsBefore = s.counters.puts;
  for (let i = 0; i < 50; i++) {
    const r = table[i]; r.data = Object.assign({}, r.data, { callStatus: 'No Response' }); r.updated_at = new Date(Date.parse('2026-12-08T10:00:00Z') + i).toISOString();
    s.realtime({ eventType: 'UPDATE', new: { id: r.id, data: r.data, updated_at: r.updated_at } });
  }
  await sleep(1800);
  const after = store.idb.map.get('rows_v3');
  check('50 realtime edits applied to the copy', after.rows.filter(x => x.data.callStatus === 'No Response').length === 50);
  check('50 realtime edits cause one save, not 50', s.counters.puts - putsBefore === 1, (s.counters.puts - putsBefore) + ' saves');
  s.clear(); s.refocus(); await sleep(100);
  check('watermark advanced: refocus after edits fetches nothing', s.bytes() === 2, s.bytes() + ' B');
  s.stop();
  s = await session({ storage: store, table }); await sleep(50);
  const t = table[60]; t.data = Object.assign({}, t.data, { notes: 'typed while this tab was closed' }); t.updated_at = '2026-12-09T08:00:00.000Z';
  await s.subscribe(); await sleep(100);
  check('edit made while closed arrives as a one-row delta', s.log[0].kind === 'delta' && s.log[0].rows === 1, JSON.stringify(s.log));
  s.stop();

  console.log('5. a deletion elsewhere');
  table.splice(100, 1);
  s = await session({ storage: store, table }); await s.subscribe(); await sleep(200);
  check('count mismatch triggers one full reload', count(s.kinds(), 'page') === 2, s.kinds().join(','));
  check('copy now holds 1,125', s.snaps[s.snaps.length - 1] === N - 1);
  s.stop();

  console.log('6. a sync requested during a sync');
  const st6 = newStorage();
  s = await session({ storage: st6, table: makeTable(N) });
  await s.subscribe(); await sleep(150);
  check('first download, then one follow-up delta (not dropped)', count(s.kinds(), 'page') === 2 && count(s.kinds(), 'delta') === 1, s.kinds().join(','));
  s.stop();

  console.log('7. browser coming from build 11 (copy in localStorage)');
  const st7 = newStorage(); const t7 = makeTable(N);
  const legacyRows = t7.map(r => ({ id: r.id, data: r.data, u: r.updated_at }));
  const legacyMark = t7.reduce((a, r) => r.updated_at > a ? r.updated_at : a, '');
  st7.ls.setItem('kdem_rows_v2', JSON.stringify({ at: 1765000000000, rows: legacyRows, mark: legacyMark }));
  s = await session({ storage: st7, table: t7 }); await sleep(1800);      // no sync yet (socket not joined)
  check('old copy moved to IndexedDB and removed from localStorage', st7.idb.map.get('rows_v3') && st7.ls.getItem('kdem_rows_v2') === null);
  check('moved copy keeps its original age (banner stays honest)', st7.idb.map.get('rows_v3').at === 1765000000000, String(st7.idb.map.get('rows_v3').at));
  await s.subscribe(); await sleep(150);
  check('uses the old copy: no full download', count(s.kinds(), 'page') === 0, s.kinds().join(','));
  s.stop();

  console.log('8. table larger than the old 3,000,000-character cap');
  const st8 = newStorage(); const big = makeTable(2000);
  s = await session({ storage: st8, table: big }); await s.subscribe(); await sleep(1800);
  const chars = JSON.stringify(st8.idb.map.get('rows_v3')).length;
  check('2,000 rows saved (' + chars.toLocaleString() + ' chars)', chars > 3000000 && st8.idb.map.get('rows_v3').rows.length === 2000);
  s.stop();
  s = await session({ storage: st8, table: big }); await s.subscribe(); await sleep(150);
  check('reopen at 2,000 rows is a delta, not a 2,000-row download', JSON.stringify(s.kinds()) === '["delta","head"]', s.kinds().join(','));
  s.stop();

  console.log('9. no IndexedDB available');
  const st9 = newStorage();
  s = await session({ storage: st9, table: makeTable(N), idb: false }); await s.subscribe(); await sleep(1800);
  check('falls back to localStorage', !!st9.ls.getItem('kdem_rows_v2'));
  s.stop();
  s = await session({ storage: st9, table: makeTable(N), idb: false }); await s.subscribe(); await sleep(150);
  check('reopen without IndexedDB is still a delta', JSON.stringify(s.kinds()) === '["delta","head"]', s.kinds().join(','));
  s.stop();

  console.log('10. source checks');
  const loadConfigSrc = (APP.match(/async function loadConfig\(\)\{[\s\S]*?\n\}/) || [''])[0];
  check('loadConfig() does not download config/lastImport', loadConfigSrc && !/doc\('config\/lastImport'\)\.get/.test(loadConfigSrc));
  check('Import page fetches it on first open', /function viewImport\(m\)\{\s*if\(!S\.lastImport&&S\.db\)\{[\s\S]{0,200}loadLastImport\(\)/.test(APP));
  check('no 3-minute full reload anywhere', !/setInterval\(\s*load\s*,\s*180000/.test(html) && !/180000/.test(SHIM));
  check('poll skips hidden tabs', /visibilityState==='visible'\)load\(\);\s*\},600000\)/.test(SHIM));

  console.log('11. dashboard switches (build 13)');
  const tilesSrc = (APP.match(/const tiles=\[([\s\S]*?)\n  \];/) || ['', ''])[1];
  const tileLabels = [...tilesSrc.matchAll(/\['([^']+)',k\./g)].map(m => m[1]);
  const listSrc = (APP.match(/const DASH_TILES=\[([^\]]*)\]/) || ['', ''])[1];
  const listLabels = [...listSrc.matchAll(/'([^']+)'/g)].map(m => m[1]);
  check('all 17 dashboard tiles have a switch, same names', tileLabels.length === 17 && JSON.stringify(tileLabels) === JSON.stringify(listLabels),
        'tiles=' + tileLabels.length + ' switches=' + listLabels.length);
  const ids = [...APP.matchAll(/dashOn\('([^']+)'\)/g)].map(m => m[1]).filter(x => x !== "tile:'+lab");
  const declared = [...APP.matchAll(/\{id:'((?:card|col):[^']+)'/g)].map(m => m[1]);
  check('every card switch is used by the dashboard', declared.length === 11 && declared.every(d => ids.indexOf(d) >= 0), declared.filter(d => ids.indexOf(d) < 0).join(','));
  check('Dashboard Items card is admin-only', /if\(S\.isAdmin\)m\.append\(dashboardItemsCard\(\)\)/.test(APP));
  check('saving refuses non-admins', /function saveDashHidden\(next\)\{\s*if\(!S\.db\|\|!S\.isAdmin\)/.test(APP));

  console.log('\n' + passes + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
