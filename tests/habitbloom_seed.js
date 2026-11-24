// HabitBloom test seed (run via page.evaluate in Playwright, then page.goto(BASE)).
// Note: storage double-encodes values -> localStorage['habitbloom_db'] = JSON.stringify(JSON.stringify(db)).
// Habits: hA daily 15 completions (bloom), hB weekdays 8 (budding), hC daily 4 (growing, drooping),
// hD paused, hE daily created 9 days ago with 0 completions.
(() => {
  const pad = (n) => String(n).padStart(2, '0');
  const key = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const ago = (n) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - n); return key(d); };
  const now = new Date().toISOString();
  const mk = (id, name, cat, sp, freq, created, status) => ({
    h: { id, name, category: cat, plantSpecies: sp, createdAt: now, createdDate: created, currentStatus: status, targetTime: '08:00', reminderEnabled: false, reminderTime: '08:00', updatedAt: now },
    s: { id: 's' + id, habitId: id, frequency: freq, effectiveFrom: created, effectiveTo: null },
    p: { id: 'p' + id, habitId: id, status, startDate: created, endDate: null },
  });
  const hs = [
    mk('hA', 'TEST_Bloom', 'water', 'sunflower', 'daily', ago(20), 'active'),
    mk('hB', 'TEST_Weekday', 'study', 'lavender', 'weekdays', ago(20), 'active'),
    mk('hC', 'TEST_Grow', 'fitness', 'bonsai', 'daily', ago(20), 'active'),
    mk('hD', 'TEST_Paused', 'mind', 'succulent', 'daily', ago(20), 'paused'),
    mk('hE', 'TEST_Late', 'mind', 'succulent', 'daily', ago(9), 'active'),
  ];
  const comps = [];
  for (let i = 1; i <= 15; i++) comps.push({ id: 'cA' + i, habitId: 'hA', localDate: ago(i), completedAt: now });
  let n = 0;
  for (let i = 1; n < 8; i++) {
    const d = new Date(); d.setHours(12); d.setDate(d.getDate() - i);
    if (d.getDay() % 6 !== 0) { comps.push({ id: 'cB' + i, habitId: 'hB', localDate: key(d), completedAt: now }); n++; }
  }
  [3, 4, 5, 6].forEach((i) => comps.push({ id: 'cC' + i, habitId: 'hC', localDate: ago(i), completedAt: now }));
  const db = { version: 1, habits: hs.map((x) => x.h), schedules: hs.map((x) => x.s), statusPeriods: hs.map((x) => x.p), completions: comps, notificationRefs: [] };
  localStorage.clear();
  localStorage.setItem('habitbloom_db', JSON.stringify(JSON.stringify(db)));
  localStorage.setItem('habitbloom_settings', JSON.stringify(JSON.stringify({ theme: 'system', remindersEnabled: false, onboardingCompleted: true, permissionAsked: false })));
  return comps.length;
})();
