# Training Journal

The History route at `/history` becomes a period-based journal. `/history-log` is the complete, filterable list. Both open the existing Practice Debrief by record ID. The work starts from the synced frontend at `955bd65`.

## Design and iteration

The supplied “Your Journey” screenshot and SVG informed the editorial header, soft segmented switch, pill-shaped bars, quiet metrics and date-grouped cards. The old screen repeated dates and clock icons on each row. The redesign brings activity and recorded totals to the top and uses a small decorative court illustration to identify practice entries. The existing bottom tabs are shared with other screens and retain their behavior and appearance.

- [Nike Run Club](https://www.nike.com/nz/nrc-app) informed the separation between activity summaries and individual workouts.
- [Gentler Streak](https://docs.gentler.app/understanding-your-activity-path/what-is-the-activity-path) informed the calm tone and presentation of recent activity.
- [Strava Training Log](https://support.strava.com/en-us/articles/15402077-training-log) informed the route from a chart selection to a filtered list.

Glass surfaces blend translucent white with a static Expo gradient and restrained borders and shadows. Expo SDK 58 supports BlurView, with extra Android setup for its blur targets. This screen uses tint and transparency on both platforms, so the chart and virtualized list can scroll without blur compositing or a new dependency.

The segmented indicator slides over 180 ms and the proportional bar fills grow over 260 ms. Both respond to the system and in-app reduced-motion settings. Bar and card presses use the existing touch and focus behavior. In browser review, the initial 320 px layout cut off the final Week bar. The updated spacing fits all seven bars at default text size and allows horizontal scrolling at larger sizes. Numeric labels use exact seconds or minutes and seconds for short drills. Long-range bar labels stay compact, with exact durations in the selection detail and accessibility label.

## Data and behavior

| Item | Source and calculation |
| --- | --- |
| Time and longest session | Sum and maximum of known stored `SessionRecord.seconds`. Newly recorded totals include the countdown, active intervals and recovery. Paused time is excluded by the existing practice clock. |
| Training days | Distinct local calendar dates derived from stored session start timestamps. |
| Total sessions | Count of entries in the range, including saved early stops and zero-duration records. |
| App-timed reps | Sum of known stored `timedReps`. |
| Journal observation | Recorded session and day counts, with a comparison when the preceding period also contains records and the selected period has more. Otherwise the card can report how many timers reached the end of their plan. |

The current Week is seven local calendar days including today. Earlier Weeks are non-overlapping seven-day blocks. Month uses the calendar month and plots 1–7, 8–14 and subsequent day-of-month blocks. Year uses the calendar year with 12 monthly bars. Lifetime includes all available entries and uses up to eight chart buckets, starting with monthly totals for short histories and grouping longer spans. Bar size measures recorded duration. Select a bar for its date range and counts, then open the log for those dates.

Cross-midnight sessions are attributed in full to the local date on which they started. A timezone change can move an entry to a neighboring local date. Missing dates remain available in Lifetime and the unfiltered log under Date unavailable. Missing timing is omitted from sums and marked unavailable when there is no recorded value to summarize. Older records can still open the same detail route. Unreadable storage stays intact while Retry attempts to read it again.

Recent sessions shows up to five entries from the selected range. The separate log uses a virtualized SectionList and supports date, completion status and legacy difficulty filters. The existing clock, practice engine, backend contract and authentication flow are outside this change. The app has no physical tracking or account-synced history.

## Verification

The captures below use matching browser test records. The app reads the device journal at runtime.

| Before | After |
| --- | --- |
| [Original History](journal-evidence/before.png) | [Journal overview](journal-evidence/after.png) |
| | [Recent sessions](journal-evidence/recent.png) · [Filtered Training Log](journal-evidence/log.png) |

- Node 24.15 ran 22 passing unit tests, including six journal calculation cases. The suite also passed in an America/New_York timezone.
- Chrome covered 320, 360, 390, 430 and 603 px layouts. Tests covered blank, single-entry and populated journals, period browsing, keyboard chart selection, date/status/difficulty filters, Debrief navigation, saved-history reloads, missing legacy fields and storage retry. The existing full practice flow passed.
- TypeScript and scoped ESLint passed. Web, Android and iOS bundles exported successfully. Full frontend lint still reports the baseline 163 errors and 17 warnings in retained legacy files. Expo Doctor passed 19 of 20 checks. The remaining dependency check reports six version mismatches already present in the sync branch dependency set.
- The long-log browser check used 2,400 saved entries. The initial view mounted 16 session cards. Whole histories are sorted once per record change and log sections are recomputed when filters change. Native frame rate, accessibility, layout and hardware testing remain open.

Run the journal browser regression from `frontend/` using the same external Playwright setup as the main browser smoke test.

```sh
NODE_PATH=/tmp/shuttlecoach-browser-qa/node_modules \
  SHUTTLE_QA_URL=http://localhost:8104 node tests/history-browser.cjs
```

Set `SHUTTLE_CHROME_PATH` to use a local Chrome executable. Set `SHUTTLE_QA_CAPTURE_DIR` to an existing directory to save screenshots.
