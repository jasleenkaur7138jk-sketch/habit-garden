# HabitBloom — PRD

## Original problem
An Android-first, offline-first gamified habit tracker (originally briefed for FlutterFlow, built here with Expo / React Native). Each habit grows a virtual plant (seed → sprout → growing → budding → bloom at 0/1/4/8/15 completions). Includes Today, Garden, Insights and Settings tabs, onboarding, habit create/edit/detail, local reminders, and light/dark themes. There is no account, no cloud and no payments.

## User choices
- Storage on the device only, offline-first
- Real OS local notifications (expo-notifications)
- Custom plant illustrations (SVG, distinct for each species and stage)
- Theme follows the system, with a manual light/dark override that is saved

## Architecture
- Frontend only. There is no backend use; the FastAPI template is left untouched.
- `src/data/model.ts`: types, a relational-style schema (Habit, HabitSchedule, HabitStatusPeriod, HabitCompletion, NotificationRef, Settings), migrations (DB_VERSION), and derived logic (scheduling, streaks, growth, droop, range stats).
- `src/data/store.tsx`: an AppProvider that persists through `@/src/utils/storage` as a versioned JSON document. Writes are serialized, each habit+date has a lock against double taps, write failures are reported, and unreadable data shows an error with a Retry option and is never overwritten.
- `src/data/reminders.ts`: a full resync of OS notifications using deterministic IDs (daily trigger, or weekly triggers for Mon–Fri) on an Android channel.
- `src/data/dates.ts`: local calendar-date math that is safe across DST changes.
- Screens: `app/(tabs)/{index,garden,insights,settings}.tsx`, `app/onboarding.tsx`, `app/habit/{new,[id],edit/[id]}.tsx`.

## Implemented (Nov 2026)
- Onboarding (skippable) with suggestions that are only added when the user picks them
- Today screen: date strip, featured plant, progress bar, toggle/undo, future dates blocked, rest-day list, midnight and foreground refresh
- Habit form with validation and a discard-changes guard on back
- Pause, resume, archive, restore and delete (with confirmation) that keep history
- Garden with Active/Paused/Archived filters and a fully-grown badge
- Insights: 7-day and 30-day stats, weekly bars, month calendar with a legend and icons, past-day corrections, per-habit stats
- Weekly reflection: a dismissible card on Today on Sundays, plus a card in Insights for the most recent Sunday's week (top 3 plants that grew, plus stage-ups)
- Bloom celebration: an animated achievement modal when a habit reaches 15 completions (respects reduced motion, gives haptic feedback)
- Polish: deleteAll runs inside the write queue, contrast of future date chips, no duplicated droop message, species-correct bloom labels, plurals, the 11:30 PM suggestion, the "Not scheduled" legend swatch, the native-tabs import
- Reflection tweak: today's unfinished habits are excluded from the reflection totals; a shared Toggle switch that is clearer in dark mode
- Share Bloom Card: a preview card plus share in habit detail (stage 4) and a share button in the celebration. Uses react-native-view-shot and expo-sharing, native only; on web it shows an honest note instead
- Seasonal Garden: a drifting SVG backdrop for each season (blossoms, sun, leaves, snow) and a season pill on Garden; hemisphere setting in Settings
- Milestone badges: 8 badges derived from records (First sprout, Perfect day, 7 days tended, Steady roots, First full bloom, 30 days tended, Botanist, Green thumb), a Milestones grid in Insights showing progress, and a gentle badge toast once per newly earned badge (settings.badgesSeen, pruned on undo/reset)
- Plant choice in onboarding: pick a favourite species, applied to the chosen suggestions and used as the default for new habits (settings.favoriteSpecies)
- Quiet badge upgrade: settings.badgesInitialized; on the first run (new install, update or restore) existing badges are marked seen without any toast
- Badge showcase: tapping a badge opens a modal with the earned date, replayed from records with a binary search (badgeEarnedDate), plus share as an image (native) or progress shown for locked badges
- Garden backup: Settings > Back up garden (JSON file through the share sheet on native, a download on web) and Restore from backup (document picker, validation through migrate, a confirm sheet, replaces all data, reminders off). Restore is also offered on the onboarding picker
- Missed-day nudges (settings.nudgesEnabled, default on, needs global reminders): one DATE-trigger local notification at 9 AM the morning after each habit's next pending scheduled day, grouped per morning. Completing that day cancels it through a serialized resync on every db/today change. The wording is encouraging and the plant is "drooping", never dying
- Android home-screen widget (react-native-android-widget, "TodayGarden" 4x2): today's habits with done state, the count, and the featured plant as an SVG string. Tapping a habit opens habitbloom://habit/{id}. Updated on every data change plus every 30 minutes. The entry is now /app/frontend/index.ts (expo-router/entry + lazy widget registration, guarded so Expo Go and iOS don't crash). Needs a native Android build
- User name: an optional "What should we call you?" field on the onboarding picker and an editable "About you" field in Settings (settings.userName, trimmed, 40 characters max, included in backups). Today greets "Good afternoon, Name!"
- Tick from widget: each widget row has a 36dp circle with clickAction TOGGLE_HABIT. The headless handler (src/widget/data.ts toggleFromWidget) uses the shared toggleInDb (src/data/sync.ts), writes storage, re-syncs notifications (so the nudge is cancelled) and re-renders. When it returns to the foreground, the app reloads db from storage
- Personal touch: settings.userName is used in reminder bodies ("Hi Maya, time to tend…"), nudge titles and bodies ("Maya, your lavender needs your help… Keep going, Maya, you can do this!") and badge toasts ("Lovely work, Maya! New badge earned: …")
- Bigger widget ticks: 48dp tick circles with a 12dp gap from the open-habit area. The number of rows adapts to the widget height (widgetInfo.height, up to 4), and "+N more · tap to open" covers the rest. The widget defaults to 4x3 (minHeight 180dp)
- Widget sparkle: when every scheduled habit for today is tended, the widget plant gets a soft golden glow and six four-point stars (plantSvg sparkle param), a lavender tile and the label "Sparkling today". This is static, because Android widgets can't animate
- Garden scene: the Garden tab is now an illustrated garden (src/components/garden-scene.tsx). It has a sky band with the season backdrop, a sun, hills, grass tufts with tiny flowers and a path, plus 3 animated bees (reanimated, static under reduced motion). Pots carry signs showing the habit name and species · stage. An "Arrange" mode lets users drag pots (gesture-handler Pan) anywhere on the grass; positions are saved as fractions in settings.gardenLayout (included in backups), and "Tidy into rows" resets them. Tapping a pot opens its detail
- Settings: theme, global reminders, permission status, reset progress versus delete all (typed confirmation), version

## Backlog
- P1: Verify reminders on a real Android build or APK, including tapping a notification to open the habit
- P2: Data export/backup file, home-screen widget, more species
- Garden polish: pot signs show up to 3 lines of habit name and 2 lines of species · stage. Pots are 104px wide, with the middle column stepped down 28px. Bees turn to face the way they fly (useAnimatedReaction on x)
- Garden decorations (src/data/garden.ts, src/components/decor-tray.tsx): stepping stones unlock at 2 badges (up to 6), the bench at 4 and the lantern at 6 (one each). They're added from the tray in Arrange mode, then pressed, held and dragged like pots, and removed with the x. Saved in settings.gardenDecor and included in backups (cleanDecor/cleanLayout sanitize restores). Placed items are hidden if their badges are undone
- Garden widget "GardenView" (src/widget/garden-widget.tsx, garden-svg.ts): a 4x2 Android widget showing the whole arranged garden (active pots plus unlocked decorations) as one SVG, with "X of Y tended today". Plants sparkle when everything is tended, and tapping opens habitbloom://garden. It refreshes when records or the arrangement change. Needs a native build
- 12 badges now. New ones: deep-roots (30-day streak), full-garden (3 plants in full bloom), sixty-days, devoted (200 completions). Long-time users who already qualify get them quietly (settings.badgeCatalog 1→2)
- More decorations: birdbath at 8 badges (one), fence pieces at 10 (up to 6), flower beds at 12 (up to 4). New pieces start in free slots
- Garden snapshot (src/components/share-garden.tsx): the share button in the Garden header opens a preview card of the whole active garden with decorations and no habit labels (GardenScene labels={false}), then shares it as a PNG via view-shot and expo-sharing. Native only; on web it shows a note
