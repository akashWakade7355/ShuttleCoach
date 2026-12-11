# Athlete Passport QA

| Baseline | Redesigned |
| --- | --- |
| [Original Profile](evidence/before.png) | [Athlete Passport](evidence/after.png) |
| | [First-time state](evidence/empty.png) · [320 px layout](evidence/compact.png) |
| | [Learning and achievements](evidence/learning-achievements.png) · [Trophy case](evidence/collection.png) · [Badge detail](evidence/badge.png) |
| | [Edit profile](evidence/edit.png) · [Device settings](evidence/settings.png) |

Browser captures used isolated test contexts. Identity and history in the example captures are fixtures.

## Verified behavior

- Chrome checked 320, 360, 390, 430 and 603 px widths. The first pass was refined to make the small-screen identity row more compact, soften the court art behind text, and distinguish the in-progress art from earned badges.
- Profile browser tests cover first-time and populated states, validation, cancel/save, an avatar change, self-reported experience and dominant hand, settings changes and reload, lifetime totals, achievement states and detail navigation, a real lesson unlock, duplicate announcement prevention, and corrupt-storage protection. Continue Learning opens the current frontier.
- The existing practice, Training Journey and History browser suites exercise their original flows. The practice smoke test also checks that a session finished through the normal timer appears in Profile totals.
- TypeScript, scoped lint, and all 33 unit tests passed. Expo exports succeeded for web, Android, and iOS. Expo Doctor passed 19 of 20 checks and reports the SDK version mismatches already present in the inherited dependency set.

## Performance and open checks

Avatar and badge art is inline SVG, with no new runtime image or animation dependency. The Learning Passport uses the existing world drawings. The release export loads the Profile route in a minified chunk of roughly 18 KB before compression, plus existing shared chunks. Statistics and badge derivations are memoized against the source records and progress. The collection is eight entries, and sheets and celebrations animate only when opened or earned. Native touch, TalkBack and VoiceOver, larger system font sizes, and frame-time measurements still require physical device checks.

Run the targeted regression from `frontend/` with the same external Playwright installation as the practice smoke test.

```sh
NODE_PATH=/tmp/shuttlecoach-browser-qa/node_modules \
  SHUTTLE_QA_URL=http://localhost:8106 node tests/passport-browser.cjs
```

Use `SHUTTLE_CHROME_PATH` for a local Chrome binary and `SHUTTLE_QA_CAPTURE_DIR` to refresh screenshots.
