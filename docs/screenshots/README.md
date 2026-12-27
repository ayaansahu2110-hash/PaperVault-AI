# Submission screenshot checklist

Captured in isolated Microsoft Edge sessions using synthetic work. Keep private worksheets, keys, pilot logs and personal transcripts out of public images.

- [x] [Dashboard with demo history](dashboard-judge.png)
- [x] [Mobile tour and cognitive profile](tour.png)
- [x] [Smart auto-sort and duplicate handling](auto-sort.png)
- [x] [Socratic Coach after two hints](coach.png)
- [x] [Mistake review](review.png)
- [x] [HOTS builder with strict PYQ and reference books](builder-judge.png)
- [x] [A4 board paper preview](paper-preview.png)
- [x] [Test results](results.png)
- [x] [Diagnostic Knowledge Map](knowledge-map.png)
- [x] [Impact & Evaluation Lab](evaluation.png)
- [x] [Mobile benchmark scores](benchmark-mobile.png)

To refresh the seven desktop submission images, run the local production server on localhost port 3000 with no provider credentials. Set the environment variable `CAPTURE_RELEASE=1` and run `node --import tsx tests/release.cjs`. This overwrites those seven PNGs with 2160×1350 captures from a 1440×900 viewport.

For the broader QA matrix, run the production server locally. In another terminal set `QA_OUTPUT` to a new local folder and run `npm run test:browser`. The suite captures 14 views at each viewport and theme combination plus a teacher PDF. Inspect the output before selecting files for release. Latency and generated questions vary by run.
