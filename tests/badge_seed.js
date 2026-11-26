// HabitBloom badge seed (iter 10): page.evaluate(open('/app/tests/badge_seed.js').read(), {species:[...], days:N, skipToday:bool, paused:[...], settings:{...}}).
// One daily habit hA,hB,hC,hD per species, each done on days ago 0..N-1 (skipToday: 1..N). paused: species list seeded as paused habits (no completions).
// 1 sp x 60 days = 8 badges, 3 sp x 60 = 10, 4 sp x 60 = 12, 1 sp x 30 = 7.
(arg) => {
  const pad = (n) => String(n).padStart(2, '0');
  const key = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const ago = (n) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - n); return key(d); };
  const now = new Date().toISOString();
  const mk = (id, name, sp, created, status) => ({
    h: { id, name, category: 'water', plantSpecies: sp, createdAt: now, createdDate: created, currentStatus: status, targetTime: '08:00', reminderEnabled: false, reminderTime: '08:00', updatedAt: now },
    s: { id: 's' + id, habitId: id, frequency: 'daily', effectiveFrom: created, effectiveTo: null },
    p: { id: 'p' + id, habitId: id, status, startDate: created, endDate: null },
  });
  const ids = ['hA', 'hB', 'hC', 'hD'];
  const hs = arg.species.map((sp, i) => mk(ids[i], 'TEST_Habit_' + sp, sp, ago(arg.days + 5), 'active'));
  (arg.paused || []).forEach((sp, i) => hs.push(mk('hP' + i, 'TEST_Paused_' + sp, sp, ago(arg.days + 5), 'paused')));
  const comps = [];
  arg.species.forEach((sp, i) => {
    for (let n = arg.skipToday ? 1 : 0; n < arg.days + (arg.skipToday ? 1 : 0); n++) comps.push({ id: 'c' + ids[i] + n, habitId: ids[i], localDate: ago(n), completedAt: now });
  });
  const db = { version: 1, habits: hs.map((x) => x.h), schedules: hs.map((x) => x.s), statusPeriods: hs.map((x) => x.p), completions: comps, notificationRefs: [] };
  localStorage.clear();
  localStorage.setItem('habitbloom_db', JSON.stringify(JSON.stringify(db)));
  localStorage.setItem('habitbloom_settings', JSON.stringify(JSON.stringify(Object.assign({ theme: 'light', remindersEnabled: false, onboardingCompleted: true, permissionAsked: false }, arg.settings || {}))));
  return comps.length;
}
