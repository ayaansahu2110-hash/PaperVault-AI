import { useVault } from "../Shell";
import { subjectStyle } from "@/lib/subjects";
import { cognitiveProfile, independence } from "@/lib/diagnostics";
import { type Attempt } from "@/lib/types";
export function tone(p: number | null) {
  return p === null
    ? "#94a3b8"
    : p >= 80
      ? "#10b981"
      : p >= 50
        ? "#f59e0b"
        : "#f43f5e";
}
const advice = {
  Evaluate: "Defend your conclusion and test a counterexample.",
  Remember: "Try spaced recall of terms and rules.",
  Understand: "Explain each rule in your own words.",
  Apply: "Work through numerical examples with units.",
  Analyze: "Compare two solutions and challenge their assumptions.",
};
export function Profile({ attempts }: { attempts: Attempt[] }) {
  const stats = cognitiveProfile(attempts);
  const { data } = useVault();
  const names = [
    ...new Set(attempts.flatMap((a) => a.questions.map((q) => q.subject))),
  ];
  const weak = stats
    .filter((s) => s.p !== null && s.p < 80)
    .sort((a, b) => Number(a.p) - Number(b.p))[0];
  return (
    <section data-tour="profile" className="card p-5 sm:p-7 my-6">
      <h2>Bloom’s cognitive profile</h2>
      <div className="flex flex-wrap gap-3 text-xs mt-2">
        {names.map((name) => (
          <span
            key={name}
            className="subject-line"
            style={subjectStyle(name, data.subjects)}
          >
            {name}
          </span>
        ))}
      </div>
      <p className="text-muted mt-1 text-sm">
        Accuracy by Bloom’s level · fully correct responses
      </p>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-5 my-5">
        {stats.map(({ level, p }) => (
          <div key={level}>
            <p className="flex flex-col sm:flex-row justify-between flex-wrap mb-2">
              <b>{level}</b>
              <span className="text-muted">
                {p === null ? "Untested" : p + "%"}
              </span>
            </p>
            <div className="meter">
              <i style={{ background: tone(p), width: (p ?? 0) + "%" }} />
            </div>
          </div>
        ))}
      </div>
      <p className="min-h-12 sm:min-h-6">
        {weak
          ? weak.level + " · " + advice[weak.level]
          : attempts.length
            ? "Strong accuracy at the levels tested. Try a new chapter."
            : "Complete a test to find your strongest thinking skills."}
      </p>
    </section>
  );
}
export function Independence({ a }: { a: Attempt }) {
  const { counts, score } = independence(a);
  return (
    <section className="card p-5 sm:p-7 space-y-3">
      <h2>Learning Independence Score · {score}%</h2>
      <p>
        {counts[0]} unaided · {counts[1]} with one hint · {counts[2]} with two
        hints · {counts[3]} full reveals
      </p>
      <p className="text-sm text-muted">
        Each question counts equally. We multiply the fraction of marks earned
        by 100% unaided, 75% after Hint 1, 50% after Hint 2 or 25% after a full
        reveal. Only hints used before submission count.
      </p>
    </section>
  );
}
