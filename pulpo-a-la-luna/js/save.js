// Progreso del jugador. Vive en el dispositivo y, si la página lo permite, también en su espacio privado de la nube.
const KEY = 'pulpo-a-la-luna';
const fresh = () => ({ v: 1, best: 0, pearls: 0, runs: 0, hat: 'nada', skin: 'coral', own: ['nada', 'coral'], cum: {}, act: [1, 2, 3], done: [], daily: { d: '', best: 0 }, opts: { music: true, sfx: true, inv: false }, t: 0 });
const mix = o => { const f = fresh(); return { ...f, ...o, opts: { ...f.opts, ...(o?.opts || {}) }, daily: { ...f.daily, ...(o?.daily || {}) } }; };
export const save = { d: fresh(), cloud: null, onload() { } };
try { const s = localStorage.getItem(KEY); if (s) save.d = mix(JSON.parse(s)); } catch { }
let busy = false, again = false;
export function store() { save.d.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(save.d)); } catch { } push(); }
async function push() { if (!save.cloud) return; if (busy) { again = true; return; } busy = true; try { await save.cloud.set(JSON.parse(JSON.stringify(save.d))); } catch { } busy = false; if (again) { again = false; push(); } }
(async () => {
  try {
    if (!window.claude?.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return; const doc = db.doc(`data/users/${id}/save`), s = await doc.get(); if (s.metadata?.fromCache && !s.exists) return;
    save.cloud = doc; const r = s.exists ? mix(JSON.parse(JSON.stringify(s.data()))) : null;
    if (r && r.t > save.d.t) { r.best = Math.max(r.best, save.d.best); save.d = r; try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { } save.onload(); } else if (save.d.t) { if (r) save.d.best = Math.max(r.best, save.d.best); push(); }
  } catch { }
})();
