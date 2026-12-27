"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Route } from "lucide-react";

const stops = [
  [
    "/",
    "profile",
    "Mastery & Bloom’s profile",
    "Compare thinking skills, then scroll to Chapter mastery. Amber and rose chapters start a five-question retry.",
  ],
  [
    "/upload",
    "input",
    "Smart intake",
    "Try a sample pack or inspect the PDF, image, text and voice inputs. Sorting shows each step.",
  ],
  [
    "/vault?review=1",
    "review",
    "Auto-sorted vault",
    "Check a previous answer against its misconception. Select All questions to browse sorted chapters.",
  ],
  [
    "/test?tour=blueprint",
    "blueprint",
    "Board blueprint & PDF",
    "Choose a preset and try Preview board paper. Compare the student copy with the teacher key.",
  ],
  [
    "/results/",
    "graph",
    "Prerequisite graph",
    "Select a concept to inspect missed ideas and linked skills. Then run the live benchmark in the lab.",
  ],
  [
    "/evaluation",
    "benchmark",
    "Live evaluation lab",
    "Run the benchmark and expand a case. Compare expected labels, actual output and timing.",
  ],
] as const;
export function JudgeTour({
  attempt,
  close,
}: {
  attempt: string;
  close: () => void;
}) {
  const router = useRouter(),
    path = usePathname();
  const [busy, transition] = useTransition();
  const [message, set] = useState("");
  const index = stops.findIndex(
    ([url]) =>
      path === url.split("?")[0] ||
      (url === "/results/" && path.startsWith(url)),
  );
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [close]);
  useEffect(() => {
    if (index === -1) {
      close();
      return;
    }
    const target = document.querySelector<HTMLElement>(
      '[data-tour="' + stops[index][1] + '"]',
    );
    target?.scrollIntoView({ block: "start" });
    if (index === 4) {
      const viewport = target?.querySelector<HTMLElement>(".overflow-auto");
      if (viewport)
        viewport.scrollLeft = viewport.scrollWidth - viewport.clientWidth;
    }
    next.current?.focus({ preventScroll: true });
  }, [index, close]);
  if (index < 0) return null;
  const [, spot, title, desc] = stops[index];
  function move(i: number) {
    if (i >= stops.length) {
      close();
      return;
    }
    const dest =
      i === 4 ? "/results/" + encodeURIComponent(attempt) : stops[i][0];
    set("Opening " + stops[i][2] + "…");
    transition(() => router.push(dest, { scroll: false }));
  }
  return (
    <section className="judge-tour" data-spot={spot} aria-label="Judge tour">
      <div className="tour-inner">
        <div aria-live="polite" className="min-w-0">
          <div className="flex items-center gap-2">
            <Route size={16} className="shrink-0 text-[var(--accent)]" />
            <span className="text-xs font-mono text-muted shrink-0">
              {index + 1} / {stops.length}
            </span>
            <strong>{title}</strong>
          </div>
          <p className="mt-1 text-muted text-sm">{busy ? message : desc}</p>
        </div>
        <div className="tour-actions">
          <button onClick={close}>Skip</button>
          <button disabled={busy || !index} onClick={() => move(index - 1)}>
            Back
          </button>
          <button
            className="btn"
            ref={next}
            disabled={busy}
            onClick={() => move(index + 1)}
          >
            {index === stops.length - 1
              ? "Finish"
              : index === 4
                ? "Open lab"
                : "Next"}
            <ArrowRight />
          </button>
        </div>
      </div>
    </section>
  );
}
