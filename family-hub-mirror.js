/* Optional pilot: mathematik-svetlana / svetlana only. No changes to DigitalOcean.
 * Explicit parent pairing starts a new capture window; old IDs are excluded.
 * All writes (token, cutoff, acknowledgement) belong to the mirror's own DB.
 */
(() => {
  'use strict';
  const app = window.FAMILY_LEARNING_APP || {}, cfg = window.FAMILY_HUB_MIRROR || {};
  if (cfg.enabled !== true || app.app_id !== 'mathematik-svetlana' || app.child_id !== 'svetlana') return;
  const base = new URL(cfg.url);
  if (base.protocol !== 'https:' && !(cfg.addressSpace === 'loopback' && base.hostname === '127.0.0.1')) return;
  const endpoint = base.href.replace(/\/$/, ''), sourceName = 'family-learning-' + app.app_id + '-v1';
  const ownName = 'family-hub-mirror-' + app.app_id + '-v1';
  let sourcePromise, ownPromise, flight = null, changing = false, paused = false, box;
  function open(source) {
    let cached = source ? sourcePromise : ownPromise;
    if (cached) return cached;
    cached = new Promise((resolve, reject) => {
      const request = source ? indexedDB.open(sourceName) : indexedDB.open(ownName, 1);
      request.onupgradeneeded = () => {
        if (source) request.transaction.abort(); // Do not create or upgrade the source DB.
        else { request.result.createObjectStore('sent', {keyPath: 'event_id'}); request.result.createObjectStore('settings'); }
      };
      const reset = () => { if (source) sourcePromise = null; else ownPromise = null; };
      request.onerror = request.onblocked = () => { reset(); reject(Error('storage_unavailable')); };
      request.onsuccess = () => { const db = request.result; db.onversionchange = () => { db.close(); reset(); }; resolve(db); };
    });
    if (source) sourcePromise = cached; else ownPromise = cached;
    return cached;
  }
  async function read(source, store, operation) {
    const db = await open(source);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readonly'), request = operation(tx.objectStore(store)); let value;
      request.onsuccess = () => { value = request.result; };
      tx.oncomplete = () => resolve(value); tx.onerror = tx.onabort = () => reject(Error('storage_read_failed'));
    });
  }
  async function write(store, value, key) {
    const db = await open(false);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      if (key === undefined) tx.objectStore(store).put(value); else tx.objectStore(store).put(value, key);
      tx.oncomplete = resolve; tx.onerror = tx.onabort = () => reject(Error('mirror_write_failed'));
    });
  }
  const rows = () => read(true, 'events', s => s.getAll());
  const connection = () => read(false, 'settings', s => s.get('connection'));
  const matches = event => event && event.app_id === app.app_id && event.child_id === app.child_id;
  const bound = conn => conn && conn.url === endpoint && conn.app_id === app.app_id && conn.child_id === app.child_id;
  const fresh = (event, conn) => matches(event) && Number.isFinite(Date.parse(event.device_time)) && Date.parse(event.device_time) > conn.cutoff;
  async function call(path, body, token) {
    const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 10000);
    try {
      const response = await fetch(endpoint + path, {method: 'POST', credentials: 'omit', cache: 'no-store', signal: abort.signal,
        targetAddressSpace: cfg.addressSpace || 'local', headers: {'Content-Type': 'application/json', ...(token ? {Authorization: 'Bearer ' + token} : {})}, body: JSON.stringify(body)});
      const data = await response.json().catch(() => ({}));
      if (!response.ok) { const error = Error(data.error || 'HTTP ' + response.status); error.status = response.status; throw error; }
      return data;
    } finally { clearTimeout(timer); }
  }
  async function pair(code) {
    if (changing) throw Error('operation_in_progress');
    changing = true; paused = true;
    try {
      if (flight) await flight;
      const reply = await call('/v1/pair', {code: code.trim()});
      if (reply.app_id !== app.app_id || reply.child_id !== app.child_id || typeof reply.token !== 'string' || !reply.token) throw Error('pair_scope_mismatch');
      const existing = (await rows()).filter(row => matches(row.event));
      const conn = {url: endpoint, app_id: app.app_id, child_id: app.child_id, token: reply.token, enabled: true, cutoff: Date.now()};
      const db = await open(false);
      await new Promise((resolve, reject) => {
        const tx = db.transaction(['settings', 'sent'], 'readwrite');
        tx.objectStore('settings').put(conn, 'connection');
        // IDs also exclude old rows carrying an incorrect future device clock.
        for (const row of existing) tx.objectStore('sent').put({event_id: row.event_id, status: 'excluded', reason: 'before_activation'});
        tx.oncomplete = resolve; tx.onerror = tx.onabort = () => reject(Error('activation_not_saved'));
      });
    } finally { changing = false; paused = false; await render(); }
    return status();
  }
  async function disable() {
    paused = true;
    if (flight) await flight; // An already sent request may be accepted; preserve its ack.
    const conn = await connection();
    if (bound(conn)) { conn.enabled = false; await write('settings', conn, 'connection'); }
    await render();
  }
  function sync(force = false) {
    if (flight) return flight;
    flight = (async () => {
      const conn = await connection();
      if (paused || changing || !navigator.onLine || !bound(conn) || !conn.enabled) return;
      for (const row of await rows()) {
        if (paused || changing) break;
        const current = await connection();
        if (!bound(current) || !current.enabled || current.cutoff !== conn.cutoff || current.token !== conn.token) break;
        if (row.event_id !== row.event?.event_id || !fresh(row.event, conn)) continue;
        let state = await read(false, 'sent', s => s.get(row.event_id));
        if (state && ['sent', 'excluded'].includes(state.status)) continue;
        state = state || {event_id: row.event_id, status: 'pending', tries: 0, next_at: 0};
        if (!force && (state.status === 'rejected' || state.next_at > Date.now())) continue;
        try {
          const ack = await call('/v1/events', row.event, conn.token);
          if (ack.event_id !== row.event_id || !Number.isFinite(Date.parse(ack.received_at))) throw Error('invalid_ack');
          state.status = 'sent'; state.received_at = ack.received_at; state.error = null;
        } catch (error) {
          state.tries++; state.error = error.status ? 'HTTP ' + error.status : 'network_or_ack_error';
          state.status = error.status >= 400 && error.status < 500 && ![401, 429].includes(error.status) ? 'rejected' : 'pending';
          state.next_at = Date.now() + Math.min(600000, 5000 * 2 ** Math.min(state.tries, 7));
          await write('sent', state);
          if (!error.status || error.status === 401) break;
          continue;
        }
        await write('sent', state);
      }
    })().finally(() => { flight = null; render(); });
    return flight;
  }
  async function status() {
    const conn = await connection(), states = await read(false, 'sent', s => s.getAll());
    const byId = new Map(states.map(state => [state.event_id, state]));
    const source = (await rows()).filter(row => matches(row.event));
    const eligible = bound(conn) ? source.filter(row => fresh(row.event, conn) && byId.get(row.event_id)?.status !== 'excluded') : [];
    return {paired: !!bound(conn), enabled: !!(bound(conn) && conn.enabled), cutoff: bound(conn) ? new Date(conn.cutoff).toISOString() : null,
      sent: eligible.filter(row => byId.get(row.event_id)?.status === 'sent').length,
      waiting: eligible.filter(row => !['sent', 'rejected'].includes(byId.get(row.event_id)?.status)).length,
      rejected: eligible.filter(row => byId.get(row.event_id)?.status === 'rejected').length, excluded: source.length - eligible.length};
  }
  async function render() {
    if (!box) return;
    try {
      const info = await status();
      box.querySelector('[data-state]').textContent = (info.enabled ? 'Family Hub: aktiv. ' : 'Family Hub: ausgeschaltet. ') +
        `Gesendet: ${info.sent}. Wartend: ${info.waiting}. Abgelehnt: ${info.rejected}. Alte Ergebnisse ausgeschlossen: ${info.excluded}.`;
      box.querySelector('[data-disable]').disabled = !info.enabled; box.querySelector('[data-retry]').disabled = !info.enabled;
    } catch { box.querySelector('[data-state]').textContent = 'Family Hub Speicher nicht verfügbar. Bitte erneut versuchen.'; }
  }
  function mount() {
    box = document.createElement('details'); box.className = 'family-hub-mirror';
    box.innerHTML = '<summary>Family Hub · für Eltern</summary><p data-state role="status" aria-live="polite"></p>' +
      '<p>DigitalOcean bleibt unverändert. Nur neue Ergebnisse nach dieser Verbindung werden an Family Hub gesendet. ' +
      'Nach dem Ausschalten ist ein neuer Code nötig; Ergebnisse aus der Pause werden nicht nachträglich gesendet.</p>' +
      '<form><label>Code aus Family Hub <input name="code" required autocomplete="off" autocapitalize="off" spellcheck="false"></label> ' +
      '<button>Nur neue Ergebnisse verbinden</button></form><p data-error role="alert"></p>' +
      '<button type="button" data-retry>Erneut synchronisieren</button> <button type="button" data-disable>Spiegel ausschalten</button>';
    const message = error => { box.querySelector('[data-error]').textContent = error.message; };
    box.querySelector('form').onsubmit = async event => {
      event.preventDefault(); const form = event.currentTarget, button = form.querySelector('button'); button.disabled = true;
      try { await pair(form.elements.code.value); form.reset(); box.querySelector('[data-error]').textContent = 'Verbunden. Alte Ergebnisse bleiben ausgeschlossen.'; }
      catch (error) { message(error); } finally { button.disabled = false; }
    };
    box.querySelector('[data-retry]').onclick = () => sync(true).catch(message);
    box.querySelector('[data-disable]').onclick = () => disable().catch(message);
    (document.querySelector('.family-learning-panel') || document.body).append(box); render();
  }
  const background = () => { sync().catch(() => render()); };
  window.FamilyHubMirror = {pair, sync, status, disable};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once: true}); else mount();
  addEventListener('online', background); addEventListener('focus', background); addEventListener('pageshow', background);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) background(); });
  setInterval(background, 30000); background();
})();
