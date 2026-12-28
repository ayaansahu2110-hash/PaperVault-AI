"use client";
import { ChevronDown } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { Plus, Search, ClipboardList, Download } from "lucide-react";
import { ImportVault } from "@/components/vault/ImportVault";
import { ConceptGraph } from "@/components/diagnostics/ConceptGraph";
import { exportVault } from "@/lib/storage";
import { markMastered, progress, type Mistake } from "@/lib/mastery";
import { MistakeCard } from "@/components/vault/MistakeCard";
import { useVault } from "@/components/Shell";
import { Button } from "@/components/ui";
import { FolderTree } from "@/components/vault/FolderTree";
import { Recent } from "@/components/vault/Recent";
import { QuestionCard } from "@/components/vault/QuestionCard";
import { questionTypes, type Question } from "@/lib/types";
import { kindOf } from "@/lib/questions";
export default function VaultPage() {
  const params = useSearchParams(),
    { data } = useVault();
  if (params.has("uploads"))
    return (
      <>
        <h1 className="mb-6">All uploads</h1>
        <Recent batches={data.batches} />
      </>
    );
  return (
    <Library
      key={params.toString()}
      batch={params.get("batch") || ""}
      initial={params.get("subject") || ""}
      query={params.get("q") || ""}
    />
  );
}
function Library({
  batch,
  initial,
  query,
}: {
  batch: string;
  initial: string;
  query: string;
}) {
  const { data, save } = useVault();
  const router = useRouter();
  const params = useSearchParams();
  const [map, toggle] = useState(false);
  const [reviewing, openReview] = useState(params.has("review"));
  const [last, setLast] = useState<Mistake>();
  const { review } = progress(data.attempts);
  function master(item: Mistake, value: boolean) {
    setLast(value ? item : undefined);
    void save({
      ...data,
      attempts: markMastered(data.attempts || [], item, value),
    });
  }
  const [subject, setSubject] = useState(initial),
    [chapter, setChapter] = useState(""),
    [term, search] = useState(query),
    [filters, set] = useState(["", "", "", ""]);
  const items = data.questions.filter((q) => !batch || q.batchId === batch);
  const matches = (q: Question) =>
    (!subject || q.subject === subject) &&
    (!chapter || q.chapter === chapter) &&
    [
      String(q.grade),
      q.difficulty,
      kindOf(q),
      q.source === "ai-generated" ? "Generated" : "Uploaded",
    ].every((s, i) => !filters[i] || filters[i] === s) &&
    [
      q.prompt,
      q.casePassage,
      q.assertionReason?.assertion,
      q.assertionReason?.reason,
      q.subject,
      q.chapter,
      q.topic,
      q.concept,
      ...(q.options || []),
    ]
      .join(" ")
      .toLowerCase()
      .includes(term.trim().toLowerCase());
  const shown = items.filter(matches);
  const mistakes = review.filter((m) => matches(m.question));
  const visible = reviewing ? mistakes.length : shown.length;
  function reset() {
    clearFilters();
    openReview(false);
    setLast(undefined);
    if (params.size) router.replace("/vault", { scroll: false });
  }
  function clearFilters() {
    set(["", "", "", ""]);
    search("");
    setChapter("");
    setSubject("");
  }
  const count = data.questions.filter((q) => q.selected).length;
  return (
    <>
      <div className="flex items-center flex-wrap justify-between mb-6 gap-3">
        <div>
          <h1>My Vault</h1>
          <p className="text-muted mt-1">
            <span className="vault-count">{data.questions.length}</span>{" "}
            questions across{" "}
            <span className="vault-count">
              {new Set(data.questions.map((q) => q.chapter)).size}
            </span>{" "}
            chapters
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button className="quiet" onClick={() => exportVault(data)}>
            <Download size={16} />
            Export Vault (.json)
          </button>
          <ImportVault />
          {count > 0 && (
            <>
              <button
                onClick={() =>
                  save({
                    ...data,
                    questions: data.questions.map((q) => ({
                      ...q,
                      selected: false,
                    })),
                  })
                }
              >
                Clear
              </button>
              <Button href="/test">
                <ClipboardList />
                Test ({count})
              </Button>
            </>
          )}
          <Button href="/upload">
            <Plus />
            Upload
          </Button>
        </div>
      </div>
      <div className="tabs mb-5">
        <button aria-pressed={!map} onClick={() => toggle(false)}>
          Questions
        </button>
        <button aria-pressed={map} onClick={() => toggle(true)}>
          Knowledge Map
        </button>
      </div>
      {map ? (
        <ConceptGraph questions={items} attempts={data.attempts ?? []} />
      ) : (
        <>
          {batch && !reviewing && (
            <div className="mb-4 break-all">
              Showing{" "}
              {data.batches.find((b) => b.id === batch)?.name || "empty batch"}{" "}
              ·{" "}
              <Link className="text-[var(--accent)]" href="/vault">
                View full vault
              </Link>
            </div>
          )}
          <div className="library min-w-0 max-w-full overflow-x-clip">
            <FolderTree
              reviewing={reviewing}
              reviewCount={review.length}
              openReview={() => {
                openReview(true);
                clearFilters();
              }}
              items={items}
              subject={subject}
              chapter={chapter}
              select={(s, c) => {
                openReview(false);
                setSubject(s);
                setChapter(c);
              }}
            />
            <div className="min-w-0">
              <div className="card p-4 space-y-3">
                <label className="relative block">
                  <Search
                    className="absolute top-3 left-3 text-muted"
                    size={18}
                  />
                  <input
                    className="w-full !pl-10"
                    placeholder="Search questions, chapters or concepts"
                    aria-label="Search questions"
                    value={term}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                  {[
                    ["8", "9", "10", "11", "12"],
                    ["Easy", "Medium", "Hard"],
                    questionTypes,
                    ["Uploaded", "Generated"],
                  ].map((opts, i) => {
                    const label = [
                      "Class",
                      "Difficulty",
                      "Question type",
                      "Source",
                    ][i];
                    return (
                      <span key={label} className="relative block min-w-0">
                        <select
                          className="type-select whitespace-nowrap min-w-0 w-full"
                          aria-label={label}
                          value={filters[i]}
                          onChange={(e) =>
                            set(
                              filters.map((f, j) =>
                                i === j ? e.target.value : f,
                              ),
                            )
                          }
                        >
                          <option value="">{label}</option>
                          {opts.map((o) => (
                            <option value={o} key={o}>
                              {i === 0 ? "Class " : ""}
                              {o}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          aria-hidden
                          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                          size={16}
                        />
                      </span>
                    );
                  })}
                </div>
              </div>
              <div className="my-5 flex gap-2 justify-between items-center">
                <h3 className="break-words">
                  {reviewing
                    ? "Needs Review"
                    : chapter || subject || "All questions"}{" "}
                  <span className="text-muted text-sm vault-count">
                    ({visible})
                  </span>
                </h3>
                <button
                  className="text-[var(--accent)] text-xs shrink-0"
                  onClick={reset}
                >
                  Reset filters
                </button>
              </div>
              <div className="space-y-4">
                {reviewing && last && (
                  <div className="card p-4 test-title" role="status">
                    Marked mastered
                    <button
                      className="quiet"
                      onClick={() => master(last, false)}
                    >
                      Undo
                    </button>
                  </div>
                )}
                {reviewing
                  ? mistakes.map((m) => (
                      <MistakeCard
                        key={m.attemptId + "-" + m.index}
                        item={m}
                        master={() => master(m, true)}
                      />
                    ))
                  : shown.map((q) => <QuestionCard key={q.id} q={q} manage />)}
                {reviewing && !review.length ? (
                  <div className="card p-6">
                    Your review queue is clear. Missed questions appear here
                    after each test.
                    <Link className="quiet mt-3" href="/test">
                      Take a test →
                    </Link>
                  </div>
                ) : (
                  !visible && (
                    <p className="card p-6 text-muted">
                      <strong className="block mb-2">
                        No matching questions
                      </strong>
                      Try another chapter or broaden your search.
                      <button
                        className="quiet mt-3"
                        onClick={reviewing ? clearFilters : reset}
                      >
                        Show all {reviewing ? "mistakes" : "questions"}
                      </button>
                      <Link href="/upload" className="quiet mt-3">
                        Add questions →
                      </Link>
                    </p>
                  )
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
