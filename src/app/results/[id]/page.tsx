"use client";
import { subjectStyle } from "@/lib/subjects";
import { SnapshotSkeleton } from "@/components/ui/SnapshotSkeleton";
import Link from "next/link";
import { useParams } from "next/navigation";
import { RotateCcw, Timer, Target, Lightbulb } from "lucide-react";
import { useVault } from "@/components/Shell";
import { Button } from "@/components/ui";
import { useExam } from "@/components/test/useExam";
import { clock, levels, revision, total } from "@/lib/paper";
import { SocraticCoach } from "@/components/test/SocraticCoach";
import { SourceTags } from "@/components/ui/SourceTags";
import { MathText, Prompt } from "@/components/ui/MathText";
import { ConceptGraph } from "@/components/diagnostics/ConceptGraph";
import { Profile, Independence } from "@/components/diagnostics/Profile";
import { earned } from "@/lib/grading";
export default function Report() {
  const { id } = useParams(),
    { restored, data, save } = useVault(),
    begin = useExam();
  if (!restored) return <SnapshotSkeleton />;
  const attempt = data.attempts?.find((a) => a.id === id);
  if (!attempt)
    return (
      <div className="space-y-4">
        <h2>Attempt unavailable on this device</h2>
        <Button href="/results">Test history</Button>
      </div>
    );
  const a = attempt,
    qs = a.questions,
    marks = total(qs),
    score = earned(a),
    percent = Math.round((100 * score) / marks);
  const rows = qs.map((q, i) => ({ q, i, points: a.scores[i] }));
  const lost = rows.filter((x) => x.points < x.q.marks);
  const groups = new Map<string, typeof rows>();
  for (const row of lost) {
    const key = row.q.subject + " / " + row.q.chapter + " / " + row.q.topic;
    groups.set(key, [...(groups.get(key) || []), row]);
  }
  function reviseScore(i: number, value: number) {
    const updated = {
      ...a,
      self: { ...a.self, [i]: value },
      scores: a.scores.map((s, j) => (j === i ? value : s)),
    };
    void save({
      ...data,
      attempts: data.attempts?.map((t) => (t.id === id ? updated : t)),
    });
  }
  return (
    <div className="max-w-[1040px] mx-auto space-y-6">
      <div className="test-title">
        <div>
          <h1>Test results</h1>
          <p>
            {a.title} · {a.origin}
          </p>
        </div>
        <Link className="quiet" href="/results">
          Test history →
        </Link>
      </div>
      <section
        className="card report-summary"
        style={subjectStyle(
          qs[0].subject,
          a.subjectConfig ? [a.subjectConfig] : data.subjects,
        )}
      >
        <div
          className="score-ring"
          style={{
            background:
              "conic-gradient(var(--subject-color) " +
              percent +
              "%, var(--line) 0)",
          }}
        >
          <div>
            <strong>{percent}%</strong>
            <small>
              {score} / {marks} marks
            </small>
          </div>
        </div>
        <div className="space-y-3">
          <h3>Performance</h3>
          <p className="flex items-center gap-2">
            <Target size={17} /> Accuracy{" "}
            <b>{Math.round((100 * (qs.length - lost.length)) / qs.length)}%</b>
          </p>
          <p className="flex items-center gap-2">
            <Timer size={17} /> Time taken <b>{clock(a.elapsed)}</b>
          </p>
          <p className="text-muted text-xs">
            {qs.length - lost.length} of {qs.length} fully correct
          </p>
        </div>
        <div className="space-y-3">
          <h3>Marks by difficulty</h3>
          {levels.map((d) => {
            const set = rows.filter((x) => x.q.difficulty === d),
              possible = total(set.map((x) => x.q)),
              got = set.reduce((n, x) => n + x.points, 0);
            return (
              <div key={d} className={"flex items-center gap-3 text-xs " + d}>
                <span className="w-14">{d}</span>
                <div
                  className="meter flex-1"
                  style={{
                    borderInlineStart: "3px solid var(--subject-color)",
                  }}
                >
                  <i
                    style={{
                      background: "var(--tone)",
                      width: (100 * got) / (possible || 1) + "%",
                    }}
                  />
                </div>
                <span className="font-mono">
                  {got}/{possible}
                </span>
              </div>
            );
          })}
        </div>
      </section>
      <section className="card p-5 sm:p-7 space-y-5">
        <div className="test-title">
          <div>
            <h2>Weak concepts</h2>
            <p>
              {lost.length
                ? marks -
                  score +
                  " marks to recover across " +
                  groups.size +
                  " topics"
                : "Full marks. No weak concepts flagged."}
            </p>
          </div>
          {lost.length > 0 && (
            <button className="btn" onClick={() => begin(revision(a))}>
              <RotateCcw />
              Generate Revision Mini-Test
            </button>
          )}
        </div>
        {[...groups].map(([key, items]) => (
          <div className="border-t pt-4 space-y-3 break-words" key={key}>
            <h3>{key}</h3>
            {items.map(({ q, i, points }) => (
              <div key={i}>
                <p>
                  <b className="text-hard">
                    Q{i + 1} · −{q.marks - points}m
                  </b>{" "}
                  <Prompt q={q} />
                  <SourceTags q={q} />
                </p>
                <div className="hint">
                  <Lightbulb size={17} />
                  <span>
                    <MathText
                      text={
                        q.misconception ||
                        "No saved misconception hint. Review the solution below."
                      }
                    />
                  </span>
                </div>
              </div>
            ))}
          </div>
        ))}
      </section>
      <Independence a={a} />
      <Profile attempts={[a]} />
      <ConceptGraph questions={qs} attempts={[a]} />
      <h2>Answer review</h2>
      {a.gradingMode && (
        <p className="text-sm">Written grading · {a.gradingMode}</p>
      )}
      <p className="text-muted">
        Automatic scoring checks complete numeric results, units and common
        answer formats. Review equivalent wording and award partial credit using
        the marking scheme.
      </p>
      {rows.map(({ q, i, points }) => (
        <details className="card p-5 break-words" key={i}>
          <summary>
            <b>
              Q{i + 1} · {points}/{q.marks}{" "}
              {a.self[i] !== undefined ? "· Self-assessed" : ""}
            </b>{" "}
            <Prompt q={q} />
            <SourceTags q={q} />
          </summary>
          <div className="mt-4 space-y-3">
            <p>
              Your answer · <MathText text={a.answers[i] || "Unanswered"} />
            </p>
            <SocraticCoach
              q={q}
              track={(n) =>
                save({
                  ...data,
                  attempts: data.attempts?.map((t) =>
                    t.id === id
                      ? {
                          ...t,
                          reviewHints: {
                            ...t.reviewHints,
                            [i]: Math.max(n, t.reviewHints?.[i] ?? 0),
                          },
                        }
                      : t,
                  ),
                })
              }
            />
            {a.answers[i]?.trim() && (!q.options?.length || !q.answer) && (
              <label>
                Self-assessed marks{" "}
                <select
                  value={points}
                  onChange={(e) => reviseScore(i, Number(e.target.value))}
                >
                  {Array.from({ length: q.marks * 2 + 1 }, (_, k) => (
                    <option key={k}>{k / 2}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </details>
      ))}
      <Button href="/test">Take another test</Button>
    </div>
  );
}
