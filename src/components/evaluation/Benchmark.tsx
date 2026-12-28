"use client";
import { useState } from "react";
import {
  Play,
  CheckCircle2,
  ChevronDown,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";
import { fixtures, runBenchmark } from "@/lib/benchmark";

export function Benchmark() {
  const [run, setRun] = useState<ReturnType<typeof runBenchmark>>(),
    [busy, setBusy] = useState(false),
    [error, warn] = useState(false);
  async function execute() {
    setBusy(true);
    warn(false);
    try {
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      setRun(runBenchmark());
    } catch {
      warn(true);
      setRun(undefined);
    } finally {
      setBusy(false);
    }
  }
  const metrics = run
    ? ([
        ["Question Split Recall", run.found, run.expected],
        [
          "Subject/Chapter Classification Accuracy",
          run.classified,
          run.expected,
        ],
        ["Marks/Type Accuracy", run.typed, run.expected],
        ["Marks & difficulty tagging accuracy", run.tagged, run.expected],
        ["Duplicate-Catch Rate", run.detected, run.repeats],
      ] as const)
    : [];
  return (
    <section id="benchmark" data-tour="benchmark" className="card lab-block">
      <div className="test-title">
        <div>
          <div className="lab-label">02 / Live experiment</div>
          <h2>Auto-sort benchmark</h2>
        </div>
        <button
          onClick={execute}
          disabled={busy}
          className="btn"
          aria-busy={busy}
        >
          {busy ? <LoaderCircle className="animate-spin" /> : <Play />}
          {busy ? "Running parser…" : "Run Live Parser Benchmark"}
        </button>
      </div>
      <p className="text-muted my-3">
        Eleven labelled inputs from Classes 8–12 run through the same local
        parser and duplicate check used for uploads. This experiment uses a
        temporary vault in your browser. It never calls a provider or changes
        your files.
      </p>
      <div aria-live="polite">
        {error && (
          <p role="alert">
            The benchmark stopped. Reload this page and try again.
          </p>
        )}
        {run && (
          <>
            <div className="lab-metrics">
              <table>
                <caption className="sr-only">Live parser scores</caption>
                <tbody>
                  {metrics.map(([label, n, d]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      <td className="lab-meter">
                        <div className="meter">
                          <i
                            style={{
                              width: (100 * n) / d + "%",
                              background: "var(--color-primary)",
                            }}
                          />
                        </div>
                      </td>
                      <td>
                        {n} / {d}
                      </td>
                      <td>{Number(((100 * n) / d).toFixed(1))}%</td>
                    </tr>
                  ))}
                  <tr>
                    <th scope="row">Average Latency</th>
                    <td className="lab-time" colSpan={3}>
                      {run.average.toFixed(3)} ms / input
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-muted text-sm my-3">
              {run.rows.filter((r) => r.ok).length} of {run.rows.length} inputs
              passed · {run.extras} extractions beyond the labels ·{" "}
              {run.falseFlags} false duplicate flags
            </p>
          </>
        )}
      </div>
      <details className="my-4 text-sm">
        <summary className="font-semibold text-[var(--accent)]">
          How the scores work
        </summary>
        <p className="text-muted mt-2">
          Each expected stem must match once after whitespace normalization.
          Both statements must survive an assertion–reason pair. Missing
          questions count against all accuracy measures. Marks and type must
          both match for credit, as must marks and difficulty in the separate
          difficulty check. Duplicate recall counts correctly flagged repeats
          across and within batches. We time parsing, conversion and duplicate
          checks with the browser clock, excluding scoring, OCR, network and
          rendering. Device load and clock precision affect the result. These
          developer-written cases check regressions. They cannot establish
          classroom impact or performance on unseen worksheets.
        </p>
      </details>
      <div className="lab-cases">
        {fixtures.map((f, i) => {
          const result = run?.rows[i];
          return (
            <details key={f.name}>
              <summary>
                <span className="font-mono text-muted">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <b>{f.name}</b>
                {result ? (
                  <span className="lab-status">
                    {result.ok ? (
                      <CheckCircle2 size={16} className="text-easy" />
                    ) : (
                      <TriangleAlert size={16} className="text-medium" />
                    )}
                    {result.ok ? "Pass" : "Review"}
                  </span>
                ) : (
                  <span className="lab-status">Class {f.grade}</span>
                )}
                <ChevronDown size={15} />
              </summary>
              <div className="lab-case">
                <pre>{f.input}</pre>
                {result ? (
                  <>
                    <p className="text-muted">
                      Class {f.grade} · {result.ms.toFixed(3)} ms
                    </p>
                    {result.checks.map((c, k) => (
                      <div className="mt-3" key={k}>
                        <b>{c.text}</b>
                        <p>Expected · {c.expected}</p>
                        <p>Observed · {c.observed}</p>
                      </div>
                    ))}
                    {result.extra.map((s, k) => (
                      <p key={k}>Unexpected · {s}</p>
                    ))}
                  </>
                ) : (
                  f.expected.map(
                    ([text, subject, chapter, m, d, type, dup], k) => (
                      <p key={k}>
                        {text} · {subject} / {chapter} · {m}M · {d} · {type} ·{" "}
                        {dup ? "repeat" : "new"}
                      </p>
                    ),
                  )
                )}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
