Each browser_automation call is a fresh context: goto BASE, page.evaluate(open('/app/tests/habitbloom_seed.js').read()), then goto BASE/garden.
Drag on web: mouse.move/down/move in steps/up on [data-testid=garden-plant-<id>] (RNGH Pan, enabled only in Arrange mode).
