import { subjectStyle } from "@/lib/subjects";
import {
  ArrowRight,
  ArrowUpRight,
  GraduationCap,
  X,
  Route,
} from "lucide-react";
import Link from "next/link";
import { useVault } from "../Shell";
import { useExam } from "../test/useExam";
import { progress } from "@/lib/mastery";
import { revisionPaper } from "@/lib/paper";
import { withDemoHistory } from "@/lib/storage";

export function DemoBar() {
  const { mode, switchWorkspace, restored, local, touring } = useVault();
  return (
    <>
      <HistoryBanner />
      {!touring && (
        <div className="flex flex-wrap gap-3 mb-5 text-xs items-center">
          <span className="text-muted mr-auto">
            {mode === "blank"
              ? "Student workspace"
              : mode === "demo"
                ? "Demo workspace"
                : "My workspace"}{" "}
            · Saved separately on this device
          </span>
          {mode !== "main" && (
            <button
              className="quiet"
              disabled={!restored || !local}
              onClick={() => switchWorkspace("main")}
            >
              Return to My Workspace
            </button>
          )}
          <button
            className="quiet"
            disabled={!restored || !local}
            onClick={() => switchWorkspace(mode === "blank" ? "demo" : "blank")}
          >
            {mode === "blank"
              ? "Restore Demo Student History"
              : "Start Blank Workspace"}
          </button>
        </div>
      )}
    </>
  );
}
function HistoryBanner() {
  const { data, save, restored, startTour, touring, mode } = useVault();
  if (mode === "blank" && !data.attempts?.length) return null;
  const launch = !touring && (
    <button disabled={!restored} className="tour-start" onClick={startTour}>
      <Route size={17} />
      Start 60-Sec Judge Tour
    </button>
  );
  if (data.attempts?.length) {
    const missed = progress(data.attempts).review.length;
    return (
      <section className="progress-summary card">
        <GraduationCap className="text-[var(--accent)]" size={24} />
        <div className="mr-auto">
          <strong>Your learning progress</strong>
          <p className="text-muted text-xs mt-1">
            {data.attempts.length} completed · {missed} to review
          </p>
        </div>
        <div className="demo-actions">
          {mode !== "blank" && launch}
          <Link className="btn" href={missed ? "/vault?review" : "/results"}>
            {missed ? "Review mistakes" : "View history"}
            <ArrowRight />
          </Link>
        </div>
      </section>
    );
  }
  if (data.demoDismissed) return null;
  return (
    <section className="demo-bar card" aria-label="Judge demo">
      <GraduationCap className="text-[var(--accent)]" size={24} />
      <div className="mr-auto">
        <strong>Explore a Class 10 student’s progress</strong>
        <p className="text-muted text-xs mt-1">
          Both options load four sample tests with chapter accuracy and mistakes
          to review.
        </p>
      </div>
      <div className="demo-actions">
        <button
          disabled={!restored}
          className="btn"
          onClick={() => save(withDemoHistory(data))}
        >
          Load Demo Student History <ArrowRight />
        </button>
        {launch}
      </div>
      <button
        aria-label="Dismiss demo"
        className="text-muted"
        onClick={() => save({ ...data, demoDismissed: true })}
      >
        <X size={18} />
      </button>
    </section>
  );
}

export function Mastery() {
  const { data } = useVault(),
    begin = useExam();
  const { mastery, review } = progress(data.attempts);
  if (!mastery.length) return null;
  return (
    <section className="mastery card">
      <div className="test-title">
        <div>
          <h2>Chapter mastery</h2>
          <p className="text-sm">
            Select a chapter below 80% for a five-question revision test.
          </p>
        </div>
        <Link className="quiet" href="/vault?review=1">
          Needs Review ({review.length}) <ArrowRight size={16} />
        </Link>
      </div>
      <div className="mastery-grid">
        {mastery.map(({ label, chapters }) => (
          <div key={label} className="min-w-0">
            <h3
              className="subject-line"
              style={subjectStyle(label.split(" · Class ")[0], data.subjects)}
            >
              {label}
            </h3>
            {chapters.map((c) => {
              const retry = c.tone !== "easy";
              const content = (
                <>
                  <span>{c.name}</span>
                  <b>{c.accuracy}%</b>
                  {retry && <ArrowUpRight size={15} />}
                </>
              );
              const title = c.correct + " of " + c.total + " fully correct";
              return retry ? (
                <button
                  key={c.name}
                  className={"heat " + c.tone}
                  title={title}
                  aria-label={
                    "Revise " + c.name + ", " + label + ", " + c.accuracy + "%"
                  }
                  onClick={() =>
                    begin(
                      revisionPaper(
                        [
                          ...new Map(
                            c.missed.map((q) => [q.prompt, q]),
                          ).values(),
                        ],
                        label + " · " + c.name,
                      ),
                    )
                  }
                >
                  {content}
                </button>
              ) : (
                <div key={c.name} title={title} className="heat easy">
                  {content}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-muted mt-4">
        <span>Fully correct answers</span>
        <span>
          <i className="pin Hard" /> Below 50%
        </span>
        <span>
          <i className="pin Medium" /> 50–79%
        </span>
        <span>
          <i className="pin Easy" /> 80% and above
        </span>
        {data.attempts?.some((a) => a.demo) && (
          <Link className="ml-auto underline" href="/results">
            Includes demo tests
          </Link>
        )}
      </div>
    </section>
  );
}
