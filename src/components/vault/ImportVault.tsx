import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { useVault } from "../Shell";
import { migrate, mergeVault } from "@/lib/backup";
import type { Vault } from "@/lib/types";
export function ImportVault() {
  const dialog = useRef<HTMLDialogElement>(null),
    { data, save } = useVault(),
    [busy, working] = useState(false),
    [file, set] = useState<Vault>(),
    [message, report] = useState("");
  async function apply(replace: boolean) {
    if (!file || busy) return;
    working(true);
    const result = replace ? file : mergeVault(data, file);
    await save(result);
    working(false);
    dialog.current?.close();
    report("Imported · " + result.questions.length + " questions in vault");
  }
  return (
    <>
      <button
        className="quiet"
        onClick={() => {
          set(undefined);
          report("");
          dialog.current?.showModal();
        }}
      >
        <Upload size={16} />
        Import Vault (.json)
      </button>
      {message.startsWith("Imported") && <span role="status">{message}</span>}
      <dialog
        ref={dialog}
        className="pv-dialog"
        onClose={() => dialog.current?.querySelector("form")?.reset()}
      >
        <form aria-busy={busy} method="dialog" className="grid gap-4">
          <h2>Import vault</h2>
          <input
            disabled={busy}
            aria-label="Vault backup"
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              set(undefined);
              report("");
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                working(true);
                if (f.size > 12000000) throw Error();
                set(migrate(JSON.parse(await f.text()), true));
              } catch {
                report(
                  "Invalid backup. Choose an exported PaperVault JSON file under 12 MB.",
                );
              } finally {
                working(false);
              }
            }}
          />
          {busy && <p role="status">Checking vault…</p>}
          {message && !message.startsWith("Imported") && (
            <p role="alert">{message}</p>
          )}
          {file && (
            <>
              <b>
                {file.questions.length} questions · {file.attempts?.length ?? 0}{" "}
                attempts
              </b>
              <p>
                Merge keeps current records with matching IDs and your active
                test. Replace overwrites all questions, history and active test
                in this workspace, including synced copies if signed in.
              </p>
              <button
                type="button"
                className="btn"
                onClick={() => apply(false)}
              >
                Merge
              </button>
              <button
                type="button"
                className="quiet"
                onClick={() => apply(true)}
              >
                Replace entire vault
              </button>
            </>
          )}
          <button>Cancel</button>
        </form>
      </dialog>
    </>
  );
}
