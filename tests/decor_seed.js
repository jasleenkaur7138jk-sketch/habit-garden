// HabitBloom decor seed: page.evaluate(open('/app/tests/decor_seed.js').read(), {mode, settings}).
// mode b0/b1/b2/b4/b6 = number of earned badges. Habit hX daily (sunflower); b1 adds hY (no completions).
// b4: hX done ago 0..6 (undo today's -> 2 badges). b6: hX done ago 0..29.
(arg) => {
  const mode = arg.mode;
  const pad = (n) => String(n).padStart(2, '0');
  const key = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const ago = (n) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - n); return key(d); };
  const now = new Date().toISOString();
  const mk = (id, name, sp, created) => ({
    h: { id, name, category: 'water', plantSpecies: sp, createdAt: now, createdDate: created, currentStatus: 'active', targetTime: '08:00', reminderEnabled: false, reminderTime: '08:00', updatedAt: now },
    s: { id: 's' + id, habitId: id, frequency: 'daily', effectiveFrom: created, effectiveTo: null },
    p: { id: 'p' + id, habitId: id, status: 'active', startDate: created, endDate: null },
  });
  const hs = [mk('hX', 'TEST_Decor', 'sunflower', ago(40))];
  if (mode === 'b1') hs.push(mk('hY', 'TEST_Other', 'lavender', ago(40)));
  const days = { b0: [], b1: [0], b2: [0], b4: [0, 1, 2, 3, 4, 5, 6], b6: Array.from({ length: 30 }, (_, i) => i) }[mode];
  const comps = days.map((i) => ({ id: 'cX' + i, habitId: 'hX', localDate: ago(i), completedAt: now }));
  const db = { version: 1, habits: hs.map((x) => x.h), schedules: hs.map((x) => x.s), statusPeriods: hs.map((x) => x.p), completions: comps, notificationRefs: [] };
  localStorage.clear();
  localStorage.setItem('habitbloom_db', JSON.stringify(JSON.stringify(db)));
  localStorage.setItem('habitbloom_settings', JSON.stringify(JSON.stringify(Object.assign({ theme: 'system', remindersEnabled: false, onboardingCompleted: true, permissionAsked: false }, arg.settings || {}))));
  return comps.length;
}
