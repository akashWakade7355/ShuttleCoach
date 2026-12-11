# Athlete Passport

The Profile tab now has a compact editorial heading, athlete identity, lifetime training, Learning Passport, an achievement shelf, companion corner, and device settings. The design uses ShuttleCoach’s deep teal and lime, a projected court stamp, and the same gradient and translucent paper as Training Journal. In visual review, the 320 px identity card benefited from less art behind text and a tighter action row. The trophy case uses richly inked earned badges, pale in-progress badges, and muted locked badges, each paired with a text state or count.

- Duolingo’s avatar editor suggested an entry point beside the identity and a selection with visible confirmation. The passport offers initial and badminton-emblem options. [Duolingo avatar creator](https://blog.duolingo.com/avatar-creator/)
- Duolingo’s achievement shelf and Strava’s trophy case suggested highlighting a small selection before the complete collection. [Duolingo achievement badges](https://blog.duolingo.com/achievement-badges/) · [Strava athlete profile](https://support.strava.com/en-us/articles/15402175-your-strava-profile-page)
- Apple Fitness documents tappable awards and activities in progress. ShuttleCoach gives each badge a tappable requirement, written completion state and numeric target. [Apple Activity awards](https://support.apple.com/en-gb/guide/watch/apd3bf6d85a6/watchos)

## Records and preferences

| Feature | Source |
| --- | --- |
| Display name, avatar, dominant hand and experience | User-entered local identity, with blank states and explicit self-reporting. The avatar options are original vector emblems and initials. The current frontend has no connected account identity, profile photo or join date. |
| Lifetime statistics | [History aggregation](../../src/features/history/calendar.ts) over Journal records. Training days use distinct local dates of session start, session count includes saved early stops, repetitions sum known app-timed reps, and recorded time sums known duration including countdown and recovery. |
| Learning Passport | [Learning curriculum and progression](../learning-journey/ARCHITECTURE.md). The card uses the next available lesson’s world or the last active world when no lesson is playable. Its meter denominator is the count of playable lessons in that world. The overall numerator and denominator appear separately. Continue Learning opens the Training Hub and its measured next-stop focus. |
| Training settings | The existing Journal preference store still supplies coaching tones, voice, haptics, court perspective, contrast, and reduced motion. Weekly goal uses completed sessions per week, matching Home. The existing choices remain, and a two-session goal is now available. |

## Trophy case

| Badge | Requirement |
| --- | --- |
| First Step | 1 qualifying session |
| Getting Started | 1 completed lesson |
| Court Regular | 10 qualifying sessions |
| On the Move | 100 app-timed repetitions in qualifying sessions |
| Foundation | World 01 entirely completed |
| Dedicated | Qualifying practice on 10 distinct local calendar days |
| First Challenge | Foundation challenge completed |
| Training Habit | 25 qualifying sessions |

A qualifying session has complete or stopped status and positive recorded duration or app-timed reps. Undated entries can contribute recorded time or reps, and require a valid timestamp to contribute a day. Badges requiring ten playable lessons or three completed worlds were deferred because the current curriculum has eight playable lessons and one completable world. Unlocks are derived from the current records. The collection uses the same definition/version IDs for its preview, detail and acknowledgement. Historical unlock times are unavailable.

## Persistence and motion

The passport has one app-scoped AsyncStorage provider with its own `shuttlecoach:passport:v1` key. Identity saves and acknowledgement writes queue in order and commit data to the visible state after persistence succeeds. First Profile visit silently acknowledges awards already earned. Later awards are acknowledged once and shown in a compact inline banner while Profile is focused. An unreadable payload stays intact and Retry can reload it. Journal and Learning retain their own stores.

Profile sheets use a short 170 ms opacity/translation entrance. A new achievement banner uses the existing 200 ms Reveal. The system and app reduced-motion preferences disable the transition. The SVG art, meter totals and companion placeholder stay static. There is no approved bird artwork in this checkout. The reusable companion slot shows a neutral shuttle and can later host an approved static, idle or greeting state.

## Future backend integration

Agree on signed-in profile fields, avatar references, privacy and ownership, join date, preference scopes, completion-definition versioning and valid earned timestamps before connecting any API. Cross-device learning and badge sync need idempotent completion updates and a policy for merging pre-existing local journals and acknowledgements. Companion customisation also needs an approved asset catalogue and persisted selections. This feature uses the existing device journal, learning store and local identity.
