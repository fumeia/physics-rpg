// Courses taken out of the game for now ("shelved"): their content is not loaded, so towers, runs, the hub, stats and exam
// countdowns leave them out. Nothing is deleted: the content files stay, and the progress in the profile is kept and comes back
// when the course is switched on again. The choice lives in the profile (settings.shelved, synced) and is mirrored in
// localStorage, because the courses are picked before the profile has loaded.
export const ALL_COURSES = ['qm', 'solid-state', 'astrophysics'];
const KEY = 'prpg-shelved';
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((c) => ALL_COURSES.includes(c)) : []; } catch { return []; } };
let shelved = read();
if (shelved.length >= ALL_COURSES.length) shelved = []; // never all of them
export const shelvedCourses = () => [...shelved];
export const isShelved = (cid) => shelved.includes(cid);
export const activeCourses = () => ALL_COURSES.filter((c) => !shelved.includes(c));
// set the shelved list (mirror only; the caller saves it in the profile and reloads); returns true when it changed
export function setShelved(list) {
  const next = ALL_COURSES.filter((c) => (list || []).includes(c)); if (next.length >= ALL_COURSES.length) return false;
  const changed = next.join() !== shelved.join();
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: only this visit */ }
  shelved = next; return changed;
}
