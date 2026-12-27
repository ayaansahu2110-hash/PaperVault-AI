import { useEffect, useRef, useState, useEffectEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Flag, Timer, ArrowRight, ArrowLeft, Layers } from "lucide-react";
import type { Exam } from "@/lib/types";
import { clock } from "@/lib/paper";

import { MathText, Prompt } from "@/components/ui/MathText";
import { finish } from "@/lib/grading";
import { useVault } from "../Shell";
import { kindOf } from "@/lib/questions";
export function TestRunner({ exam }: { exam: Exam }) {
  const { data, save } = useVault(),
    router = useRouter();
  const submitted = useRef(false),
    confirm = useRef<HTMLDialogElement>(null);
  const [grading, busy] = useState(false);
  const deadline = exam.started + exam.minutes * 60000;
  const [remaining, tick] = useState(() =>
    Math.max(0, Math.ceil((deadline - Date.now()) / 1000)),
  );
  const { current: i, questions, answers, flags, visited } = exam;
  const q = questions[i],
    answer = answers[i] || "",
    flagged = flags.includes(i),
    count = Object.values(answers).filter((v) => v.trim()).length;
  function patch(change: Partial<Exam>) {
    if (!submitted.current && remaining > 0)
      void save({ ...data, active: { ...exam, ...change } });
  }
  function move(n: number) {
    patch({
      current: n,
      visited: visited.includes(n) ? visited : [...visited, n],
    });
    window.scrollTo(0, 0);
  }
  function respond(value: string) {
    patch({ answers: { ...answers, [i]: value } });
  }
  async function submit() {
    if (submitted.current) return;
    submitted.current = true;
    confirm.current?.close();
    busy(true);
    // Ignore any self-awarded marks from older, resumed exam snapshots.
    const result = {
      ...finish({ ...exam, self: {} }),
      gradingMode: "Offline" as const,
    };
    await save({
      ...data,
      active: undefined,
      attempts: [result, ...(data.attempts || [])],
    });
    router.replace("/results/" + exam.id);
  }
  function requestSubmit() {
    if (count < questions.length || flags.length) confirm.current?.showModal();
    else void submit();
  }
  // Wall-clock deadlines survive background throttling and page reloads.
  const check = useEffectEvent(() => {
    const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    tick(seconds);
    if (!seconds) void submit();
  });
  useEffect(() => {
    const id = setInterval(check, 500);
    return () => clearInterval(id);
  }, []);
  if (grading)
    return (
      <section role="status" className="card p-6">
        Checking your answers against the marking rubric…
      </section>
    );
  return (
    <div className="max-w-[1100px] mx-auto space-y-6">
      <dialog
        className="card decision"
        ref={confirm}
        aria-labelledby="submit-message"
      >
        <p id="submit-message">
          You have {questions.length - count} unanswered / {flags.length}{" "}
          flagged questions. Submit anyway?
        </p>
        <form method="dialog">
          <button className="quiet">Cancel</button>
          <button type="button" className="btn" onClick={submit}>
            Confirm
          </button>
        </form>
      </dialog>
      <div className="test-title">
        <Link href="/test" className="quiet" title="The timer keeps running">
          <Layers size={20} />
          Save &amp; exit
        </Link>
        <b className="hidden sm:block">{exam.title}</b>
        <strong
          className={
            "inline-flex items-center gap-2 text-lg font-mono " +
            (remaining < 61 ? "text-hard" : "")
          }
        >
          <Timer size={20} />
          {clock(remaining)}
        </strong>
      </div>
      <button
        className="quiet min-[821px]:hidden"
        onClick={() => document.getElementById("palette")?.focus()}
      >
        Question palette · {count}/{questions.length} ↓
      </button>
      <div className="meter">
        <i style={{ width: (100 * count) / questions.length + "%" }} />
      </div>
      <div className="build-layout">
        <section className="card p-5 sm:p-8 min-w-0">
          <div className="test-title">
            <span className="text-muted">
              Question {i + 1} of {questions.length} · {kindOf(q)} · {q.marks}m
            </span>
            <button
              className="quiet"
              aria-pressed={flagged}
              onClick={() =>
                patch({
                  flags: flagged ? flags.filter((n) => n !== i) : [...flags, i],
                })
              }
            >
              <Flag size={17} fill={flagged ? "#F59E0B" : "none"} />
              {flagged ? "Flagged" : "Flag"}
            </button>
          </div>
          <h2 className="my-7 whitespace-pre-wrap break-words">
            <Prompt q={q} />
          </h2>
          {exam.alternatives?.[i] && (
            <div className="mb-4">
              <b>— OR —</b>
              <p className="my-3">
                <Prompt q={exam.alternatives[i]} />
              </p>
              <button
                className="quiet"
                disabled={!!answer}
                onClick={() => {
                  const alt = exam.alternatives![i];
                  patch({
                    questions: questions.map((x, j) => (i === j ? alt : x)),
                    alternatives: { ...exam.alternatives, [i]: q },
                    hints: {
                      ...exam.hints,
                      [i]: Math.max(
                        exam.hints?.[i] ?? 0,
                        data.studyHints?.[alt.id] ?? 0,
                      ),
                    },
                  });
                }}
              >
                {answer ? "Clear answer to switch" : "Answer the alternative"}
              </button>
            </div>
          )}
          {q.options?.length ? (
            <div className="space-y-3">
              {q.options.map((o, k) => (
                <label className="pick cursor-pointer" key={k}>
                  <input
                    type="radio"
                    name="answer"
                    checked={answer === o}
                    onChange={() => respond(o)}
                  />
                  {String.fromCharCode(65 + k)}. <MathText text={o} />
                </label>
              ))}
            </div>
          ) : (
            <>
              <textarea
                className="w-full"
                rows={8}
                aria-label="Your answer"
                value={answer}
                onChange={(e) => respond(e.target.value)}
                placeholder="Write your answer and working here…"
              />
              <p className="text-xs text-muted mt-2">
                Include units and all requested values. Review your working and
                adjust partial credit after submission.
              </p>
            </>
          )}
          <div className="flex gap-3 justify-between border-t mt-7 pt-5">
            <button className="quiet" disabled={!i} onClick={() => move(i - 1)}>
              <ArrowLeft size={16} />
              Previous
            </button>
            {i + 1 < questions.length ? (
              <button className="btn" onClick={() => move(i + 1)}>
                Next <ArrowRight />
              </button>
            ) : (
              <button className="btn" onClick={requestSubmit}>
                Submit Test
              </button>
            )}
          </div>
        </section>
        <section className="card p-5 space-y-5">
          <h3 id="palette" tabIndex={-1}>
            Question palette
          </h3>
          <p className="text-muted text-xs">
            {count} of {questions.length} answered · {flags.length} flagged
          </p>
          <div className="palette">
            {questions.map((question, n) => (
              <button
                key={question.id + "-" + n}
                aria-label={"Question " + (n + 1)}
                className={
                  (answers[n]?.trim()
                    ? "done"
                    : visited.includes(n)
                      ? "seen"
                      : "") + (flags.includes(n) ? " marked" : "")
                }
                aria-current={n === i ? "step" : undefined}
                onClick={() => move(n)}
              >
                {n + 1}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-muted">
            <span>🟢 Answered</span>
            <span>🟠 Flagged</span>
            <span>○ Unvisited</span>
          </div>
          {questions.length > i + 1 && (
            <button className="btn w-full" onClick={requestSubmit}>
              Submit Test
            </button>
          )}
          <p className="text-xs text-muted">
            Unanswered items earn zero. The timer continues if you leave.
            Answers are graded in your browser after submission.
          </p>
        </section>
      </div>
    </div>
  );
}
