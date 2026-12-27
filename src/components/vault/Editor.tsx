import { educate, reasons } from "@/lib/learning";
import { folderNames } from "@/lib/subjects";
import { useVault } from "../Shell";
import { blooms, questionTypes, type Question } from "@/lib/types";
import { kindOf } from "@/lib/questions";
import { useState } from "react";
export function Editor({
  q,
  close,
  save,
}: {
  q: Question;
  close: () => void;
  save: (v: Question) => void;
}) {
  const folders = folderNames(useVault().data);
  const [draft, set] = useState({ ...q, questionType: kindOf(q) });
  const [options, choices] = useState(q.options?.join("\n") || "");
  const [error, warn] = useState("");
  const patch = (fields: Partial<Question>) =>
    set((prev) => ({
      ...prev,
      ...fields,
      questionType: fields.questionType || prev.questionType,
    }));
  return (
    <form
      noValidate
      className="edit grid sm:grid-cols-2 gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const list = options
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        if (draft.questionType === "MCQ" && list.length < 2)
          return warn("Add at least two choices.");
        if (
          !draft.prompt.trim() ||
          !draft.chapter.trim() ||
          !draft.topic.trim() ||
          !draft.concept.trim()
        )
          return warn("Enter a question, chapter, topic and concept.");
        if (
          draft.questionType === "Assertion-Reason" &&
          (!draft.assertionReason?.assertion.trim() ||
            !draft.assertionReason.reason.trim())
        )
          return warn("Enter the assertion and reason.");
        save(
          educate({
            ...draft,
            assertionReason:
              draft.questionType === "Assertion-Reason"
                ? draft.assertionReason
                : undefined,
            casePassage:
              draft.questionType === "Case-Study"
                ? draft.casePassage?.trim() || undefined
                : undefined,
            markingRubric:
              q.marks === draft.marks ? q.markingRubric : undefined,
            options:
              draft.questionType === "MCQ"
                ? list
                : draft.questionType === "Assertion-Reason"
                  ? reasons
                  : undefined,
            chapter: draft.chapter.trim(),
          }),
        );
      }}
    >
      <h3 className="col-span-full">Edit question</h3>
      {(["prompt", "answer", "explanation", "misconception"] as const).map(
        (field, i) => (
          <label className="col-span-full" key={field}>
            {["Question", "Model answer", "Explanation", "Common mistake"][i]}
            <textarea
              required={!i}
              value={draft[field] || ""}
              onChange={(e) => patch({ [field]: e.target.value })}
            />
          </label>
        ),
      )}
      {(
        ["subject", "grade", "difficulty", "marks", "questionType"] as const
      ).map((field, i) => (
        <label key={field}>
          {["Subject", "Class", "Difficulty", "Marks", "Type"][i]}
          <select
            value={draft[field]}
            onChange={(e) =>
              patch({
                [field]:
                  field === "grade" || field === "marks"
                    ? Number(e.target.value)
                    : e.target.value,
              })
            }
          >
            {[
              folders,
              [8, 9, 10, 11, 12],
              ["Easy", "Medium", "Hard"],
              [1, 2, 3, 4, 5],
              questionTypes,
            ][i].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      ))}
      {(["chapter", "topic", "concept"] as const).map((field) => (
        <label key={field} className="capitalize">
          {field}
          <input
            required
            value={draft[field]}
            onChange={(e) => patch({ [field]: e.target.value })}
          />
        </label>
      ))}
      <label>
        Bloom’s level
        <select
          value={draft.bloomLevel}
          onChange={(e) =>
            patch({ bloomLevel: e.target.value as Question["bloomLevel"] })
          }
        >
          {blooms.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      {draft.questionType === "Assertion-Reason" &&
        (["assertion", "reason"] as const).map((k) => (
          <label key={k}>
            {k}
            <textarea
              value={draft.assertionReason?.[k] ?? ""}
              onChange={(e) =>
                patch({
                  assertionReason: {
                    assertion: "",
                    reason: "",
                    ...draft.assertionReason,
                    [k]: e.target.value,
                  },
                })
              }
            />
          </label>
        ))}
      {draft.questionType === "Case-Study" && (
        <label>
          Passage
          <textarea
            value={draft.casePassage ?? ""}
            onChange={(e) => patch({ casePassage: e.target.value })}
          />
        </label>
      )}
      {draft.questionType === "MCQ" && (
        <label className="col-span-full">
          Options (one per line)
          <textarea
            required
            value={options}
            onChange={(e) => choices(e.target.value)}
          />
        </label>
      )}
      {error && (
        <p className="col-span-full" role="alert">
          {error}
        </p>
      )}
      <div className="col-span-full flex gap-5">
        <button className="btn">Save changes</button>
        <button type="button" onClick={close}>
          Cancel
        </button>
      </div>
    </form>
  );
}
