import { WorkspaceSubjects } from "../ui/AddSubjectModal";
import { folderNames, subjectStyle } from "@/lib/subjects";
import { Prompt } from "../ui/MathText";
import type { Question, Batch } from "@/lib/types";
import { addBatch, withoutQuestion } from "@/lib/questions";
import { CheckCircle2, Undo2 } from "lucide-react";
import { useVault } from "../Shell";
import { Button } from "../ui";
export function Review({
  batch,
  created,
  skipped,
  originals,
  mode,
  extracted,
  again,
}: {
  batch: Batch;
  created: string[];
  skipped: Question[];
  originals: Record<string, string>;
  mode: string;
  extracted?: string;
  again: () => void;
}) {
  const { data, save } = useVault(),
    items = data.questions.filter((q) => q.batchId === batch.id);
  const subjects = new Set(items.map((q) => q.subject)).size;
  const pending = skipped.filter(
    (q) => !items.some((item) => item.id === q.id),
  );
  const rows = [...items, ...pending];
  return (
    <div className="space-y-4">
      <h2 className="flex items-center gap-2">
        <CheckCircle2 className="text-easy" />
        {items.length
          ? items.length === 1
            ? "1 question saved"
            : items.length + " questions saved"
          : pending.length
            ? "0 questions saved"
            : "Upload undone"}
      </h2>
      <p className="text-muted">
        {mode} · {pending.length > 0 && pending.length + " skipped · "}
        {subjects} {subjects === 1 ? "subject" : "subjects"} · Review the
        folders and answers before practice.
      </p>
      {created.map((name) => (
        <p
          key={name}
          className="subject-line text-sm"
          style={subjectStyle(name, data.subjects)}
        >
          New subject folder created: {name}
        </p>
      ))}
      <WorkspaceSubjects />
      {extracted && (
        <details>
          <summary className="cursor-pointer text-muted">
            View extracted worksheet
          </summary>
          <p className="mt-2 whitespace-pre-wrap break-words">{extracted}</p>
        </details>
      )}
      {rows.map((q) => (
        <div
          className="flex flex-wrap items-center gap-3 border-t pt-4"
          key={q.id}
        >
          <div className="min-w-0 flex-[1_1_220px]">
            {!pending.includes(q) && (
              <label className="text-xs block mb-2">
                Assign subject
                <select
                  className="block max-w-full mt-1"
                  value={q.subject}
                  onChange={(e) =>
                    save({
                      ...data,
                      questions: data.questions.map((item) =>
                        item.id === q.id
                          ? { ...item, subject: e.target.value }
                          : item,
                      ),
                    })
                  }
                >
                  {folderNames(data).map((subject) => (
                    <option key={subject}>{subject}</option>
                  ))}
                </select>
              </label>
            )}
            <p
              className="subject-line text-xs text-[var(--accent)] mb-1"
              style={subjectStyle(q.subject, data.subjects)}
            >
              {q.subject} / {q.chapter} · {q.difficulty} · {q.marks}m
            </p>
            <p className="break-words">
              {originals[q.id] && (
                <span className="block mb-2">
                  <b className="token">Before → After</b>
                  <span className="block text-sm text-muted line-through mt-1">
                    {originals[q.id]}
                  </span>
                </span>
              )}
              <Prompt q={q} />
              {!q.answer && (
                <span className="block text-muted">
                  No verified answer yet. Add one using Edit in the vault.
                </span>
              )}
              {pending.includes(q) && (
                <strong className="block text-amber-700 dark:text-amber-300">
                  Skipped (Already in vault)
                </strong>
              )}
            </p>
          </div>
          {pending.includes(q) ? (
            <button
              className="quiet"
              onClick={() => save(addBatch(data, batch, [q]))}
            >
              Add copy anyway
            </button>
          ) : (
            <button
              className="inline-flex gap-1 items-center text-muted"
              onClick={() => save(withoutQuestion(data, q.id))}
            >
              <Undo2 size={15} />
              Undo
            </button>
          )}
        </div>
      ))}
      <div className="flex gap-4 pt-3 flex-wrap">
        <Button href={items.length ? "/vault?batch=" + batch.id : "/vault"}>
          Open in Vault
        </Button>
        <button onClick={again}>Add more</button>
      </div>
    </div>
  );
}
