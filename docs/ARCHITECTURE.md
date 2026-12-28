# PaperVault architecture

```text
                  Next.js App Router
                          |
           ThemeProvider + Workspace
             /        |       |       \
            /       /vault  /upload   /test
       Dashboard   Search     |       Practice
            |         |   /api/ingest    |
            +---------+-------+----------+
                          |
                   Vault context
                          |
                  Guest or account
                  /                 \
           localStorage         Supabase Auth
           + seed data           Postgres + RLS
```

## Data flow

1. The server and first client render use the same deterministic seed of 40 questions in five batches. A client effect then reads the versioned snapshot. Migration fills in learning fields on vault items, active exams and past attempts, preserving edits and deletions. New installations anchor relative times to the first visit.
2. Each question references a batch by ID. Counts and folders derive from question metadata. A batch may contain multiple subjects. Intake checks prompts, case passages, assertions and options against saved items and earlier candidates in the same batch. Repeats stay in review until the student explicitly adds a copy. A fully skipped upload creates no batch.
3. PDF.js extracts embedded text or renders scans. The intake endpoint applies Tesseract OCR and keyword rules. Dictation or manual transcription supplies editable text. Audio files stay in the browser.
4. If browser storage fails, a visible warning indicates in-memory mode. The app avoids overwriting an unreadable snapshot. Concurrent guest tabs are last-write-wins. The main, blank and demo workspaces have separate snapshots. Session storage remembers which workspace is open in this tab.

## Account sync and processing boundaries

When the public Supabase settings are present, the browser client listens for session changes. The PKCE callback exchanges an authorization code using the server cookie adapter. The guest UI stays available while the client fetches a consistent snapshot with read_workspace. A missing profile opens onboarding. On identity changes, React remounts the workspace, closes the old writer and clears in-memory private data. Guest migration is opt-in and excludes starter batches and synthetic history.

The security-invoker functions in supabase/schema.sql run under the authenticated role. Each table restricts reads and writes by auth.uid(). The writer coalesces active test edits and submits a versioned snapshot to save_workspace. The transaction checks the owner, locks per student, rejects stale revisions, upserts changed records and deletes removed rows. Failed writes remain in memory for retry. On conflict, export the working copy and reload before merging. New devices load the latest committed snapshot on sign-in.

The Smart Offline Engine uses no third-party LLM and accepts no model credentials. Legacy session keys are cleared. Paper generation and ingestion run on the app server. Image OCR is rate-limited. Signed-in accounts sync through Supabase.

## Evaluation and tour

The `/evaluation` client calls `runBenchmark` from `src/lib/benchmark.ts`. Each run starts with an empty in-memory list. Each fixture passes through `parseLocal`, `toQuestion` and the same `duplicateIds` function used by upload review. The measured interval ends before matching against independent labels. Matching consumes each stem at most once. Extras, missed labels and false flags remain visible. No worksheet, credential or benchmark row is sent to an API during this experiment.

The pilot form validates anonymous observations with Zod and keeps up to five entries in `papervault:pilot:v1`. This separate local key is excluded from the vault backup. The dashboard tour uses the shared layout to retain its active attempt across routes. The navigation panel occupies its own viewport row. Step five connects the report graph to the benchmark. Escape or Skip ends the tour and leaves any loaded demo history available for inspection.

## Practice and reports

The paper planner ranks saved questions by difficulty. Custom vault-only mark targets use a descending subset-sum search. Presets allocate exact section slots and send only unfilled slots to `POST /api/generate-paper`. Each slot contains class, chapter, subject, difficulty and marks. A one-mark slot may also request an assertion–reason pair. Mixed presets include all five question types. The server validates settings and creates parameterized local exercises.

The preview and runner share a paper snapshot. Browser print styles group each question with its options and start the key on a new A4 page. Saved items retain their marks, with four-mark cases in Section E. The full blueprint assigns 20, 10, 18, 20 and 12 marks to Sections A–E respectively. Alternative questions are indexed by the corresponding original item and never add to the total. Shared links use compressed, schema-validated paper snapshots so a new browser can reproduce a generated paper without the original vault.

`/test/run` persists one active attempt and its start time. Reloading recalculates the remaining time. Expired attempts submit when the runner is active or reopened. Submission moves the snapshot to history. Subsequent changes to vault entries leave previous answers intact.

`/results/[id]` derives the weighted score, full-credit accuracy and lost marks from that snapshot. A five-question revision paper reuses missed questions and adds variants or follow-up prompts when fewer than five questions were missed. Results and self-assessment are local practice tools. The dependency map and Bloom profile use the same full-credit accuracy metric. The independence score discounts per-question credit by the hint level recorded for that attempt alone. Earlier Vault study sessions are excluded. Earned credit is weighted at 100%, 75%, 50% or 25% for zero hints, one hint, two hints or a full reveal. Timed runs offer no hints or self-grading. The browser grades complete numeric and symbolic results, labelled dimensions, comparisons and selected concept phrases. The browser keeps the local score. The legacy grading route returns an offline status to old clients. Students can adjust marks in the report. Opening review hints updates separate counters.

## Subject data

`src/lib/subjects.ts` supplies the school catalog, name normalization, validation and workspace operations. The active list contains subject configurations with stable IDs, chapter suggestions, book titles and color tokens. Guest saves and portable exports include this list. The first server render uses the same seven defaults as the first client render.

The account provider writes the subject list with the same revision as questions and attempts. The PostgreSQL workspace functions store it in `profiles.subjects`. Both missing lists and older backup files resolve to defaults plus any subjects found in saved questions. A hidden school preset remains accessible through its populated vault folder. Renaming or removing a custom subject updates question references, including active exams, historical attempts and internal choices. Removal preserves the records in General.
