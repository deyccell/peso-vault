# Peso Vault

An offline-first, neo-brutalist personal finance tracker and visual planner for iOS.
Every peso is stored on the device — no account, no server, no network calls.

Built with **Expo SDK 58**, React Native 0.88, React 19 and TypeScript 6.

## Run it

Dependencies are already declared in `package.json`. From the project root:

```bash
npm install
npx expo start
```

For the full native behaviour (local notifications, photo library, haptics), run a
development build instead of Expo Go:

```bash
npx expo run:ios
```

Typecheck at any time:

```bash
npm run typecheck
```

## The three tabs

### Vault

- **Safe to Spend** = Money Left − Total Unpaid Debts, as the largest number on screen.
- Editable total cash; every other figure is derived from it.
- Quick-add expenses with name, ₱ amount and a day stepper (today / yesterday / any day).
- Editable quick-add chips (FOOD, FARE, BILLS, LOAD by default) with optional preset amounts.
- Expenses grouped by day with a day subtotal and a confirmation before deleting.
- Debt ledger sorted by urgency: person, amount, exact due date, paid toggle, and whether
  an alarm is actually armed.

### Planner

- A custom printed month grid — fixed six weeks so the card never jumps height.
- Each cell carries its own marks: red = unpaid debt due, ink = task, green = all done,
  accent fill = selected day.
- Selecting a day shows one agenda: debts due that day (high-contrast "money owed" card)
  plus that day's to-dos with a composer.
- Photo wallpaper imported from the library, copied into the app's documents directory so
  iOS cache eviction can't erase it, with an adjustable dark scrim.

### Studio

- Four palettes applied live: Retro Cream, Cyber Pop, Mint Acid, Warm Peach.
- Corner radius 0 / 8 / 20 and hard shadow depth 2 / 4 / 6, previewed as real geometry.
- Wallpaper picker and scrim slider.
- Haptics and debt-alarm master switches.
- Full data reset.

## Design contract

- Every card, button, input and modal uses a **3px `#111111` border** and a **hard,
  unblurred offset shadow** (`shadowRadius: 0`, full opacity).
- Money is rendered by a hand-written formatter (`src/lib/format.ts`) as `₱1,234.50` with
  `en-PH` separators — no `Intl`, so Hermes ICU builds can't change the glyph.
- Dates are always local `YYYY-MM-DD` strings. `toISOString()` is never used, because it
  shifts a Manila "today" to yesterday.
- Hexadecimal rounding: every derived amount is rounded to centavos before display.

## Persistence

- One AsyncStorage key (`@peso-vault/state/v1`) holding a versioned JSON snapshot.
- Writes are debounced 300 ms and flushed when the app backgrounds.
- Reads are sanitized field by field (`src/lib/storage.ts`); a corrupt or older file
  becomes a fresh install rather than a crash.

## Notifications

- Two local DATE triggers per unpaid debt: 8:00 AM the day before and 8:00 AM on the day.
- Paid debts and deletions cancel their identifiers immediately.
- On launch the scheduler reconciles against the OS, clearing stale ids and rebuilding the
  schedule instead of duplicating it.
- Capped at 30 alerted debts (60 notifications) to stay under the iOS limit of 64.
- Tapping a debt alert opens the Planner.

## Structure

```
src/
  app/                 Expo Router routes
    (tabs)/            Vault, Planner, Studio
    _layout.tsx        providers, splash, deep links
  components/
    neo/               typography, cards, buttons, inputs, chips, toggles,
                       modal, slider, section, empty state, tab bar, page
    vault/             hero, balance editor, expense composer/list,
                       chip editor, debt composer/ledger
    planner/           month grid, day agenda
    studio/            palette picker, shape controls, wallpaper panel
  constants/           palettes, design tokens, defaults
  context/             storage-backed store and theme provider
  lib/                 currency, dates, validation, ids, storage,
                       notifications, wallpaper import
  types/               domain model
```

## Notes

- Expo Go does not include every native module and limits notification behaviour. Use a
  development build for a faithful test.
- `expo lint` needs to download the ESLint config on first run; it will fail on a machine
  with no network access.
