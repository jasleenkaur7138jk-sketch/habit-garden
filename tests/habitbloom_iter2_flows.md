# HabitBloom iteration 2: how the flows were tested (Playwright, 390x844)

- Seed: `page.evaluate(open('/app/tests/habitbloom_seed.js').read())`, then `page.goto(BASE)`.
  - For bloom: replace `i <= 15; i++) comps.push({ id: 'cA'` with `i <= 14; ...` so hA has 14 completions, then tap `habit-toggle-hA`.
  - The seed double-encodes: `localStorage['habitbloom_db'] = JSON.stringify(JSON.stringify(db))`.
- To make it Sunday: call `await page.clock.set_fixed_time(datetime(2026,11,22,10,0,tzinfo=timezone.utc))` BEFORE the first goto. Timers keep running, so Reanimated still works.
- Expected weekly reflection with the default seed, when the system date is Tue Nov 24 2026 (week Nov 16 to 22):
  "3 plants reached a new stage this week", "16 of 26 scheduled habits tended",
  rows: TEST_Bloom +7 now Budding, TEST_Weekday +5 now Growing, TEST_Grow +4 now Growing.
- Quiet week: one daily habit created on Nov 19 with no completions gives "A quiet week..." and "0 of 4 scheduled habits tended".
- Double-tap check: watch for `bloom-celebration` with a MutationObserver, because the second tap closes the modal (known issue, iteration 2).
