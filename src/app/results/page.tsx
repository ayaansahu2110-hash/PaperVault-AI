"use client";
import { subjectStyle } from "@/lib/subjects";
import { SnapshotSkeleton } from "@/components/ui/SnapshotSkeleton";
import { confirmAction } from "@/components/ui/confirmAction";
import Link from "next/link";
import { useVault } from "@/components/Shell";
import { Button } from "@/components/ui";
import { total, clock } from "@/lib/paper";
import { earned } from "@/lib/grading";
export default function History() {
  const { restored, data, save } = useVault();
  if (!restored) return <SnapshotSkeleton />;
  return (
    <div className="w-full max-w-full overflow-x-hidden mx-auto space-y-4 sm:max-w-4xl break-words">
      <div className="test-title">
        <h1>Test history</h1>
        <Button href="/test">Take Test</Button>
      </div>
      {data.active && (
        <Link href="/test/run" className="quiet">
          Resume current test →
        </Link>
      )}
      {data.attempts?.some((a) => a.demo) && (
        <div className="test-title card p-4">
          <span>Demo tests count toward chapter mastery.</span>
          <button
            className="quiet"
            onClick={async () => {
              if (
                await confirmAction(
                  "Remove the four demo tests and their review cards? Your own test history will stay.",
                  "Remove demo",
                )
              )
                void save({
                  ...data,
                  attempts: data.attempts?.filter((a) => !a.demo),
                  demoDismissed: false,
                });
            }}
          >
            Remove demo history
          </button>
        </div>
      )}
      {!data.attempts?.length && (
        <p className="card p-6">
          Your scores and concept reviews will appear here after you submit a
          test.
        </p>
      )}
      {data.attempts?.map((a) => (
        <Link
          className="test-title card p-5"
          key={a.id}
          href={"/results/" + a.id}
        >
          <div>
            <h3>
              <span
                className="subject-line"
                style={subjectStyle(
                  a.questions[0].subject,
                  a.subjectConfig ? [a.subjectConfig] : data.subjects,
                )}
              >
                {a.title}
              </span>
              {a.demo && " · Demo"}
            </h3>
            <p>
              {new Date(a.started).toLocaleString()} · {clock(a.elapsed)}
            </p>
          </div>
          <strong>
            {earned(a)} / {total(a.questions)} →
          </strong>
        </Link>
      ))}
    </div>
  );
}
