import { useRef, useEffect } from "react";
import { Layers } from "lucide-react";
import { guestProfile, type Guest } from "@/lib/guest";
export function Welcome({
  enter,
  login,
}: {
  enter: (profile: Guest, demo: boolean) => void;
  login: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="welcome"
      className="card m-auto w-[min(460px,92vw)] max-h-[92dvh] overflow-auto p-5 sm:p-7 backdrop:bg-slate-950/65"
      style={{ color: "var(--ink)", background: "var(--surface)" }}
      onCancel={(e) => e.preventDefault()}
    >
      <div className="flex items-center gap-3">
        <span className="logo shrink-0">
          <Layers />
        </span>
        <h2 id="welcome">Welcome to PaperVault AI</h2>
      </div>
      <p className="text-muted my-4">
        Explore a sample vault or build your own from scratch.
      </p>
      <button
        className="w-full bg-indigo-600 text-white font-semibold rounded-xl p-3 hover:bg-indigo-700"
        onClick={() => enter(guestProfile(null, true), true)}
      >
        Try 1-Click Judge Demo (Class 10 Sample)
      </button>
      <form
        className="grid gap-4 my-5 border-y py-5"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          enter(
            guestProfile({
              full_name: f.get("name"),
              class_level: Number(f.get("grade")),
              board: f.get("board"),
            }),
            false,
          );
        }}
      >
        <div>
          <strong>Start My Personal Workspace</strong>
          <p className="text-xs text-muted">
            10-second guest setup · Saved on this device
          </p>
        </div>
        <label>
          Your Name (optional)
          <input
            className="block w-full mt-1"
            placeholder="Student"
            name="name"
            maxLength={48}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label>
            Class
            <select
              className="block w-full mt-1"
              name="grade"
              defaultValue="10"
            >
              {[8, 9, 10, 11, 12].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Board
            <select className="block w-full mt-1" name="board">
              <option>CBSE</option>
              <option>ICSE</option>
              <option value="State Board">State</option>
            </select>
          </label>
        </div>
        <button className="border rounded-xl p-3 font-semibold">
          Enter My Workspace
        </button>
      </form>
      <button
        className="w-full font-semibold text-indigo-700 dark:text-indigo-300"
        onClick={login}
      >
        Sign In / Create Free Account
      </button>
    </dialog>
  );
}
