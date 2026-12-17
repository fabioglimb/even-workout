# Changelog

## 0.4.0

Released: unreleased (Even Hub "Daily Utility" challenge update, Routines track)

No breaking changes. Requires `even-toolkit` 1.8.0 and Even Hub SDK 0.0.16. Existing workouts, history and calendar are kept as they are.

### Added

- **Short routines.** Six built-in routines of 3 to 7 minutes, no equipment: Morning Mobility, Desk Break, Neck & Shoulders, Evening Stretch, Wake-Up in 7 Moves, Core in 5. They run in the same guided mode as workouts (timers, rest, unilateral sides).
- **Weekly plan.** New Routines screen: put any routine or workout on chosen weekdays at a set time ("every day 07:30 Morning Mobility", "weekdays 13:00 Desk Break"). One-off dates stay in the Calendar.
- **Today and streaks.** The phone home starts with a Today card: the day's planned routines with Start, done marks, the week at a glance and the current streak. "I trained today without the app" counts a day done outside the app.
- **Today on the glasses.** The glasses home shows the weekday, the streak, a Monday-to-Sunday strip (■ done, □ missed or still to do, · rest) and today's routines first (○ to do, ✓ done), then all workouts. The finish screen shows the streak including today.
- **Weekly summary** in History: sessions, minutes, active days against planned days, current and best streak.
- **Contextual menu on the glasses** (SDK 0.0.14+): during a workout, Set done, Start/Pause timer, Skip rest, Note, Smart/Full view and End workout without scrolling the action bar; on the home screen, Trained today.
- **Dashboard card** (Even Realities app 2.5+): streak, next routine with time and length, and the week strip; expanded view lists today's routines with done marks.
- Add to weekly plan from any workout's detail screen.
- Glasses Today header, streak and Dashboard card texts follow the app language (en, it, es, fr, de, pt).
- **Text brightness on the glasses Today home** (SDK 0.0.14+): weekday and streak slightly dimmed, week strip and separator dimmed, today's routines and workouts at full brightness. Older Even apps show everything at full brightness.
- **Long press during a workout** marks the set done (skips the rest while resting), the same as the contextual menu's Set done / Skip rest. A long press right after a tap is the menu gesture and is ignored.

### Changed

- The phone workout list shows your own workouts; built-in routines live in Routines. Editing a built-in routine saves your own copy.
- `even-toolkit` 1.8.0 and Even Hub SDK 0.0.16.

### Backend

- `api/widget` (Web `fetch` handler, no platform dependency): returns the Dashboard card lines the app writes to local storage (`erw.widget.*`). The app also writes the lines for the next 6 days (`erw.widget.ahead`), so after midnight the card shows the new day's plan without opening the app. Stores nothing.
- Served by the shared worker at `g2hub.f3tch.net/hub/workout/widget`. `npm run widget` regenerates `public/widget/` from `scripts/build-widget.mjs`; `WIDGET_BASE_URL` overrides the host.

### Known limits

- The card is computed on the phone: routines done on another device, or a plan more than 6 days old, show up only after ER Workout is opened again. A routine's "Next" time stays until it is marked done.

## 0.1.7

Released: 2026-04-03

No breaking changes.

### Changed

- aligned the app with `even-toolkit` 1.6.3 for shared bridge-only storage behavior

### Notes

- workouts, history, and settings remain compatible with previous 0.1.x releases

## 0.1.6

Released: 2026-04-02

No breaking changes.

### Changed

- aligned the app with `even-toolkit` 1.6.2 for the current shared web header/layout fixes
- GitHub releases are now part of the maintained release flow alongside the local changelog

### Notes

- workouts, history, and local storage data remain compatible with previous 0.1.x releases


## 0.1.5

Released: 2026-04-02

No breaking changes.

### Added

- broad multi-language coverage across workout list, detail, active sessions, completion, history, editor, and settings
- a language selector and structured settings layout for the webview app

### Changed

- the workout editor is redesigned with grouped cards, clearer field labels, and direct exercise delete actions
- workout badges, previews, timers, and list rows now use tighter translated copy throughout the app

### Notes

- existing workouts, session history, and local storage data remain compatible with this release
