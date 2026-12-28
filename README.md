# PaperVault AI

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6) ![License](https://img.shields.io/badge/license-MIT-10b981)

**ConstructEd 2026** · _Build beyond the right answer_

PaperVault AI turns scattered worksheets into timed practice, shows which concepts cost marks and offers a focused retry. Students can start without an account or a model key.

[Live app](https://papervault-ai-constructed.netlify.app/) · [Evaluation Lab](https://papervault-ai-constructed.netlify.app/evaluation) · [Judge walkthrough](#30-second-judge-walkthrough) · [Evaluation method](#testing--evaluation-notes) · [Devpost draft](docs/DEVPOST_WRITEUP.md) · [Screenshots](docs/screenshots/README.md)

## Problem

A student who wants to revise refraction may have to search through months of worksheets, messages and past papers. Even a correct answer rarely records which misconception the student avoided.

## Solution

PaperVault brings questions, model answers and common mistakes together by subject, chapter and topic. The vault supports Classes 8–12 and starts with 40 questions across five grades, including 20 Class 10 questions.

## PaperVault Study Coach

Open **Ask Coach** at the lower left and try **Solve 4x + 2 = 18**. In Coach Mode, try the clue before choosing **Show worked solution**. Select **Add to My Vault** to create a question in its subject folder. Duplicate questions link to the existing item. Signed-in workspaces use the normal Supabase sync.

Attach, paste or drop a printed English question as PNG, JPEG or WebP (up to 5 MB and 24 megapixels). Photos over 1.5 MB are compressed in the browser. PaperVault processes photos on its own server using Tesseract. Inspect the detected text for OCR errors before saving. The coach handles up to five questions per page. Its deterministic solver covers selected algebra, electricity and reference questions. Unverified answers stay empty for review.

The revision starter uses up to three chapter summaries from Needs Review. The last 12 turns are scoped to the tab and workspace in session storage. **Clear Chat** removes that history and leaves saved Vault items intact. Photos are excluded from history. Ask Coach sits in the header and pauses only on the exam runner. This is a study aid, not remote proctoring.

The `/api/assistant` route needs a running PaperVault server and no third-party model key. A shared sliding window allows 25 requests per hour per network per warm process, including OCR uploads. For multiple server instances, also enforce a shared limit at the edge.

## Features

| Feature | What students can do |
| --- | --- |
| Study Coach | Ask for hints, solve supported problems from typed text or a photo, save to the Vault and revise from Needs Review. |
| Smart intake | Import PDFs, images, text or voice notes and review automatic sorting. |
| Vault | Search 16 chapters, try progressive hints, explore the Knowledge Map and back up or restore questions. |
| Paper builder | Choose chapters and difficulty for 20, 40 or 80 marks or 1–80 questions. |
| Timed practice | Flag items, resume an attempt and review written work against a rubric after submission. |
| Diagnostics | Explore prerequisite gaps, Bloom’s profile, hint use and focused three- or five-question retries. |
| Printing | Choose a student copy or teacher key with mark allocations and misconception notes. Each mixed blueprint includes assertion–reason questions and Section E case studies. |
| Math and science | Read inline and display LaTeX with KaTeX, including chemical formulae and print-ready equations. |
| Smart Offline Engine | Sort worksheets, build a practice paper and review scores without a model account or API key. |
| Accounts | Stay in Guest mode or use optional Supabase sign-in, profile settings and cross-device sync. |
| Impact & Eval | Run the local parser on eleven labelled examples, inspect the architecture and record anonymous Class 10 pilot observations. |

## Student privacy by design

PaperVault intentionally runs the **Smart Offline Engine** for Classes 8–12. The student app sends no study material to third-party language models. PaperVault’s server handles English OCR, question sorting and paper generation. Grading runs in the browser. Browser dictation may use a speech service. Guests keep their vault locally, and signed-in students can sync their full workspace through Supabase.

The deterministic parser scored **100% on all five measures** across eleven labelled inputs, including 18 expected questions and two duplicates. That result describes the benchmark only. Separate processing routes allow for a future school-approved backend with age verification and privacy review.

## Subjects and streams

Fresh workspaces start with Mathematics, Physics, Chemistry, Biology, English, Hindi and Social Science. The school library includes 22 presets. Choose **Add Subject** on the dashboard, in the vault, during setup, in Step 1 of Take Test or when reviewing an upload.

- Customize a hidden preset such as French through **Create Custom Subject** to keep its language rules while choosing your own color and books.
- Pin a school subject, or create a custom one with its own color, reference books and suggested chapters. Hiding a school subject keeps its saved questions available in the vault.
- Try **Upload → English, Social Science & Accountancy**. New folders appear automatically. Use **Assign subject** to correct a question.
- For an empty folder, choose a suggested chapter or enter one in Step 2. The builder selects the generator. Local practice uses a limited template bank and self-contained reasoning tasks for unfamiliar topics.
- Open **Vault → Add Subject → Manage custom subjects** to rename a folder or move its work to General. Removal requires confirmation and keeps test scores and history.
- Subject settings travel with vault backups. Existing Supabase installations should rerun [the idempotent SQL schema](supabase/schema.sql) before deploying to add `profiles.subjects` and update both workspace functions.

## 30-Second Judge Walkthrough

1. **0–5 seconds** — In a fresh browser profile, click **Try 1-Click Judge Demo (Class 10 Sample)**. Compare the four bars in the cognitive profile.
2. **5–12 seconds** — Open **Review mistakes**. Compare the previous answer with the likely misconception and solution.
3. **12–20 seconds** — Open **My Vault → Knowledge Map**. Select a coloured concept to inspect its prerequisites and the three-question practice option.
4. **20–30 seconds** — Choose **Impact & Eval → Run Live Parser Benchmark**. Expand a case to compare the input with the observed labels.

For the longer route, choose **Start 60-Sec Judge Tour** on the dashboard. It adds four synthetic attempts only if history is empty. Use Next, Back, Skip or Escape. At the blueprint step, try **Preview board paper**. At the map, **Open lab** takes you to the benchmark. The guide is self-paced. **Test history → Remove demo history** clears the sample attempts and retains your own tests.

Chapter accuracy counts fully correct questions across completed attempts. Marking a mistake mastered changes the review queue only. **My Vault → Export Vault (.json)** downloads a personal backup including answers, attempts and any active test. Keep it private. **Import Vault (.json)** validates the file, then lets you merge records by ID or replace the current workspace. Merge retains the existing copy on ID conflicts.

## Explore the learning tools

- In **My Vault → Knowledge Map**, select a chapter and click a node. Accuracy counts directly assessed items. Slate means untested. Start a three-question drill from the inspector. Where no direct prerequisite question exists, practice uses a related task.
- In **Study mode**, try a conceptual nudge, then a formula clue, before revealing the rubric. The Learning Independence Score averages fractional credit per question weighted by help used (100%, 75%, 50%, 25%). Each test starts with a clean hint record. Vault study reveals never reduce a new test’s score. Post-test review is tracked separately.
- **Copy Shareable Paper Code** in preview copies a compressed link including the exact questions, alternatives and solutions. Send the entire link, including its fragment. It contains no student responses. Only share material you have permission to distribute. This is a practice tool, so anyone with the link can view the key.

## Screenshots checklist

| Dashboard | Paper builder |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard-judge.png) | ![Paper builder](docs/screenshots/builder-judge.png) |

Explore the [prerequisite Knowledge Map](docs/screenshots/knowledge-map.png), [Needs Review folder](docs/screenshots/review.png) and [80-mark Mathematics PDF with internal choice and teacher key](output/pdf/Board-80M-Mathematics.pdf).

- [x] [Evaluation Lab](docs/screenshots/evaluation.png) and [mobile benchmark](docs/screenshots/benchmark-mobile.png)
- [x] [Judge tour](docs/screenshots/tour.png) and [diagnostic report](docs/screenshots/results.png)
- [x] [Smart intake](docs/screenshots/upload.png) and [board preview](docs/screenshots/paper-preview.png)

See the [capture checklist](docs/screenshots/README.md) before updating public images.

## Try the test flow

**Reference Book DNA and strict PYQ mode.** Choose Class 10 Mathematics → HOTS / Hard → Board Paper Generator → Strict PYQ Focus → Last 5 Years (2022–2026). Select RD Sharma and NCERT Exemplar. The preview shows the selected styles. Enable source tags to inspect each item. Strict mode applies previous-year patterns to every generated slot. The book controls guide question style and never retrieve textbook pages.

Open **Take Test**, keep the Class 10 Mathematics defaults and continue to the source step. Preview the 20-mark paper, then start the same test from the preview. Customize the printed title, class, subject, duration and date under **Print details**. These labels leave the interactive test unchanged. Choose **Print / Save as PDF**, select A4 and disable browser headers and footers.

Vault-only mode requires enough saved questions to match the exact target. Mixed mode fills gaps using local practice templates. For unsupported chapters, use saved questions. Difficulty preferences depend on the available material.

In **Take Test**, choose Foundation for recall, Board Standard for two-step applications, HOTS for multi-concept reasoning or Olympiad for proofs and inverse problems. Use the saved vault alone, fill gaps with Smart Mix or generate every question. The latter two options offer reconstructed PYQ patterns by year range and paper type. Pick up to two reference books and one custom title. Heavy Focus assigns a book style to at least 75% of questions. Favorite titles persist locally for guests and in the profile for signed-in students.

**PYQ and book labels describe style.** These original exercises are not verified past questions or textbook excerpts. Offline generation uses parameterized templates and can repeat exercise types. A shared link includes the paper, answers, styles and custom book name. Avoid entering personal details. See [prompt design](docs/PROMPT_DESIGN.md#paper-generation).

The 20, 40 and 80 mark presets allow 30, 90 and 180 minutes. Custom papers allow 2.25 minutes per mark, rounded up. The map drill lasts ten minutes. Internal choice pairs equal-mark questions in the same chapter in Sections C and D. Saving and exiting keeps the original deadline. Automatic scoring checks objective answers, final numeric results, labelled quantities, root sets and common formula forms. Omitted units are accepted for known quantities. Explicit units must agree after conversion. The local grader scores labelled subparts and recognises specific reasoning patterns in generated rubrics. Unfamiliar phrasing may need manual review. Timed exams hide coaching and marking rubrics. After submission, compare longer explanations with the solution and adjust partial credit in the report. Accuracy measures the percentage of fully correct questions. The score includes partial marks. These are practice estimates, not official board grades.

## Tech stack

Next.js App Router, React, strict TypeScript, Tailwind CSS v4, Lucide, Framer Motion, next-themes localStorage and optional Supabase Auth and Postgres. Inter and JetBrains Mono are bundled locally.

## Architecture summary

Next.js serves a seeded dashboard and vault before hydration. The browser restores a versioned local snapshot. PDF.js extracts text, the intake endpoint validates the input and routes it to local rules, English OCR or the deterministic parser. A shared conversion and duplicate check prepares review cards. The planner requests missing slots through the paper endpoint. The browser stores each test snapshot, calculates learning metrics and prints A4 pages using KaTeX and print CSS.

The evaluation benchmark runs entirely in the browser with a temporary question list. Ordinary uploads still use the app server in offline parser mode. The five-session pilot log stays in a separate local record, outside vault backups. Account sync excludes the pilot log. See [architecture](docs/ARCHITECTURE.md) and [prompt design](docs/PROMPT_DESIGN.md).

## Local setup

Use Node.js 22 LTS or newer and npm. From the repository root, run

```sh
npm install && npm run dev
```

Open [localhost on port 3000](http://localhost:3000). No database or credentials are required. Use a current browser for PDF.js. Use localhost or HTTPS for speech recognition.

Without keys, PDF.js, English Tesseract OCR and deterministic rules cover text, scans and images. Audio files support playback and manual transcription. Live dictation depends on browser support. Uploads are limited to 8 MB. The parser defaults to Class 10 and flags unfamiliar topics for review. Try the WhatsApp physics worksheet, chemistry assertion–reason set or maths quadratics and AP pack. Each parses three questions. Existing matches are skipped unless you choose **Add copy anyway**. Choose **Start Blank Workspace** for a separate student vault, **Restore Demo Student History** for the demo, or **Return to My Workspace** for the original vault. Each saves separately in this browser. If the local parser cannot verify an answer, add it with Edit in the vault.

## Supabase setup in about two minutes

1. Create a Supabase project. In **SQL Editor**, run [supabase/schema.sql](supabase/schema.sql). It installs four owner-scoped tables and two transactional functions. Leave row level security enabled.
2. Copy [.env.example](.env.example) to `.env.local`. In Supabase **Connect**, copy the project URL and public anon or publishable key into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Never use a service role or secret key here.
3. Enable the Email provider. In **Authentication → URL Configuration**, set the site URL and allow `http://localhost:3000/auth/callback` plus the exact deployed URL ending in `/auth/callback`. Restart the dev server. For hosting, set the same variables before building and redeploy.
4. Open [/login](http://localhost:3000/login) or **Sign In / Create Account**. Sign up, confirm the email in the same browser if prompted, and choose your name, class, board and favorite books. Class sets the initial paper builder selection.

**Optional Google sign-in.** Follow the [Supabase Google setup](https://supabase.com/docs/guides/auth/social-login/auth-google). Register the Supabase provider callback with Google, enter the Google OAuth client ID and secret in Supabase Auth, and enable Google. Allow the app’s `/auth/callback` URL in Supabase. PaperVault checks provider availability at sign-in, so no separate build flag is needed.

**Storage and recovery.** The server renders the guest workspace immediately. Signed-in students start with a separate empty vault or load their own snapshot. **Migrate Guest Data to My Account** copies uploaded questions and completed practice from the current guest workspace. It skips starter batches, synthetic attempts and existing IDs. The original guest copy remains on the device. On shared devices, only import your own work.

Profile, questions, batch metadata, active exam, hint progress and completed attempts sync together. Needs Review derives from attempts, including mastery flags. Wait for **Cloud Synced** before switching devices. Reload to fetch the latest snapshot on another device. The app rejects stale saves. If sync pauses, keep the tab open, retry or export the current vault before reloading. Guest data and the pilot log remain browser-local. See [Supabase SSR clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client) and [row level security](https://supabase.com/docs/guides/database/postgres/row-level-security).

The build accepts an HTTPS Supabase origin (or HTTP on loopback) and either a publishable key or a legacy anon key. Leave both fields blank for guest mode. The build rejects incomplete settings and server credentials before compiling browser assets.

## Engine and hosting

The release has no external model adapter or credential form. Legacy provider headers and environment variables cannot enable model calls. The scan endpoint limits image OCR to 25 requests per network per hour per server process. Use an edge limit to enforce a deployment-wide cap.

## Production checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

## Testing & Evaluation Notes

**Published regression set.** Eleven developer-labelled examples contain 18 expected questions and two deliberate repeats. The benchmark extracted 18/18, matched subject and chapter on 18/18, matched marks and type on 18/18, matched marks and difficulty on 18/18 and found 2/2 repeats with zero false flags. Timing is measured live per input. These examples exercise Accountancy journal entries and text handling, including a written diagram prompt. They do not establish OCR accuracy, generalization to unseen material or student learning gains.

**Student pilot.** No real classmate outcomes are claimed. See the [Devpost draft](docs/DEVPOST_WRITEUP.md) for the five-student protocol, the distinction between usability and learning, and the evidence still needed.

**Reproduce the checks.** `npm test` runs the Node test suite against TypeScript sources using tsx. For browser checks, start the production server with `npm run build` then `npm start`. In a second terminal run

```sh
node --test tests/intake.test.mjs
npm run test:browser
node tests/flows.mjs
node tests/intelligence.mjs
node tests/subjects.mjs
node tests/readiness.mjs
node tests/polish.mjs
node --import tsx tests/release.cjs
```

Leave server keys unset for these checks. The browser suite uses Playwright Core and installed Microsoft Edge. Set `BROWSER_CHANNEL=chrome` to use installed Chrome. `TEST_URL` overrides the default origin of `http://127.0.0.1:3000`. Set `QA_OUTPUT` to a local directory for screenshots and a generated PDF. Use a disposable local instance. The suite uses an isolated profile with synthetic inputs and does not need account credentials.

The database test runs the actual schema in PGlite with two synthetic identities. For the account browser test, build separately with `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:3092`, `NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_local_fixture`. Start that local server and run `node tests/accounts.mjs`. Use `TEST_URL=http://localhost:3000` for the fixture. The test intercepts Auth and PostgREST calls, exercises Google provider availability, PKCE, onboarding and sign-out, and never creates external users. A simulated Google redirect cannot verify the hosted OAuth credentials. Remove the fixture settings and rebuild before publishing.

The readiness test checks the dashboard and vault without JavaScript, a missing route, the demo and live benchmark, the engine explanation, and a targeted retry from the graph. The polish suite switches themes without reload, checks independent workspaces and keyboard navigation, and simulates a bottom-right Netlify badge at 375×812 and 1440×900. The browser matrix covers 375px, 768px and 1440px in both themes. The checks below include earlier functional QA as well as automated regression coverage.

| Flow | Verified result |
| --- | --- |
| Responsive layout | 84/84 checks across two themes and three viewport widths. Run `npm run test:browser`. |
| Logic | 75/75 local tests passed, including Study Coach OCR, Vault saving and a sweep of offline MCQs for duplicate choices. Three additional no-key intake API tests passed against the production server. |
| Subjects | Desktop and mobile tests covered creating a subject, selecting custom chapters and books, generating an exam, reviewing a multilingual sample, renaming and moving records, and displaying a Hindi paper. |
| Hosted Supabase | An admin-confirmed synthetic student signed in from two independent browsers. The second restored the Class 10 CBSE profile, favorite book, Robotics folder and question. Signing out restored the separate guest vault. Email delivery and Google OAuth were outside this check. |
| Release scenarios | At 1440×900 and 375×812, the offline run covered a personalized French folder, Class 12 Accountancy with TS Grewal, Class 10 HOTS and the 2022–2026 pattern window. A seeded timed exam scored the three written responses at 2/2, 3/3 and 5/5 and rejected two wrong choices. |
| Question Intelligence | At 375px and 1440px, a strict SQP paper preserved book preferences and source labels through preview, sharing, submission and review. Tests also verify that stale provider credentials cannot enable network calls. |
| Judge tour | 84 layout checks passed across six viewport and theme combinations. The tour supports Back, Skip and Escape. Browser error and dialog listeners recorded no errors. |
| Evaluation Lab | All eleven cases ran in both themes. The architecture selector changed the detail panel. A temporary pilot observation survived a reload and was removed in the isolated browser profile. |
| Print isolation | The A4 teacher export from dark mode retained OR choices and KaTeX, hid the tour and app controls, and began the key on the page after the last question. |
| Server rendering | With JavaScript disabled, the dashboard and all 40 vault cards were visible. |
| Backups and privacy | Blank batch recovery, JSON merge and replacement, and malformed input handling passed. Intake and generation used no model credentials. Grading stayed in the browser. |
| Navigation and layout | The mobile drawer opens and closes with Escape. Long worksheet filenames wrap within the dropzone. |
| Smart intake | Empty paste and unsupported worksheet files show inline guidance. Sample packs parsed three questions each. Repeated imports skipped duplicates. Simulated speech recognition, the unsupported-browser fallback and pasted text all reached the vault. |
| Vault | A zero-match search offers a reset. Cancelling deletion preserves the question. Blank edits show an inline error. |
| Paper builder | Clear all works with a partial selection. Empty selections show inline guidance. A local production API sweep checked all 60 class, subject and preset combinations for exact totals, five question types, internal choice and share-link recovery. |
| Exam | Answers and flags survived a reload. The timed runner hid hints and rubrics. Missed questions reached Needs Review, and Mark Mastered persisted after reload at 375px and 1440px. |
| Sharing and printing | A fresh browser reproduced the 80-mark paper and its 10 alternatives. Student mode omitted the separate teacher key. |
| Learning tools | A node started three focused questions. Study hints and post-test hints were stored separately. |
| Media | Real PDF text and PNG OCR extracted two questions each in a single submission. Repeated prompts were skipped. |
| Scoring and revision | Automated tests cover exact mark totals, grading, chapter thresholds, focused retries and reversible review actions. |

Browser tests emulate touch viewports and speech recognition. Physical devices and live microphone accuracy require separate checks.

## Demo credentials

No sign-in required. Choose **Try 1-Click Judge Demo (Class 10 Sample)** to explore the Demo Student workspace, or enter your name, class and board to start with an empty personal vault. Try searching for “discriminant”, then try Study mode. Import “How does a convex lens form an image?” to see a new Physics batch.

Guest data belongs to the current browser origin. Clearing the site's storage erases added questions, attempts and test history, then restores the welcome screen on reload. Use sample content on shared devices.

## Deployment

Import the repository into Vercel or Netlify using Next.js detection, Node 22 and `npm run build`. Keep the framework defaults for output and server functions. Static export cannot serve the API routes. Set the two public Supabase variables for cloud accounts. Check sample intake, PDF worker loading and OCR on a preview deployment. Host request limits may be smaller than the local limit. Enforce a shared production limit at the edge when scaling to multiple instances.

## AI Tools Disclosure

This project targets the app/software development track. [ConstructEd 2026](https://constructed-2026.devpost.com/) permits coding assistants, including OpenAI Codex.

OpenAI Codex assisted with development, sample questions, testing and documentation. The four sample packs use deterministic rules without a model call. No third-party LLM processes student work. Dictation may use a browser speech service. Remove identifying details and check answers and classifications before practice.

[Architecture](docs/ARCHITECTURE.md) · [Prompt design](docs/PROMPT_DESIGN.md) · [MIT license](LICENSE)
