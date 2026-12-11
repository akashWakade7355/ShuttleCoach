# Learning Journey QA

## Before and after

- [Original Training Hub](evidence/before.png)
- [The Road to the Court](evidence/after.png)
- [Lesson preview](evidence/preview.png)
- [Interactive court lesson](evidence/lesson.png)
- [Guided drill setup](evidence/guide-ready.png)
- [World completion](evidence/world-complete.png)
- [The next unlocked world](evidence/next-world.png)
- [Exploring the arena](evidence/arena-map.png)

Chrome review covered 320, 360, 390, 430 and 603 px widths, plus the journey from the foundation court to the arena. The first visual pass showed a wrap in the 320 px hero and sparse margins along the trail. The later pass compacted the heading, added low-contrast trail-side terraces, reduced the weight of the modal scrim and made the return control more compact. Progress and type labels stayed visible alongside the raised nodes.

## Functional checks

- 28 Node unit tests passed, including six learning tests covering the prerequisite graph, incorrect answers, guarded completion, guided record qualification, a duplicate-free milestone, and invalid or older progress.
- The learning browser regression covers a first-time visit, locked previews, list mode, return-to-current, interrupted and resumed cards, revision, diagram controls, incorrect and correct answers, an early stop, a full timer, a saved reflection, self-reported racket work, the foundation challenge, the next world, reload, invalid stored progress and a gated deep link.
- Browser checks include the original practice flow and the Training Journal regression.
- TypeScript and scoped ESLint passed. Expo exported web, Android and iOS bundles. Expo Doctor passed 19 of 20 checks and reports the six pre-existing SDK dependency version mismatches.

## Performance and limits

The six landmark JPEGs total 317,338 bytes at 400 px square per asset. Rendering uses one lightweight vector route per section and native controls. The map has six bounded sections, with no continuously running art animation. Decorative art is hidden from assistive technologies and its native controls provide names, status and keyboard focus. Native frame time, accessibility service behavior, hardware audio/haptics and large system text remain unverified on physical devices. Coach review remains required.

Run from `frontend/` with the external Playwright install used by the existing browser smoke test.

```sh
NODE_PATH=/tmp/shuttlecoach-browser-qa/node_modules \
  SHUTTLE_QA_URL=http://localhost:8106 node tests/learning-browser.cjs
```

Use `SHUTTLE_CHROME_PATH` for an existing Chrome executable and `SHUTTLE_QA_CAPTURE_DIR` to write visual evidence.
