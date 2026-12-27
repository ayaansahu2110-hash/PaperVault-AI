"use client";
import { useEffect, useState } from "react";
import { z } from "zod";
const key = "papervault:pilot:v1";
const schema = z.object({
  seconds: z.number().positive().max(86400),
  rating: z.int().min(1).max(5),
  edge: z.string().max(300),
  fix: z.string().max(300),
});
type Entry = z.infer<typeof schema>;
export function Pilot() {
  const [entries, set] = useState<Entry[]>([]),
    [status, notify] = useState(""),
    [ready, enable] = useState(false);
  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        set(
          z
            .array(schema)
            .max(5)
            .parse(JSON.parse(localStorage.getItem(key) || "[]")),
        );
        enable(true);
      } catch {
        notify(
          "Unable to read the pilot log. Browser storage may be unavailable.",
        );
      }
    });
  }, []);
  function save(rows: Entry[]) {
    try {
      localStorage.setItem(key, JSON.stringify(rows));
      set(rows);
      notify("Pilot log updated on this device.");
      return true;
    } catch {
      notify("Unable to save this observation. Check browser storage.");
      return false;
    }
  }
  const times = entries.map((e) => e.seconds).sort((a, b) => a - b);
  const median =
    (times[Math.floor(times.length / 2)] +
      times[Math.ceil(times.length / 2) - 1]) /
    2;
  return (
    <section id="pilot" className="card lab-block">
      <div className="lab-label">04 / Pilot testing summary</div>
      <h2>Can a student find the next thing to practise?</h2>
      <p className="text-muted mt-2">
        Planned trial with five Class 10 classmates. Start timing at sample
        intake. Ask each student to open the sorted questions, complete a short
        test, identify a weak concept and launch a retry. Stop at the retry. Ask
        how useful the diagnosis was, from 1 to 5.
      </p>
      <div className="grid gap-3 sm:grid-cols-3 my-5">
        {[
          ["Class 10 observations", entries.length + " / 5"],
          [
            "Median completion time",
            entries.length ? median + " s" : "Pending",
          ],
          [
            "Mean usefulness",
            entries.length
              ? (
                  entries.reduce((sum, e) => sum + e.rating, 0) / entries.length
                ).toFixed(1) + " / 5"
              : "Pending",
          ],
        ].map(([label, value]) => (
          <div className="rounded-xl bg-canvas p-4" key={label}>
            <p className="text-muted">{label}</p>
            <strong className="text-xl">{value}</strong>
          </div>
        ))}
      </div>
      {entries.length === 0 ? (
        <p>
          No observations recorded here. Demo attempts and automated checks are
          excluded.
        </p>
      ) : (
        entries.map((entry, i) => (
          <div key={i} className="border-t py-3">
            <b>
              Session {i + 1} · {entry.seconds} s · {entry.rating}/5
            </b>
            <p>Edge case · {entry.edge || "None reported"}</p>
            <p>Fix shipped · {entry.fix || "Pending"}</p>
            <button
              className="quiet mt-2"
              onClick={() => save(entries.filter((_, j) => j !== i))}
            >
              Remove session {i + 1}
            </button>
          </div>
        ))
      )}
      {entries.length < 5 && (
        <details className="mt-4">
          <summary className="font-semibold text-[var(--accent)]">
            Record a pilot session
          </summary>
          <p className="text-muted my-3">
            With permission, enter anonymous observations only. Exclude names
            and personal details. This local log is separate from vault backups
            and is never published automatically.
          </p>
          <form
            className="grid sm:grid-cols-2 gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const values = new FormData(form);
              const entry = schema.safeParse({
                seconds: Number(values.get("seconds")),
                rating: Number(values.get("rating")),
                edge: values.get("edge"),
                fix: values.get("fix"),
              });
              if (!entry.success) {
                notify("Check the duration and rating.");
                return;
              }
              if (save([...entries, entry.data])) form.reset();
            }}
          >
            <label>
              Task completion time (seconds)
              <input
                required
                name="seconds"
                type="number"
                min="1"
                max="86400"
                className="block mt-1 w-full"
              />
            </label>
            <label>
              Perceived usefulness
              <select
                name="rating"
                className="block mt-1 w-full"
                defaultValue=""
                required
              >
                <option value="" disabled>
                  Choose rating
                </option>
                {[1, 2, 3, 4, 5].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              Edge cases discovered
              <textarea
                name="edge"
                className="block mt-1 w-full"
                maxLength={300}
              />
            </label>
            <label>
              Fixes shipped
              <textarea
                name="fix"
                maxLength={300}
                className="block mt-1 w-full"
              />
            </label>
            <button disabled={!ready} className="btn">
              Save observation
            </button>
          </form>
        </details>
      )}
      <p role="status" className="mt-2 text-muted">
        {status}
      </p>
    </section>
  );
}
