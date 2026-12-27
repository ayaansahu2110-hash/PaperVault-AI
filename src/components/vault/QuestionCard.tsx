import { subjectStyle } from "@/lib/subjects";
import { SourceTags } from "../ui/SourceTags";
import { SocraticCoach } from "@/components/test/SocraticCoach";
import { MathText, Prompt } from "@/components/ui/MathText";
import type { Question } from "@/lib/types";
import { confirmAction } from "../ui/confirmAction";
import { Card } from "../ui";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useVault } from "../Shell";
import { kindOf, withoutQuestion } from "@/lib/questions";
import { Editor } from "./Editor";
export function QuestionCard({
  q,
  manage = false,
}: {
  q: Question;
  manage?: boolean;
}) {
  const { data, save } = useVault();
  const [editing, edit] = useState(false);
  function update(next: Question) {
    void save({
      ...data,
      questions: data.questions.map((item) => (item.id === q.id ? next : item)),
    });
    edit(false);
  }
  if (editing)
    return (
      <Card>
        <Editor q={q} close={() => edit(false)} save={update} />
      </Card>
    );
  return (
    <article className="card question">
      <div className="flex gap-2 items-center flex-wrap text-xs text-muted">
        <span className={"level " + q.difficulty}>
          <i className={"pin " + q.difficulty} />
          {q.difficulty}
        </span>
        <span className="token font-mono">
          {q.marks} {q.marks === 1 ? "mark" : "marks"}
        </span>
        <span>
          {kindOf(q)} · Class {q.grade}
        </span>
        <SourceTags q={q} />
        <span className="ml-auto token">
          {q.source === "ai-generated" ? "Generated" : "Uploaded"}
        </span>
      </div>
      <p className="mt-4 font-medium text-base whitespace-pre-wrap">
        <Prompt q={q} />
      </p>
      {!!q.options?.length && (
        <ol className="grid sm:grid-cols-2 gap-2 mt-3">
          {q.options.map((o, i) => (
            <li className="rounded-lg bg-canvas p-2" key={i}>
              {String.fromCharCode(i + 65)}. <MathText text={o} />
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted mt-3">
        <span
          className="subject-line"
          style={subjectStyle(q.subject, data.subjects)}
        >
          {q.subject}
        </span>{" "}
        / {q.chapter} / {q.topic}
        {q.topic !== q.concept && <span className="token">{q.concept}</span>}
      </div>
      <details className="mt-4">
        <summary className="text-[var(--accent)] font-semibold">
          Study mode · {q.bloomLevel}
        </summary>
        <SocraticCoach
          q={q}
          track={(n) =>
            save({
              ...data,
              studyHints: {
                ...data.studyHints,
                [q.id]: Math.max(n, data.studyHints?.[q.id] ?? 0),
              },
            })
          }
        />
      </details>
      {manage && (
        <div className="border-t mt-4 pt-4 flex gap-4 items-center text-muted text-sm flex-wrap">
          <label className="flex items-center gap-2 mr-auto cursor-pointer">
            <input
              type="checkbox"
              className="accent-primary size-4"
              checked={!!q.selected}
              onChange={(e) => update({ ...q, selected: e.target.checked })}
            />
            Select for Test
          </label>
          <button
            title="Edit"
            aria-label="Edit question"
            onClick={() => edit(true)}
          >
            <Pencil size={16} />
          </button>
          <button
            title="Delete"
            aria-label="Delete question"
            onClick={async () => {
              if (
                await confirmAction(
                  "Delete this question from your vault?",
                  "Delete",
                )
              )
                void save(withoutQuestion(data, q.id));
            }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      )}
    </article>
  );
}
