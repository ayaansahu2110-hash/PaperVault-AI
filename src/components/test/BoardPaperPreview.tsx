import { ChevronDown } from "lucide-react";
import { subjectStyle } from "@/lib/subjects";
import { useVault } from "../Shell";
import { useState, useRef, useEffect } from "react";
import { ArrowLeft, Printer, Play } from "lucide-react";
import {
  answerLine,
  printPaper,
  sections,
  printDefaults,
  printDate,
} from "@/lib/pdfExport";
import { total, withChoices } from "@/lib/paper";
import { MathText, Prompt } from "../ui/MathText";
import { SourceTags } from "../ui/SourceTags";
import { styleSummary } from "@/lib/paperStyle";
import { SharePaper } from "./SharePaper";
import type { Question, Paper } from "@/lib/types";
export function BoardPaperPreview({
  paper: original,
  choicePool = [],
  mixed = true,
  back,
  begin,
  student = false,
}: {
  paper: Paper;
  student?: boolean;
  back: () => void;
  begin: (paper: Paper) => void;
  choicePool?: Question[];
  mixed?: boolean;
}) {
  const { data } = useVault();
  const preview = useRef<HTMLDivElement>(null);
  useEffect(() => {
    preview.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  const [choices, setChoices] = useState(original.alternatives);
  const [enabled, toggle] = useState(!!original.alternatives);
  const [working, busy] = useState(false),
    [error, warn] = useState("");
  const paper = { ...original, alternatives: enabled ? choices : undefined };
  async function choose(checked: boolean) {
    warn("");
    if (!checked || choices) return toggle(checked);
    busy(true);
    try {
      const updated = await withChoices(original, choicePool, mixed);
      setChoices(updated.alternatives);
      toggle(true);
    } catch (e) {
      warn(e instanceof Error ? e.message : "Could not add internal choices.");
    } finally {
      busy(false);
    }
  }
  const [tags, showTags] = useState(false);
  const [key, include] = useState(!student);
  const [teacher, mode] = useState(!student);
  const [form, setForm] = useState(() => printDefaults(paper));
  function field(name: keyof typeof form) {
    return {
      value: form[name],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        setForm({ ...form, [name]: e.target.value }),
    };
  }
  const heading =
    "Class " +
    form.grade +
    " · " +
    (form.subject.trim() || paper.questions[0].subject);
  const validTime =
    Number.isInteger(Number(form.minutes)) && Number(form.minutes) > 0;
  const title = form.title.trim() || "Board Practice Paper";
  return (
    <div ref={preview} className="preview scroll-mt-24">
      <div className="screen-tools card p-5 space-y-4 mb-20">
        <div className="test-title">
          <button className="quiet" onClick={back}>
            <ArrowLeft size={16} />
            Back to builder
          </button>
          <button
            className="quiet"
            disabled={working}
            onClick={() => begin(paper)}
          >
            <Play size={16} />
            Start Interactive Test
          </button>
          <button
            className="btn"
            disabled={working || !validTime}
            onClick={printPaper}
          >
            <Printer />
            Print / Save as PDF
          </button>
        </div>
        {!working && <SharePaper key={String(enabled)} paper={paper} />}
        <div className="flex gap-2 flex-wrap">
          {["Student Exam Mode", "Teacher/Self-Study Mode"].map((name, i) => (
            <button
              key={name}
              className="pick flex-1"
              aria-pressed={teacher === !!i}
              onClick={() => {
                mode(!!i);
                include(!!i);
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <fieldset className="paper-fields">
          <legend>Print details</legend>
          <label>
            School Name
            <input maxLength={120} {...field("school")} />
          </label>
          <label>
            Exam Title
            <input maxLength={120} {...field("title")} />
          </label>
          <label>
            Class
            <span className="relative block min-w-0">
              <select
                className="type-select w-full min-w-[96px] whitespace-nowrap"
                {...field("grade")}
              >
                {[8, 9, 10, 11, 12].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
              <ChevronDown
                aria-hidden
                className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                size={16}
              />
            </span>
          </label>
          <label>
            Subject
            <input maxLength={80} {...field("subject")} />
          </label>
          <label>
            Time Allowed (min)
            <input required type="number" min={1} {...field("minutes")} />
          </label>
          <label>
            Date
            <input type="date" {...field("date")} />
          </label>
        </fieldset>
        {!validTime && (
          <p role="alert">Enter a positive whole number of minutes.</p>
        )}
        <label className="flex gap-2 items-center">
          <input
            type="checkbox"
            className="accent-primary"
            checked={enabled || working}
            disabled={working}
            onChange={(e) => void choose(e.target.checked)}
          />
          Internal Choice (OR)
        </label>
        <label className="flex gap-2 items-center">
          <input
            type="checkbox"
            checked={tags}
            onChange={(e) => showTags(e.target.checked)}
          />{" "}
          Show Source/PYQ Tags on Paper
        </label>
        {working && <p role="status">Preparing alternatives…</p>}
        {error && <p role="alert">{error}</p>}
        {teacher && (
          <label className="flex gap-2 items-center">
            <input
              className="accent-primary"
              type="checkbox"
              checked={key}
              onChange={(e) => include(e.target.checked)}
            />
            Include Answer Key &amp; Marking Scheme on Separate Page
          </label>
        )}
        <p className="text-muted text-xs">
          {paper.origin} · Select Save as PDF and A4 in the print dialog. Turn
          off browser headers and footers.
        </p>
      </div>
      <article
        className={
          paper.questions.length <= 18 ? "sheet compact-paper" : "sheet"
        }
      >
        {form.school.trim() && (
          <h2 className="text-center break-words">{form.school}</h2>
        )}
        <div className="folio">
          <span>{title}</span>
          <span>{printDate(form.date)}</span>
        </div>
        <h1
          className="subject-heading"
          style={subjectStyle(
            form.subject.trim() || paper.questions[0].subject,
            paper.subjectConfig ? [paper.subjectConfig] : data.subjects,
          )}
        >
          {heading}
        </h1>
        {paper.style && (
          <p className="style-summary text-center my-2">
            {styleSummary(paper.style)}
          </p>
        )}
        {tags && (
          <p className="style-summary text-center">
            Pattern and style tags describe practice material, not verified
            originals.
          </p>
        )}
        <div className="paper-line">
          <b>
            Time Allowed · {validTime ? form.minutes : paper.minutes} minutes
          </b>
          <b>Maximum Marks · {total(paper.questions)}</b>
        </div>
        <div className="instructions">
          <b>General Instructions</b>
          <ol>
            <li>
              Attempt all {paper.questions.length} questions. Marks are shown in
              brackets.
            </li>
            {paper.alternatives && (
              <li>For questions marked OR, attempt only one alternative.</li>
            )}
            <li>Choose one answer for each multiple-choice question.</li>
            <li>Show your working and include units wherever appropriate.</li>
          </ol>
        </div>
        {sections(paper).map((section) => (
          <section key={section.title}>
            <h2>
              {section.title}
              <small>{section.marks}</small>
            </h2>
            {section.questions.map(({ q, no }) => (
              <div className="print-item" key={no}>
                <b className="points">[{q.marks}]</b>
                <b className="qno">{no}.</b>
                <Prompt q={q} />
                {tags && <SourceTags q={q} />}
                {paper.alternatives?.[no - 1] && (
                  <>
                    <b className="block text-center my-2">— OR —</b>
                    <Prompt q={paper.alternatives[no - 1]} />
                    {tags && <SourceTags q={paper.alternatives[no - 1]} />}
                  </>
                )}
                {!!q.options?.length && (
                  <div className="print-options">
                    {q.options.map((option, k) => (
                      <p key={k}>
                        ({String.fromCharCode(65 + k)}){" "}
                        <MathText text={option} />
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>
        ))}
        <p className="end-paper">End of question paper</p>
      </article>
      {key && (
        <article className="sheet key-sheet">
          {form.school.trim() && (
            <h2 className="text-center break-words">{form.school}</h2>
          )}
          <div className="folio">
            <span>{title}</span>
            <span>
              {heading} {form.date && "· " + printDate(form.date)}
            </span>
          </div>
          <h1>Answer Key &amp; Marking Scheme</h1>
          <p>
            Accept equivalent correct methods and reasoning. Award up to{" "}
            {total(paper.questions)} marks.
          </p>
          {paper.questions.map((q, i) => (
            <div className="print-item" key={i}>
              <b className="points">[{q.marks}]</b>
              <b className="qno">{i + 1}.</b>
              <KeyItem q={q} />
              {paper.alternatives?.[i] && (
                <>
                  <b className="block text-center my-2">— OR —</b>
                  <KeyItem q={paper.alternatives[i]} />
                </>
              )}
            </div>
          ))}
        </article>
      )}
    </div>
  );
}

function KeyItem({ q }: { q: Question }) {
  return (
    <>
      <b>
        <MathText text={answerLine(q)} />
      </b>
      {q.explanation && q.explanation !== q.answer && (
        <p>
          <MathText text={q.explanation} />
        </p>
      )}
      <p>
        <em>
          <MathText text={q.markingRubric?.join(" · ") || ""} />
        </em>
      </p>
      <p>
        <b>{q.bloomLevel}</b> · Common mistake ·{" "}
        <MathText text={q.misconception} />
      </p>
    </>
  );
}
