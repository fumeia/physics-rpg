// "Update now" (Settings): gets the newest version onto this device, on the website, the Android app and the desktop app.
// 1. Asks the server to pull the newest version from GitHub (PUT /api/update: the server drops a request file, a root systemd unit
//    installed by deploy/update.sh runs the update and restarts the game server). Servers set up before this exist without that unit:
//    then the server can only be updated with `rpg-update` on the server itself, and this says so.
// 2. Brings this device's copy up to date: the desktop app re-syncs its downloaded copy; the website / Android app empty the
//    offline copy of the service worker, so every file comes fresh from the server. Then the page reloads.
import { headers } from './sync.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const api = async (method) => { try { const r = await fetch('/api/update', { method, headers: headers(), cache: 'no-store' }); return r.ok ? await r.json() : null; } catch { return null; } };
const fmt = (d) => { try { return new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return d || ''; } };
export const versionLine = (i) => (i?.commit ? `${i.subject || i.commit} (${fmt(i.date)})` : 'unknown');

export async function serverVersion() { return api('GET'); }

// say(html, final): progress messages for the UI
export async function updateNow(say) {
  const t0 = Date.now();
  say('Asking the server for the newest version…');
  const before = await api('PUT');
  let serverNote = '';
  if (!before) serverNote = 'The server did not answer (offline?), so only this device’s copy is refreshed.';
  else if (!before.queued) serverNote = `The server cannot update itself yet: run <code>rpg-update</code> once on the server (afterwards this button and an hourly check do it). It has: ${versionLine(before)}.`;
  else {
    // the update restarts the game server: keep asking until it reports a result newer than the click (at most 2 minutes)
    let info = null;
    for (let i = 0; i < 40; i++) {
      await sleep(3000);
      say(`The server is updating… (${(i + 1) * 3} s)`);
      info = await api('GET');
      if (info && !info.pending && info.last?.at && Date.parse(info.last.at) >= t0 - 5000) break;
    }
    if (!info?.last?.at || Date.parse(info.last.at) < t0 - 5000) serverNote = 'The server has not reported back yet; refreshing this device anyway.';
    else serverNote = `${info.last.ok ? '' : 'Problem: '}${String(info.last.msg || '').replace(/\|/g, ' · ')}. Server version: ${versionLine(info)}.`;
  }
  say(`${serverNote}<br>Refreshing this device…`);
  if (window.rpgDesktop?.retry) { // desktop app: re-sync its local copy of the game from the server
    const t1 = Date.now(); try { await window.rpgDesktop.retry(); } catch { /* old app */ }
    for (let i = 0; i < 40; i++) { await sleep(1500); let s = null; try { s = await window.rpgDesktop.status(); } catch { break; } if (!s || (s.phase === 'idle' && (s.lastOk || 0) >= t1) || s.error) break; }
  } else { // website / Android: empty the service worker's offline copy so the reload takes every file fresh from the server
    try { for (const k of await caches.keys()) await caches.delete(k); } catch { /* no cache storage */ }
    try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); } catch { /* no worker */ }
  }
  try { sessionStorage.setItem('rpg-updated', serverNote); } catch { /* private mode */ }
  say(`${serverNote}<br>Reloading…`, true);
  await sleep(1200);
  location.reload();
}
