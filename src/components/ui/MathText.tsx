import katex from "katex";
import type { Question } from "@/lib/types";
export function MathText({ text }: { text: string }) {
  return (
    <span className="math-copy">
      {text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/g).map((part, i) => {
        if (i % 2 === 0) return part;
        const block = part.startsWith("$$"),
          n = block ? 2 : 1;
        try {
          const html = katex.renderToString(part.slice(n, -n), {
            displayMode: block,
            throwOnError: true,
            trust: false,
            strict: "error",
            maxExpand: 200,
            maxSize: 20,
          });
          return (
            <span
              className={block ? "math-formula math-block" : "math-formula"}
              key={i}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          return part;
        }
      })}
    </span>
  );
}
export function Prompt({ q }: { q: Question }) {
  return (
    <span>
      {q.casePassage && (
        <span className="block mb-2">
          <MathText text={q.casePassage} />
        </span>
      )}
      {q.casePassage && " "}
      {q.assertionReason && (
        <span className="block mb-2">
          <b>Assertion (A) </b>
          <MathText text={q.assertionReason.assertion} />
          {"\n"}
          <span className="block">
            <b>Reason (R) </b>
            <MathText text={q.assertionReason.reason.trim()} />
          </span>
        </span>
      )}
      {q.assertionReason && " "}
      <MathText
        text={q.prompt
          .trim()
          .replace(/([.!?])(?=[A-Z][a-z]+\b|\([a-z]\))/g, "$1 ")}
      />
    </span>
  );
}
