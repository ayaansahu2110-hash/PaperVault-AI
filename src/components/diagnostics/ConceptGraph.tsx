"use client";
import { subjectStyle } from "@/lib/subjects";
import { useVault } from "../Shell";
import { useRef, useState } from "react";
import type { Question, Attempt } from "@/lib/types";
import { targeted } from "@/lib/targeted";
import { revisionPaper } from "@/lib/paper";
import { useExam } from "../test/useExam";
import { MathText } from "../ui/MathText";
import { tone } from "./Profile";
const unique = (s: string[]) => [...new Set(s)];
type NodeInfo = {
  label: string;
  depth: number;
  items: Question[];
  missed: Question[];
  accuracy: number | null;
  errors: string[];
};
export function ConceptGraph({
  questions,
  attempts,
}: {
  questions: Question[];
  attempts: Attempt[];
}) {
  const { data } = useVault();
  const [subject, setSubject] = useState(""),
    [chapter, setChapter] = useState(""),
    [selected, inspect] = useState<NodeInfo>();
  const drawer = useRef<HTMLDialogElement>(null),
    begin = useExam();
  if (!questions.length && !attempts.some((a) => a.questions.length))
    return <p className="card p-5">Add questions to see dependencies.</p>;
  const bank = [
    ...new Map(
      [...questions, ...attempts.flatMap((a) => a.questions)].map((q) => [
        JSON.stringify([q.subject, q.chapter, q.concept, q.id]),
        q,
      ]),
    ).values(),
  ];
  const subjects = unique(bank.map((q) => q.subject)),
    active = subjects.includes(subject) ? subject : subjects[0];
  const pool = bank.filter((q) => q.subject === active);
  const chapters = unique(pool.map((q) => q.chapter)),
    branch = chapters.includes(chapter) ? chapter : chapters[0];
  const group = pool.filter((q) => q.chapter === branch);
  const observations = attempts
    .flatMap((a) =>
      a.questions.map((q, i) => ({ q, miss: a.scores[i] < q.marks })),
    )
    .filter((o) => o.q.subject === active);
  function node(label: string, depth: number, items: Question[]): NodeInfo {
    // Only direct assessments count. An error upstream is not proof of a missing prerequisite.
    const tested = observations.filter(
      ({ q }) =>
        depth === 0 ||
        (depth === 3
          ? q.concept === label
          : q.chapter === branch && (depth === 1 || q.concept === label)),
    );
    const misses = tested.filter((o) => o.miss);
    return {
      label,
      depth,
      items,
      accuracy: tested.length
        ? Math.floor((100 * (tested.length - misses.length)) / tested.length)
        : null,
      missed: misses.map(({ q }) => q),
      errors: unique(misses.map((o) => o.q.misconception).filter(Boolean)),
    };
  }
  const concepts = unique(group.map((q) => q.concept)).map((c) =>
    node(
      c,
      2,
      group.filter((q) => q.concept === c),
    ),
  );
  const prerequisites = unique(
    group.flatMap((q) => q.prerequisiteConcepts),
  ).map((c) => {
    const direct = pool.filter((q) => q.concept === c);
    return node(
      c,
      3,
      direct.length
        ? direct
        : group.filter((q) => q.prerequisiteConcepts.includes(c)),
    );
  });
  const columns = [
    [node(active, 0, pool)],
    [node(branch, 1, group)],
    concepts,
    prerequisites,
  ];
  const height = 82 * Math.max(2, concepts.length, prerequisites.length);
  const y = (d: number, i: number) => ((i + 0.5) * height) / columns[d].length;
  function practice(n: NodeInfo) {
    // Give missed items priority even when the vault contains many untested questions.
    const paper = revisionPaper(n.missed.length ? n.missed : n.items, n.label);
    const focused =
      n.depth === 3 && !n.items.some((q) => q.concept === n.label)
        ? targeted(n.label, n.items[0])
        : undefined;
    drawer.current?.close();
    void begin({
      ...paper,
      title: "Targeted practice · " + n.label,
      origin: "Knowledge map",
      questions: focused ?? paper.questions.slice(0, 3),
      minutes: 10,
    });
  }
  return (
    <section
      style={subjectStyle(active, data.subjects)}
      data-tour="graph"
      className="card p-4 sm:p-6 space-y-4 min-w-0"
    >
      <div className="test-title">
        <h2>Knowledge Map</h2>
        <div className="flex flex-wrap gap-2 min-w-0">
          <select
            aria-label="Map subject"
            value={active}
            onChange={(e) => {
              setSubject(e.target.value);
              setChapter("");
            }}
          >
            {subjects.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="Map chapter"
            value={branch}
            onChange={(e) => setChapter(e.target.value)}
          >
            {chapters.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-muted">
        {["Mastered", "Developing", "Gap detected", "Untested"].map((t, i) => (
          <span key={t}>
            <i
              className="inline-block size-2 mr-1 rounded-full"
              style={{ background: tone([80, 50, 0, null][i]) }}
            />
            {t}
          </span>
        ))}
      </div>
      <span className="text-muted text-xs sm:hidden">Swipe to pan →</span>
      <div className="overflow-auto max-h-[500px]">
        <svg
          viewBox={"0 0 800 " + (height + 30)}
          className="w-full min-w-[690px]"
          aria-label="Concept dependencies"
        >
          {columns.map((col, d) => (
            <g key={d} transform={"translate(" + d * 204 + ",0)"}>
              <text
                x={94}
                y={17}
                textAnchor="middle"
                fill="var(--muted)"
                fontSize={13}
              >
                {["Subject", "Chapter", "Tested concepts", "Prerequisites"][d]}
              </text>
              {col.map((n, i) => (
                <g
                  key={n.label}
                  transform={"translate(0," + (30 + y(d, i)) + ")"}
                >
                  {columns[d + 1]?.map((next, j) =>
                    d === 2 &&
                    !n.items.some((q) =>
                      q.prerequisiteConcepts.includes(next.label),
                    ) ? null : (
                      <path
                        key={j}
                        d={
                          "M184 0 C197 0 191 " +
                          (y(d + 1, j) - y(d, i)) +
                          " 204 " +
                          (y(d + 1, j) - y(d, i))
                        }
                        stroke="var(--subject-color)"
                        opacity=".6"
                        fill="none"
                      />
                    ),
                  )}
                  <foreignObject x={0} y={-36} width={186} height={72}>
                    <button
                      type="button"
                      aria-label={[
                        ["Subject", "Chapter", "Concept", "Prerequisite"][d],
                        n.label,
                        n.accuracy === null
                          ? "Untested"
                          : n.accuracy + "% accuracy",
                        "Open details",
                      ].join(", ")}
                      className="w-full h-full rounded-xl bg-canvas text-sm border-2 leading-tight p-1 break-words overflow-auto"
                      style={{
                        borderColor: tone(n.accuracy),
                        boxShadow: "inset 4px 0 var(--subject-color)",
                      }}
                      onClick={() => {
                        inspect(n);
                        drawer.current?.showModal();
                      }}
                    >
                      {n.label}
                      <strong className="block text-xs mt-1">
                        {n.accuracy === null ? "Untested" : n.accuracy + "%"}
                      </strong>
                    </button>
                  </foreignObject>
                </g>
              ))}
            </g>
          ))}
        </svg>
      </div>
      <p className="text-xs text-muted">
        Select a node for practice. Only direct assessments count toward
        accuracy. Swipe to explore connections.
      </p>
      <dialog className="pv-dialog inspector" ref={drawer}>
        {selected && (
          <div className="space-y-5">
            <button className="quiet" onClick={() => drawer.current?.close()}>
              Close
            </button>
            <h2>{selected.label}</h2>
            <b>
              Accuracy ·{" "}
              {selected.accuracy === null
                ? "Untested"
                : selected.accuracy + "%"}
            </b>
            <h3>Common misconceptions</h3>
            {selected.errors.length ? (
              selected.errors.map((e) => (
                <p key={e}>
                  <MathText text={e} />
                </p>
              ))
            ) : (
              <p>No mistakes recorded here.</p>
            )}
            <h3>Linked prerequisites</h3>
            <p>
              {unique(selected.items.flatMap((q) => q.prerequisiteConcepts))
                .filter((c) => c !== selected.label)
                .join(" · ") || "No earlier links recorded."}
            </p>
            {selected.depth === 3 &&
              !selected.items.some((q) => q.concept === selected.label) && (
                <p>
                  Practice revisits this skill in the context of{" "}
                  {selected.items[0].concept}.
                </p>
              )}
            <p className="text-sm text-muted">3 questions · 10 minutes</p>
            <button className="btn" onClick={() => practice(selected)}>
              Practice Targeted Questions
            </button>
          </div>
        )}
      </dialog>
    </section>
  );
}
