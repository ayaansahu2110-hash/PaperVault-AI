"use client";
import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { Check, Plus, Search, X, Pencil, Trash2 } from "lucide-react";
import {
  activeSubjects,
  catalog,
  configureSubject,
  lookup,
  subjectKey,
  subjectStyle,
  swatches,
  changeSubject,
  type SubjectConfig,
} from "@/lib/subjects";
import { useVault } from "../Shell";

const groups = [
  "STEM",
  "Languages",
  "Social & Humanities",
  "Commerce (11–12)",
  "Tech/Electives",
];
const csv = (value: FormDataEntryValue | null) =>
  String(value ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
type Props = {
  list: SubjectConfig[];
  onChange: (subjects: SubjectConfig[], added?: SubjectConfig) => void;
  manage?: {
    count: (id: string) => number;
    update: (id: string, name?: string) => void;
  };
};
export function AddSubjectModal(props: Props) {
  const [show, open] = useState(false);
  return (
    <>
      <button
        type="button"
        className="quiet add-subject"
        onClick={() => open(true)}
      >
        <Plus size={16} />
        Add Subject
      </button>
      {show &&
        createPortal(
          <Library {...props} close={() => open(false)} />,
          document.body,
        )}
    </>
  );
}
function Library({
  list,
  onChange,
  manage,
  close,
}: Props & { close: () => void }) {
  const [custom, tab] = useState(false),
    [query, search] = useState(""),
    [color, paint] = useState<string>(swatches.Indigo),
    [error, report] = useState(""),
    [edit, select] = useState(""),
    [remove, confirm] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const filtered = catalog.filter((s) =>
    subjectKey(s.name).includes(subjectKey(query)),
  );
  const mine = list.filter((c) => c.isCustom);
  function guard(work: () => void) {
    report("");
    try {
      work();
    } catch (e) {
      report(e instanceof Error ? e.message : "Check your subject details.");
    }
  }
  return (
    <dialog
      className="subject-dialog"
      aria-label="Subject library"
      ref={dialog}
      onCancel={(e) => {
        e.stopPropagation();
        close();
      }}
      onClose={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-3">
        <h2>Add Subject</h2>
        <button
          type="button"
          aria-label="Close subject library"
          onClick={close}
        >
          <X size={20} />
        </button>
      </div>
      <div className="style-options my-4">
        {["School Library", "Create Custom Subject"].map((name, i) => (
          <button
            type="button"
            key={name}
            aria-pressed={custom === !!i}
            onClick={() => {
              tab(!!i);
              report("");
              select("");
              confirm("");
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {custom ? (
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const form = new FormData(e.currentTarget);
            guard(() => {
              const row = configureSubject(
                list,
                String(form.get("title")),
                color,
                csv(form.get("books")),
                csv(form.get("chapters")),
              );
              onChange([...list, row], row);
              close();
            });
          }}
        >
          <label>
            Subject Name
            <input
              required
              maxLength={80}
              name="title"
              placeholder="Robotics or Hindi Course B"
            />
            <small>
              A hidden school subject keeps its folder and uses your
              preferences.
            </small>
          </label>
          <fieldset>
            <legend>Accent color</legend>
            <div className="flex flex-wrap gap-2 mt-2">
              {Object.entries(swatches).map(([name, value]) => (
                <button
                  type="button"
                  key={name}
                  title={name}
                  aria-label={name}
                  className="swatch"
                  style={{ background: value }}
                  aria-pressed={value === color}
                  onClick={() => paint(value)}
                >
                  {color === value && <Check size={17} />}
                </button>
              ))}
            </div>
          </fieldset>
          <label>
            Preferred reference books{" "}
            <small>Optional · separate with commas</small>
            <input name="books" placeholder="School Textbook, Workshop Notes" />
          </label>
          <label>
            Starter chapters <small>Optional · separate with commas</small>
            <input
              name="chapters"
              placeholder="Sensors, Motors, Control Systems"
            />
          </label>
          <button className="btn" type="submit">
            Create Subject
          </button>
        </form>
      ) : (
        <>
          <label className="relative block">
            <Search size={16} className="absolute top-4 left-3" />
            <input
              className="!pl-9"
              type="search"
              aria-label="Search subjects"
              placeholder="Search subjects"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <p className="text-muted text-xs my-3">
            {list.length} active · Toggle a subject to pin or hide it. Saved
            work stays in the vault.
          </p>
          {groups.map((group, i) => {
            const rows = filtered.filter((s) =>
              s.category === "STEM"
                ? i === (["AI", "CS"].includes(s.shortCode) ? 4 : 0)
                : group.startsWith(s.category),
            );
            if (!rows.length) return null;
            return (
              <section key={group} className="mb-4">
                <h3>{group}</h3>
                <div className="style-options mt-2">
                  {rows.map((s) => {
                    const selected = !!lookup(s.name, list);
                    return (
                      <button
                        type="button"
                        key={s.id}
                        style={subjectStyle(s.name, list)}
                        aria-pressed={selected}
                        onClick={() =>
                          guard(() => {
                            if (selected && list.length === 1)
                              throw Error("Keep at least one subject active.");
                            onChange(
                              selected
                                ? list.filter((c) => c.id !== s.id)
                                : [...list, s],
                              selected ? undefined : s,
                            );
                          })
                        }
                      >
                        <i className="dot" />
                        {s.name}
                        {selected && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
          {!filtered.length && (
            <button className="quiet" type="button" onClick={() => tab(true)}>
              No school matches · Create a custom subject
            </button>
          )}
          {manage && mine.length > 0 && (
            <section>
              <h3>Manage custom subjects</h3>
              {mine.map((s) => (
                <div key={s.id} className="mt-2 border-t pt-2">
                  <div
                    className="flex items-center gap-3"
                    style={subjectStyle(s.name, list)}
                  >
                    <i className="dot" />
                    <strong className="mr-auto">{s.name}</strong>
                    <button
                      type="button"
                      aria-label={"Rename " + s.name}
                      onClick={() => {
                        select(s.id);
                        confirm("");
                        report("");
                      }}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      aria-label={"Remove " + s.name}
                      onClick={() => {
                        confirm(s.id);
                        select("");
                        report("");
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  {edit === s.id && (
                    <form
                      className="flex gap-2 mt-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const name = String(
                          new FormData(e.currentTarget).get("rename"),
                        );
                        guard(() => {
                          manage.update(s.id, name);
                          select("");
                        });
                      }}
                    >
                      <input
                        aria-label="New subject name"
                        maxLength={80}
                        name="rename"
                        defaultValue={s.name}
                        required
                      />
                      <button className="quiet">Rename</button>
                    </form>
                  )}
                  {remove === s.id && (
                    <div className="mt-3">
                      <p>
                        Remove {s.name}? {manage.count(s.id)} saved{" "}
                        {manage.count(s.id) === 1 ? "question" : "questions"}
                        and any test records will move to General.
                      </p>
                      <div className="flex gap-2 mt-2">
                        <button
                          type="button"
                          className="quiet"
                          onClick={() => confirm("")}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="btn"
                          onClick={() =>
                            guard(() => {
                              manage.update(s.id);
                              confirm("");
                            })
                          }
                        >
                          Confirm removal
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </section>
          )}
          <button type="button" className="btn w-full mt-4" onClick={close}>
            Done
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="mt-3 text-hard">
          {error}
        </p>
      )}
    </dialog>
  );
}
// Profile edits remain a draft until submission. Workspace controls persist immediately.
export function WorkspaceSubjects({
  onPick,
  onManage,
}: {
  onPick?: Props["onChange"];
  onManage?: () => void;
}) {
  const { data, save } = useVault();
  const list = activeSubjects(data);
  return (
    <AddSubjectModal
      list={list}
      onChange={(subjects, added) => {
        void save({ ...data, subjects });
        onPick?.(subjects, added);
      }}
      manage={
        onManage
          ? {
              count: (id) =>
                data.questions.filter(
                  (q) => q.subject === list.find((c) => c.id === id)?.name,
                ).length,
              update: (id, name) => {
                const next = changeSubject(data, id, name);
                void save(next);
                onManage();
              },
            }
          : undefined
      }
    />
  );
}
