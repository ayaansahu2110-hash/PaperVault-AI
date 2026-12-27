import { useState } from "react";
import type { Question } from "@/lib/types";
import { MathText } from "../ui/MathText";
import { solution } from "@/lib/grading";
const steps = [
  "Hint 1: Concept Nudge",
  "Hint 2: Formula / Trap Clue",
  "Reveal Full Model Answer & Marking Rubric",
];
export function SocraticCoach({
  q,
  track,
}: {
  q: Question;
  track: (level: number) => void;
}) {
  const [level, set] = useState(0);
  return (
    <div className="coach space-y-3 mt-4" aria-live="polite">
      {level > 0 && (
        <div>
          <strong>1 · Think it through</strong>
          <p>
            <MathText text={q.socraticHints[0]} />
          </p>
          <p className="text-xs text-muted mt-1">
            Pause and write down what you would try first.
          </p>
        </div>
      )}
      {level > 1 && (
        <div>
          <strong>2 · Next step</strong>
          <p>
            <MathText text={q.socraticHints[1]} />
          </p>
        </div>
      )}
      {level > 2 && (
        <div className="space-y-2">
          <strong>Model answer</strong>
          <p>
            <MathText
              text={solution(q) || "No verified answer yet. Check your notes."}
            />
          </p>
          {q.explanation && q.explanation !== q.answer && (
            <p>
              <MathText text={q.explanation} />
            </p>
          )}
          {q.markingRubric?.map((step, i) => (
            <p key={i} className="text-sm text-muted">
              <MathText text={step} />
            </p>
          ))}
          <div className="rounded-xl p-3 bg-medium/10">
            <b>Common Mistake to Watch</b>
            <p>
              <MathText text={q.misconception} />
            </p>
          </div>
        </div>
      )}
      {level < 3 ? (
        <button
          className="quiet"
          onClick={() => {
            set(level + 1);
            track(level + 1);
          }}
        >
          {steps[level]}
        </button>
      ) : (
        <button onClick={() => set(0)}>Hide solution</button>
      )}
    </div>
  );
}
