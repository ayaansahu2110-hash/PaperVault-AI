# PaperVault AI

[Try PaperVault](https://papervault-ai-constructed.netlify.app/) · [Run the benchmark](https://papervault-ai-constructed.netlify.app/evaluation) · [Source code](https://github.com/ayaansahu2110-hash/PaperVault-AI)

**One-line pitch**

Turn a pile of worksheets into a practice plan that shows which idea to revisit and how much help it took to solve the next problem.

**ConstructEd 2026 · Build beyond the right answer**

App/software development · Understand & Diagnose · Support & Empower

## Inspiration & Educational Problem (30%)

A Class 10 student is revising lenses. They find a worked example in a class chat, remember the formula and still get the wrong answer. The key gives an image distance of 60 cm. What should the student practise tomorrow?

The answer depends on what went wrong. They might have substituted a positive object distance, mixed units or made an arithmetic slip. A total score hides that distinction. The next useful question may be about the Cartesian sign convention, buried in a different worksheet.

PaperVault AI grew out of that gap between checking a result and knowing how to improve it. Our intended learners are students in Classes 8–12 preparing from teacher handouts, past papers and informal notes. They should be able to keep using those materials without manually tagging every question. They should also be able to ask for help without immediately seeing the solution.

Our hypothesis is testable. After an error, a student who sees a possible misconception, checks a prerequisite and attempts another problem should be better able to explain their reasoning and solve a related problem unaided. We still need classroom evidence to test that hypothesis.

## What It Does & Pedagogical Originality (25%)

We designed one continuous routine around the student's own questions.

1. **Capture.** Upload a PDF or photo, dictate a question, paste a chat or try a sample pack. Review the proposed subject, chapter, topic, marks and difficulty. The sorter skips repeats by default. Students can keep a deliberate copy.
2. **Practise.** Choose a class, subject, chapters and difficulty mix. Use saved questions or fill gaps with generated exercises. Attempt a timed paper or print a board-style paper with internal choices. A teacher can print a separate key with step marks and misconceptions.
3. **Diagnose.** The result keeps the student's original answer beside the missed concept. Needs Review collects lost marks. The Knowledge Map connects the subject and chapter to the tested concept and earlier skills. A prerequisite stays untested until there is direct evidence about it.
4. **Recover.** For the lens example, a first hint asks the learner to mark the lens centre and the direction of incident light. A second cue introduces the equation. The student can then reveal the full method. A map node starts a three-question drill. A weak chapter starts a five-question retry.

The school catalog includes 22 subjects. A student can also add a subject, color, starter chapters and preferred books. For example, a Class 12 learner with an empty Accountancy folder can select TS Grewal and preview a practice paper.

Four difficulty tiers run from Foundation and Board Standard to HOTS and Olympiad. In strict PYQ mode every generated question follows a reconstructed board or sample-paper pattern. The Reference Book DNA controls steer the style and share of book-aligned questions. These are original exercises. The labels do not certify a past-paper source or reproduce a textbook.

Two students with the same score can need different practice. The cognitive profile separates recall, understanding, application and analysis. The Learning Independence Score gives partial credit for supported work while distinguishing a nudge from a full reveal. Reviewing an answer after submission does not reduce the earlier independence score. These are prompts for reflection. Asking for help is part of learning.

## How We Built It (25%)

The application uses the Next.js App Router, TypeScript, Tailwind CSS, Lucide and Framer Motion. The dashboard and vault render from a deterministic starter set of 40 questions across five grades. A browser effect then restores saved work and migrates older records, including historical attempts.

PDF.js reads embedded text and renders scans in the browser. The intake route accepts text or media. Keyword rules and English Tesseract OCR handle supported inputs. An image is sorted in one pass. The student can inspect the OCR text in the summary and edit any saved question. Voice dictation depends on browser support. Students can play an audio file on their device and type a transcript.

The personalized Supabase account flow stores name, class, board, subjects and favorite books. Row-level policies isolate each student’s questions, batches and attempts. Guest work stays local unless the student chooses to migrate it. Export and import provide a portable JSON backup.

A temporary student signed in to hosted Supabase from two independent browsers using the local production build. The second browser restored the Class 10 CBSE profile, favorite book, Robotics folder and saved question. Signing out returned each browser to guest mode. The test used an admin-confirmed account.

The paper planner allocates slots by marks, chapter and difficulty. For an 80-mark paper it assigns 20, 10, 18, 20 and 12 marks to Sections A through E. An OR alternative has the same chapter and value as its paired question and contributes no additional marks. KaTeX renders equations and chemical notation for the A4 PDF. Print CSS isolates the A4 paper, removes app controls and starts the teacher key on a fresh page.

## Evaluation, Testing & Benchmarks (20%)

### Personal study support

PaperVault Study Coach turns a typed doubt or a printed question photo into a study prompt. Students can start with a hint, try the next step themselves and open a worked solution for supported questions. The server uses English OCR, local parsing and deterministic rules. If it cannot verify an answer, it says so. One click saves the question in the right Vault folder and checks for duplicates.

The revision starter uses the student’s unresolved mistakes to suggest what to practise next. Ask Coach is available in the header and pauses on the exam runner. Conversations stay in the browser tab, and signed-in students can sync saved questions through the same Supabase workspace.

### Reproducible engineering evidence

Select **Impact & Eval → Run Live Parser Benchmark**. The browser runs eleven fixed, developer-labelled inputs through the application's local parser, question conversion and duplicate detection. Judges can expand each input and inspect the expected and observed results. The test uses a temporary collection and needs no API key.

| Measure | Result on the published examples | Scoring rule |
| --- | --- | --- |
| Question extraction recall | 18/18 | Match each expected stem once after normalizing whitespace. For an assertion–reason pair, retain both statements. |
| Subject and chapter accuracy | 18/18 | Both labels must match. A missing item counts as a miss. |
| Marks and type accuracy | 18/18 | Both marks and question type must match. |
| Marks and difficulty accuracy | 18/18 | Both labels must match, including inferred marks. |
| Duplicate recall | 2/2 | Detect the repeated import and the repeat within one batch. |
| Unexpected items and false flags | 0 and 0 | Report extra stems and incorrectly flagged items separately. |
| Mean processing time | Measured on each run | Sum parser, conversion and duplicate-check times and divide by eleven. Network, OCR, rendering and scoring are excluded. |

These cases include an Accountancy journal entry, mixed-topic messages, a wrapped formula, a diagram instruction and similar numbers with different decimal placement. They are a visible regression set. The diagram case measures extraction of the written instruction only. The result does not estimate accuracy on unfamiliar scans or demonstrate improved learning.

**75/75 automated tests passed** with `npm test`. Coverage includes Study Coach photo extraction and Vault saving, grading, Accountancy classification, benchmark controls, blueprint totals, review routing, cloud access controls and backup migration. The browser suite passed 84/84 responsive checks. It exercises the six principal pages in both themes at 375, 768 and 1440 pixels, the non-modal tour and print isolation. The reproducible commands are in the README.

### Class 10 pilot plan

**Status — awaiting real student observations.** The dashboard's four sample attempts are synthetic. They are excluded from the pilot.

Invite five Class 10 classmates to participate voluntarily. Use the same sample pack and short practice task in separate browser profiles. Start the timer at intake and stop when the student starts a targeted retry. If the student scores full marks, use the same prepared example mistake for the diagnosis step and record that assistance. Record incomplete tasks separately, with the stopping point. Ask what the student thinks caused the mistake before offering an explanation.

Use the pilot log for completed tasks, duration, usefulness from 1 to 5, an observed difficulty and the fix shipped. Ask permission before quoting feedback. Omit names, school identifiers and raw student papers. Publish the completion count out of five, median time among completed tasks and the rating distribution alongside the mean. A useful first design target is four of five students completing the task without navigation help and a median usefulness rating of at least four. These targets were chosen in advance.

For a follow-up learning check, give each student a comparable unseen question one week later. Record correctness, reasoning and hint use separately. Compare with the initial attempt, describe changes individually and avoid drawing causal conclusions from five volunteers.

## Challenges

- **Splitting messy input.** A lowercase bullet after a marks label was being absorbed into the previous question. Explicit list boundaries now take priority over continuation rules. A wrapped mathematical expression stays with its stem.
- **Avoiding false evidence.** A failed lens question does not prove a sign-convention gap. The map keeps prerequisites untested until they are directly assessed. Suggested misconceptions still need student or teacher confirmation.
- **First paint and printing.** A streaming fallback could hide server-rendered content with JavaScript disabled. Removing the root loading boundary made the starter vault readable immediately. Dedicated print rules isolate the paper even when the app is dark and the judge tour is open.
- **Scoring precision.** An automated test caught a 37.5% weighted result rounding down. The calculator now accumulates exact units for supported half-marks and hint levels before rounding once.

## What's Next

1. Run the five-student pilot and prioritize the most frequent point of confusion. Publish the observed problems and retest each change.
2. Collect a separate teacher-labelled set spanning unfamiliar layouts, handwriting and diagram text. Compare local and provider-assisted results by subject, latency, cost and correction burden.
3. Test NCERT syllabus retrieval using vector indexing. Ask teachers to check both the suggested chapter and the prerequisite links before expanding coverage.
4. Pilot opt-in Supabase classroom sync with account isolation, teacher permissions, export and deletion controls. Keep the account-free workflow available.

## AI Usage Disclosure

OpenAI Codex assisted with implementation, example questions, tests and documentation. The project uses developer-authored evaluation labels and synthetic demonstration attempts. No AI-generated feedback is presented as a student quotation. The [ConstructEd 2026 event page](https://constructed-2026.devpost.com/) permits AI coding assistance and encourages disclosure.

### Student privacy by design

PaperVault intentionally runs the **Smart Offline Engine** for Classes 8–12. The student app sends no study material to third-party language models. PaperVault’s server handles English OCR, question sorting and paper generation. Grading runs in the browser. Browser dictation may use a speech service. Guests keep their vault locally, and signed-in students can sync their full workspace through Supabase.

The deterministic parser scored **100% on all five measures** across eleven labelled inputs, including 18 expected questions and two duplicates. That result describes the benchmark only. Separate processing routes allow for a future school-approved backend with age verification and privacy review.

## Submission materials

- [Project README and setup](../README.md)
- [Product screenshots](screenshots/README.md)
- [Printable 80-mark example](../output/pdf/Board-80M-Mathematics.pdf)
- [Technical architecture](ARCHITECTURE.md) and [prompt design](PROMPT_DESIGN.md)

Choose **Try 1-Click Judge Demo (Class 10 Sample)** for a separate Demo Student workspace. Personal guests can start with an empty vault, and signed-in students use their cloud profile. Vault hints never affect a new test’s independence score.

For the demo, show the [Socratic Coach](screenshots/coach.png), the [prerequisite graph](screenshots/knowledge-map.png) and the [parser results](screenshots/evaluation.png). The pilot remains pending.
