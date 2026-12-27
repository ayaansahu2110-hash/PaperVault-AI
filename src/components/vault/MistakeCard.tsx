import { subjectStyle } from "@/lib/subjects";
import { useVault } from "../Shell";
import { SourceTags } from "../ui/SourceTags";
import { MathText, Prompt } from "../ui/MathText";
import { Lightbulb } from "lucide-react";
import Link from "next/link";
import { answerLine } from "@/lib/pdfExport";
import type { Mistake } from "@/lib/mastery";
export function MistakeCard({
  item,
  master,
}: {
  item: Mistake;
  master: () => void;
}) {
  const { question: q } = item;
  const { data } = useVault();
  return (
    <article className="card question space-y-4">
      <div className="test-title text-xs text-muted">
        <span>
          <span
            className="subject-line"
            style={subjectStyle(q.subject, data.subjects)}
          >
            {q.subject}
          </span>{" "}
          / {q.chapter} / {q.topic}
        </span>
        <Link className="underline" href={"/results/" + item.attemptId}>
          {new Date(item.started).toLocaleDateString()} · Q{item.index + 1} ·{" "}
          {item.score}/{q.marks} marks
        </Link>
      </div>
      <h3 className="whitespace-pre-wrap">
        <Prompt q={q} />
        <SourceTags q={q} />
      </h3>
      <div className="review-response">
        <strong>Your previous answer</strong>
        <p>
          <MathText text={item.response.trim() || "Unanswered"} />
        </p>
      </div>
      <div className="hint">
        <Lightbulb size={17} />
        <div>
          <strong>Common mistake</strong>
          <p>
            <MathText
              text={q.misconception || "No misconception hint was saved."}
            />
          </p>
        </div>
      </div>
      <div>
        <strong>Model answer</strong>
        <p className="whitespace-pre-wrap">
          <MathText text={answerLine(q)} />
        </p>
        {q.explanation && q.explanation !== q.answer && (
          <p className="text-muted mt-1">
            <MathText text={q.explanation} />
          </p>
        )}
      </div>
      <label className="border-t pt-4 font-semibold flex items-center gap-2 cursor-pointer">
        <input
          className="size-4 accent-primary"
          type="checkbox"
          checked={false}
          onChange={master}
        />
        Mark Mastered
      </label>
    </article>
  );
}
