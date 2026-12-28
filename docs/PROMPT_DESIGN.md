# PaperVault learning engine

PaperVault intentionally runs the **Smart Offline Engine** for Classes 8–12. The student app sends no study material to third-party language models. PaperVault’s server handles English OCR, question sorting and paper generation. Grading runs in the browser. Browser dictation may use a speech service. Guests keep their vault locally, and signed-in students can sync their full workspace through Supabase.

The deterministic parser scored **100% on all five measures** across eleven labelled inputs, including 18 expected questions and two duplicates. That result describes the benchmark only. Separate processing routes allow for a future school-approved backend with age verification and privacy review.

## Intake

The rule-based parser in `src/lib/ai.ts` splits numbered lists, chat messages and question blocks. It keeps multi-line options and assertion–reason pairs together, normalizes selected typos and infers subject, chapter, marks, type and difficulty. The review step preserves uncertainty when an answer cannot be verified. Duplicate detection uses normalized question text.

## Paper generation

The planner fills slots by marks, chapter and tier. Local templates derive questions and keys from the same parameters. Strict PYQ mode reproduces exam patterns with original exercises. Reference selections steer style. These tags do not establish historical provenance.

## Future integrations

`src/lib/generationPrompt.ts` documents the educational constraints for a possible reviewed integration. Tests exercise those constraints without a model. The release has no external model transport. A future backend would require school approval, age checks and privacy review before deployment.
