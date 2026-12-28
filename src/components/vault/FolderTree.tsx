import { useState } from "react";
import { ChevronRight, Folder, Layers, Pin } from "lucide-react";
import { folderNames, subjectStyle } from "@/lib/subjects";
import { WorkspaceSubjects } from "../ui/AddSubjectModal";
import { useVault } from "../Shell";
import { type Question } from "@/lib/types";
interface Props {
  reviewCount: number;
  reviewing: boolean;
  openReview: () => void;
  items: Question[];
  subject: string;
  chapter: string;
  select: (s: string, c: string) => void;
}
export function FolderTree({
  items,
  subject,
  chapter,
  select,
  reviewCount,
  reviewing,
  openReview,
}: Props) {
  const { data } = useVault();
  const [closed, toggle] = useState<string[]>([]);
  return (
    <div data-tour="review" className="tree card">
      <button
        className={"review-folder " + (reviewing ? "chosen" : "")}
        aria-pressed={reviewing}
        onClick={openReview}
      >
        <Pin size={16} />
        Needs Review<small>{reviewCount}</small>
      </button>
      <button
        className={!subject && !reviewing ? "chosen" : ""}
        onClick={() => select("", "")}
      >
        <Layers size={17} />
        All questions<small>{items.length}</small>
      </button>
      {folderNames(data).map((s) => {
        const group = items.filter((q) => q.subject === s),
          open = !closed.includes(s);
        if (s === "Unclassified" && !group.length) return null;
        return (
          <div key={s} style={subjectStyle(s, data.subjects)}>
            <div className="flex items-center">
              <button
                aria-label={"Toggle " + s}
                aria-expanded={open}
                className="shrink-0 !w-7"
                onClick={() =>
                  toggle(open ? [...closed, s] : closed.filter((n) => n !== s))
                }
              >
                <ChevronRight className={open ? "rotate-90" : ""} size={14} />
              </button>
              <button
                className={s === subject && !chapter ? "chosen" : ""}
                onClick={() => {
                  select(s, "");
                  toggle(closed.filter((n) => n !== s));
                }}
              >
                <Folder size={16} style={{ color: "var(--tone)" }} />
                <span className="min-w-0 truncate break-normal" title={s}>
                  {s}
                </span>
                <small className="shrink-0">{group.length}</small>
              </button>
            </div>
            {open && (
              <div className="ml-4 border-l pl-2">
                {[...new Set(group.map((q) => q.chapter))].map((c) => {
                  const qs = group.filter((q) => q.chapter === c);
                  return (
                    <button
                      className={
                        "branch " +
                        (s === subject && c === chapter ? "chosen" : "")
                      }
                      onClick={() => select(s, c)}
                      key={c}
                    >
                      <span>{c}</span>
                      <span className="flex gap-0.5 ml-auto">
                        {["Easy", "Medium", "Hard"].map(
                          (d) =>
                            qs.some((q) => q.difficulty === d) && (
                              <i className={"pin " + d} title={d} key={d} />
                            ),
                        )}
                      </span>
                      <small className="!ml-0">{qs.length}</small>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      <WorkspaceSubjects onManage={() => select("", "")} />
      <div className="flex flex-wrap gap-3 mt-4 border-t pt-4 text-xs text-muted justify-center">
        {["Easy", "Medium", "Hard"].map((d) => (
          <span key={d} className="flex gap-1 items-center">
            <i className={"pin " + d} />
            {d}
          </span>
        ))}
      </div>
    </div>
  );
}
