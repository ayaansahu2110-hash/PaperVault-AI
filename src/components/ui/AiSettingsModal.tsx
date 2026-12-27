"use client";
import { ShieldCheck } from "lucide-react";
import { useEffect, useRef } from "react";

export function AiSettingsModal() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    // Remove credentials left by a pre-release build, including in guest tabs.
    try {
      sessionStorage.removeItem("papervault:ai");
    } catch {
      // Storage can be disabled. The engine never reads credentials.
    }
  }, []);
  return (
    <>
      <button
        className="engine"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <ShieldCheck size={15} aria-hidden="true" />
        Smart Offline Engine
      </button>
      <dialog ref={dialog} className="pv-dialog" aria-labelledby="engine-title">
        <div className="grid gap-4">
          <h2 id="engine-title">Smart Offline Engine</h2>
          <p>
            PaperVault sorts questions and builds practice papers using rules
            and templates. Your answers are graded in your browser.
          </p>
          <p>
            No student data goes to a third-party language model. Uploads and
            paper generation use the PaperVault server. Browser dictation may
            use a speech service.
          </p>
          <p>
            Guest work stays in this browser. Sign in to sync your workspace
            through Supabase.
          </p>
          <button className="btn" onClick={() => dialog.current?.close()}>
            Got it
          </button>
        </div>
      </dialog>
    </>
  );
}
