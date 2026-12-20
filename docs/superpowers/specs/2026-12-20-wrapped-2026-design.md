# Wrapped 2026 — design

Approved by Tony in conversation on 2026-12-20 ("go ahead, build it spotify wrapped like").

## Intent

A look back at the training year, in the style of Spotify Wrapped: fun to relive on the phone, and every
card screenshot-ready so it can be shared. It ends on one achievement board. The log starts in April 2026,
so "2026" means April to December.

## Goals

- Full-screen story the user swipes or taps through, with progress bars, auto-advance and big animated numbers.
- Everything computed from the existing log (`workouts`), nothing new stored, works signed in and signed out.
- Achievement unlock dates recovered by replaying the log day by day (the app stores none).

## Non-goals and anti-goals

- No streaks anywhere (standing constraint in PRODUCT.md).
- No new backend, table or dependency. No image generation: sharing is the device's screenshot, plus a
  text share where the browser offers one.
- Must not get in the way of logging: the dashboard only gains one banner.

## Approaches

1. **Story cards ending in a board (picked).** Swipe through nine cards, the last is the board. Fun to relive
   and the board is still there for a screenshot. Tony picked it.
2. Board only (card 9 as a dashboard section). Cheaper, but loses the Wrapped feel he asked for.
3. A separate published page. Would need his data exported out of the app; no gain over in-app.

## The cards

1. Intro: name, the year, first log date, active days.
2. Reps: total for the year, average per active day.
3. Calories: total kcal for the year (per day `sumKcalForDay`), a playful food comparison.
4. Best day: date and reps.
5. Best month: month bars April to December, best one highlighted.
6. Your hour: the hour most entries land in, with a label (early bird, lunch, night owl...).
7. Level: level at the start of the year → level now, XP earned.
8. Achievements: how many unlocked this year, the first one, the rarest one, each with its date.
9. The board: all of the above on one card with the year's top badges. Share button.

## How it behaves

- Opens from a banner at the top of the dashboard, shown from 1 December to 31 January when the year has
  entries. Full screen on a phone, a phone-shaped frame centred on desktop.
- Tap right side or → for next, left side or ← for back, hold to pause, Esc or × to close. Auto-advance
  about 6 s a card; the last card waits.
- Respects reduced motion: no count-ups or moving shapes, instant cards.
- Colours from the app's palette (green, orange, yellow, purple, cyan) on bold full-bleed backgrounds;
  display type in Space Grotesk. Flavour copy in the app's meme-heavy voice.

## Left to the builder

- Exact copy per card, colour per card, the food comparison, hour labels.
- Code layout: a pure `src/lib/wrapped.ts` for the numbers, components under `src/components/wrapped/`.
