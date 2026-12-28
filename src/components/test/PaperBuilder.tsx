"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Calculator,
  Atom,
  FlaskConical,
  Dna,
  Play,
  Printer,
  Layers,
  ClipboardList,
} from "lucide-react";
import { BookOpen } from "lucide-react";
import {
  activeSubjects,
  lookup,
  subjectKey,
  subjectStyle,
  type SubjectConfig,
} from "@/lib/subjects";
import { WorkspaceSubjects } from "../ui/AddSubjectModal";
import { type Grade, type Paper } from "@/lib/types";
import {
  assemble,
  paperOptions,
  chaptersFor,
  makePaper,
  mixes,
  plan,
  prepare,
  total,
  type Settings,
} from "@/lib/paper";
import { StylePanel } from "./StylePanel";
import { useBooks } from "./useBooks";
import { styleSchema, styleSummary, tierNames } from "@/lib/paperStyle";

import { useVault } from "../Shell";
import { useExam } from "./useExam";
import { BoardPaperPreview } from "./BoardPaperPreview";
const steps = [
  "Class & subject",
  "Chapters",
  "Difficulty & size",
  "Question source",
];
const icons = new Map([
  ["Mathematics", Calculator],
  ["Physics", Atom],
  ["Chemistry", FlaskConical],
  ["Biology", Dna],
]);
export function PaperBuilder(props: { blueprintTour?: boolean }) {
  const { identity } = useVault();
  return <Builder key={identity.class_level + identity.board} {...props} />;
}
function Builder({ blueprintTour = false }: { blueprintTour?: boolean }) {
  const profile = useVault().identity;
  const grade = profile?.class_level ?? 10;
  const { data, restored } = useVault(),
    begin = useExam();
  const [step, go] = useState(blueprintTour ? 2 : 0),
    [preview, show] = useState(false),
    [busy, setBusy] = useState(false),
    [error, warn] = useState(""),
    [paper, cache] = useState<Paper>();
  const [draftSettings, configure] = useState<Settings>({
    grade,
    subject: "Mathematics",
    chapters: chaptersFor(grade, "Mathematics"),
    mix: "Medium",
    source: "mixed",
    board: profile?.board ?? "CBSE",
    target: 20,
    count: false,
    mixed: true,
    blueprint: true,
  });
  const [chapterInput, typeChapter] = useState(""),
    [extra, addChapters] = useState<string[]>([]);
  const list = activeSubjects(data);
  const config = lookup(draftSettings.subject, list) ?? list[0];
  const { books, remember, warning } = useBooks(
    config.name,
    draftSettings.grade,
  );
  const s: Settings = {
    ...draftSettings,
    subject: config.name,
    subjectConfig: config,
    chapters:
      config.name === draftSettings.subject
        ? draftSettings.chapters
        : chaptersFor(draftSettings.grade, config.name, config),
    bookPreferences: draftSettings.bookPreferences ?? books,
  };
  const style = paperOptions(s);
  const validStyle = styleSchema.safeParse(style).success;
  const bySubject = data.questions.filter(
    (q) => q.subject === s.subject && q.grade === s.grade,
  );
  const available = [
    ...new Set([
      ...bySubject.map((q) => q.chapter),
      ...chaptersFor(s.grade, s.subject, config),
      ...extra,
    ]),
  ];
  const pool = bySubject.filter((q) => s.chapters.includes(q.chapter)),
    picked = data.questions.filter((q) => q.selected);
  const draft = plan(s, pool);
  function update(part: Partial<Settings>, chosen?: SubjectConfig) {
    const next = {
      ...draftSettings,
      subject: s.subject,
      chapters: s.chapters,
      ...part,
    };
    if (part.grade || part.subject) {
      next.bookPreferences = undefined;
      const saved = data.questions.filter(
        (q) => q.subject === next.subject && q.grade === next.grade,
      );
      next.chapters = [
        ...new Set([
          ...saved.map((q) => q.chapter),
          ...chaptersFor(
            next.grade,
            next.subject,
            chosen ?? lookup(next.subject, list),
          ),
        ]),
      ];
      if (!saved.length) {
        next.source = "ai";
        next.mixed = true;
      } else if (step === 0) {
        next.source = "mixed";
        next.mixed = true;
      }
      typeChapter("");
      addChapters([]);
    }
    configure(next);
    warn("");
    cache(undefined);
  }
  async function build(print: boolean) {
    setBusy(true);
    warn("");
    try {
      const result = paper || (await assemble(s, pool));
      cache(result);
      if (print) show(true);
      else await begin(result);
    } catch (e) {
      warn(
        e instanceof Error
          ? e.message
          : "Could not build your paper. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (preview && paper)
    return (
      <BoardPaperPreview
        paper={paper}
        back={() => show(false)}
        begin={begin}
        choicePool={pool}
        mixed={s.mixed}
      />
    );
  return (
    <div className="max-w-[1110px] mx-auto space-y-6">
      <div className="test-title">
        <div>
          <h1>Smart paper builder</h1>
          <p>Build a practice test or print a board-style paper.</p>
        </div>
        <Link href="/results" className="quiet">
          Test history <ArrowRight size={16} />
        </Link>
      </div>
      {data.active && (
        <Link href="/test/run" className="card block p-4 text-[var(--accent)]">
          Resume {data.active.title} →
        </Link>
      )}
      {picked.length > 0 && (
        <button
          className="quiet"
          onClick={() =>
            begin(
              makePaper("Vault selection", picked.map(prepare), "Saved vault"),
            )
          }
        >
          Practice selected ({picked.length})
        </button>
      )}
      <div className="build-layout">
        <section data-tour="blueprint" className="card min-w-0">
          <div className="stepper">
            {steps.map((label, i) => (
              <button
                key={label}
                disabled={busy || i > step}
                aria-current={i === step ? "step" : undefined}
                onClick={() => go(i)}
              >
                <span>{i < step ? <Check size={15} /> : i + 1}</span>
                {label}
              </button>
            ))}
          </div>
          <fieldset className="build-body" disabled={busy || !restored}>
            {step === 0 && (
              <>
                <h2>What are you studying?</h2>
                <h3>Class</h3>
                <div className="flex gap-2">
                  {([8, 9, 10, 11, 12] as Grade[]).map((g) => (
                    <button
                      key={g}
                      className="pick flex-1 justify-center"
                      aria-pressed={s.grade === g}
                      onClick={() => update({ grade: g })}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <h3>Subject</h3>
                <div className="choice-grid">
                  {list.map(({ name: subject }) => {
                    const Icon = icons.get(subject) ?? BookOpen,
                      n = data.questions.filter(
                        (q) => q.subject === subject && q.grade === s.grade,
                      ).length;
                    return (
                      <button
                        key={subject}
                        className="pick"
                        style={subjectStyle(subject, list)}
                        onClick={() => update({ subject })}
                        aria-pressed={s.subject === subject}
                      >
                        <span className="symbol">
                          <Icon size={22} />
                        </span>
                        <span>
                          {subject}
                          <small>{n} saved</small>
                        </span>
                      </button>
                    );
                  })}
                  <WorkspaceSubjects
                    onPick={(rows, added) => {
                      const pick =
                        added ??
                        (!lookup(s.subject, rows) ? rows[0] : undefined);
                      if (pick) update({ subject: pick.name }, pick);
                    }}
                  />
                </div>
              </>
            )}
            {step === 1 && (
              <>
                <div className="test-title">
                  <h2>Choose chapters</h2>
                  <div className="flex flex-wrap gap-4">
                    {s.chapters.length > 0 && (
                      <button
                        type="button"
                        className="quiet"
                        onClick={() => update({ chapters: [] })}
                      >
                        Clear all
                      </button>
                    )}
                    {s.chapters.length < available.length && (
                      <button
                        type="button"
                        className="quiet"
                        onClick={() => update({ chapters: available })}
                      >
                        Select all
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-muted">
                  Choose one or more folders. Empty chapters require generation.
                </p>
                {!bySubject.length && (
                  <p className="text-sm text-muted">
                    No saved questions yet. Use Board Paper Generator in Step 4
                    to start with a new chapter. Offline practice uses
                    self-contained examples.
                  </p>
                )}
                <form
                  className="chapter-input flex gap-2 items-end"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const typed = chapterInput.trim();
                    if (!typed) return;
                    const name =
                      available.find(
                        (c) => subjectKey(c) === subjectKey(typed),
                      ) ?? typed;
                    if (!available.includes(name))
                      addChapters([...extra, name]);
                    update({
                      chapters: [...new Set([...s.chapters, name])],
                      ...(!bySubject.length
                        ? { source: "ai", mixed: true }
                        : {}),
                    });
                    typeChapter("");
                  }}
                >
                  <label className="min-w-0 flex-1">
                    Custom chapter
                    <input
                      maxLength={160}
                      value={chapterInput}
                      onChange={(e) => typeChapter(e.target.value)}
                      placeholder="Enter a chapter name"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={!chapterInput.trim()}
                    className="quiet"
                  >
                    Add chapter
                  </button>
                </form>
                {available.map((c) => (
                  <label key={c} className="pick cursor-pointer">
                    <input
                      className="accent-primary size-4"
                      type="checkbox"
                      checked={s.chapters.includes(c)}
                      onChange={(e) =>
                        update({
                          chapters: e.target.checked
                            ? [...s.chapters, c]
                            : s.chapters.filter((x) => x !== c),
                        })
                      }
                    />
                    {c}
                    <small className="ml-auto">
                      {bySubject.filter((q) => q.chapter === c).length} saved
                    </small>
                  </label>
                ))}
              </>
            )}
            {step === 2 && (
              <>
                <h2>Set the difficulty and length</h2>
                <h3>Blueprint presets</h3>
                <div className="grid gap-2">
                  {[
                    "Quick 20M Diagnostic Drill · 30 mins",
                    "Half-Yearly 40M Standard Paper · 90 mins",
                    "Full Board-Style 80M Exam · 3 hrs · A–E with case studies",
                  ].map((name, i) => (
                    <button
                      key={name}
                      className="pick"
                      aria-pressed={
                        !!s.blueprint &&
                        !s.count &&
                        s.target === [20, 40, 80][i]
                      }
                      onClick={() =>
                        update({
                          target: [20, 40, 80][i],
                          blueprint: true,
                          count: false,
                        })
                      }
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <label className="flex gap-2 items-center">
                  <input
                    type="checkbox"
                    checked={!!s.choice}
                    onChange={(e) => update({ choice: e.target.checked })}
                  />
                  Internal choice · OR questions in Sections C &amp; D
                </label>
                {blueprintTour && (
                  <>
                    <button className="btn" onClick={() => build(true)}>
                      {busy ? "Preparing preview…" : "Preview board paper"}
                    </button>
                    {error && <p role="alert">{error}</p>}
                  </>
                )}
                <h3>Difficulty tier</h3>
                <div className="choice-grid">
                  {mixes.map((mix, i) => (
                    <button
                      key={mix}
                      className="pick"
                      aria-pressed={s.mix === mix}
                      onClick={() => update({ mix })}
                    >
                      <span>
                        {tierNames[mix]}
                        <small>
                          {
                            [
                              "Recall and direct substitution · Remember / Understand",
                              "Two-step applications and board reasoning · Understand / Apply",
                              "Combine multiple concepts and uncover traps · Apply / Analyze",
                              "Proofs, parameters and inverse problems · Analyze / Evaluate",
                            ][i]
                          }
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
                <h3>Target total marks</h3>
                <div className="flex flex-wrap gap-2">
                  {[20, 40, 80].map((target) => (
                    <button
                      key={target}
                      className="pick justify-center flex-1"
                      aria-pressed={!s.count && target === s.target}
                      onClick={() =>
                        update({ target, count: false, blueprint: true })
                      }
                    >
                      {target}
                    </button>
                  ))}
                  <button
                    className="pick"
                    aria-pressed={s.count}
                    onClick={() =>
                      update({
                        count: true,
                        target: Math.min(pool.length || 5, 80),
                      })
                    }
                  >
                    Custom question count
                  </button>
                </div>
                {s.count && (
                  <label>
                    Questions (1–80){" "}
                    <input
                      type="number"
                      min="1"
                      max="80"
                      value={s.target || ""}
                      onChange={(e) =>
                        update({ target: Number(e.target.value) })
                      }
                    />
                  </label>
                )}
              </>
            )}
            {step === 3 && (
              <>
                <StylePanel
                  settings={s}
                  style={style}
                  update={update}
                  remember={remember}
                />
                {warning && <p role="status">{warning}</p>}
                {!validStyle && style.pyqConfig.paperTypes.length > 0 && (
                  <p role="alert">
                    Enter a distinct custom title without angle brackets or
                    control characters.
                  </p>
                )}
                {draft.error ? (
                  <p role="alert">{draft.error}</p>
                ) : (
                  <p className="text-muted">
                    {draft.saved.length} saved · {draft.slots.length} to
                    generate.{" "}
                    {style.source === "vault"
                      ? "Saved questions keep their original difficulty. Closest matches come first."
                      : "Generated items follow the selected tier."}
                  </p>
                )}
                {draft.error && pool.length > 0 && (
                  <button
                    className="quiet"
                    onClick={() =>
                      update({ count: true, target: Math.min(pool.length, 80) })
                    }
                  >
                    Use {Math.min(pool.length, 80)} saved questions instead
                  </button>
                )}
                {error && (
                  <p role="alert" className="text-hard">
                    {error}
                  </p>
                )}
                {busy && (
                  <p
                    role="status"
                    className="text-muted motion-safe:animate-pulse"
                  >
                    Preparing questions and checking marks…
                  </p>
                )}
                <button
                  className="btn"
                  disabled={!!draft.error || !validStyle}
                  onClick={() => build(false)}
                >
                  <Play />
                  {busy ? "Preparing paper…" : "Start Interactive Test"}
                </button>
                <button
                  className="quiet justify-center"
                  disabled={!!draft.error || !validStyle}
                  onClick={() => build(true)}
                >
                  <Printer size={18} />
                  Preview &amp; Download Board Paper (PDF)
                </button>
              </>
            )}
            {step === 1 && !s.chapters.length && (
              <p id="chapter-error" role="alert">
                Select at least one chapter to continue.
              </p>
            )}
            {step === 2 &&
              (!Number.isInteger(s.target) ||
                s.target < 1 ||
                s.target > 80) && (
                <p role="alert">Enter a whole number from 1 to 80.</p>
              )}
            <div className="flex items-center border-t pt-5 mt-3 gap-3">
              {step > 0 && (
                <button className="quiet" onClick={() => go(step - 1)}>
                  <ArrowLeft size={16} />
                  Back
                </button>
              )}
              <span className="text-muted text-xs ml-auto">
                Step {step + 1} of 4
              </span>
              {step < 3 && (
                <button
                  type="button"
                  className="btn"
                  aria-describedby={
                    step === 1 && !s.chapters.length
                      ? "chapter-error"
                      : undefined
                  }
                  disabled={
                    (step === 1 && !s.chapters.length) ||
                    (step === 2 &&
                      (s.target < 1 ||
                        s.target > 80 ||
                        !Number.isInteger(s.target)))
                  }
                  onClick={() => go(step + 1)}
                >
                  Continue <ArrowRight />
                </button>
              )}
            </div>
          </fieldset>
        </section>
        <section className="card overflow-hidden">
          <div className="plan-cover">
            <ClipboardList size={32} />
            <h2>{s.subject}</h2>
            <p>
              Class {s.grade} · {tierNames[style.difficultyTier]}
            </p>
          </div>
          <div className="p-5 space-y-5">
            <h3>Paper summary</h3>
            <p className="style-summary">{styleSummary(style)}</p>
            {[
              ["Chapters", s.chapters.length],
              ["Saved questions", pool.length],
              ["Target", s.target + (s.count ? " questions" : " marks")],
              [
                "Time allowed",
                draft.error
                  ? "—"
                  : s.blueprint && !s.count
                    ? (s.target === 20 ? 30 : s.target === 40 ? 90 : 180) +
                      " min"
                    : Math.ceil(
                        (total(draft.saved) +
                          draft.slots.reduce((n, x) => n + x.marks, 0)) *
                          2.25,
                      ) + " min",
              ],
            ].map(([label, v]) => (
              <div key={label} className="flex justify-between text-muted">
                <span>{label}</span>
                <b className="text-[var(--ink)]">{v}</b>
              </div>
            ))}
            <div className="flex gap-2 items-center border-t pt-4 text-xs text-muted">
              <Layers size={16} />
              {draft.error
                ? "Adjust your selection"
                : `${draft.saved.length} saved · ${draft.slots.length} to generate`}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
