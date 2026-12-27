"use client";
import { useState } from "react";
import { shareCode } from "@/lib/share";
import type { Paper } from "@/lib/types";
export function SharePaper({ paper }: { paper: Paper }) {
  const [status, set] = useState(""),
    [link, fallback] = useState("");
  async function copy() {
    set("Preparing link…");
    fallback("");
    try {
      const url = window.location.origin + shareCode(paper);
      try {
        await navigator.clipboard.writeText(url);
        set("Link copied");
      } catch {
        fallback(url);
        set("Copy the full link below");
      }
    } catch {
      set(
        "This paper cannot be encoded. Check the questions or use a smaller selection.",
      );
    }
  }
  return (
    <div className="space-y-2">
      <button className="quiet" onClick={copy}>
        Copy Shareable Paper Code
      </button>
      <p className="text-xs text-muted">
        Shares the complete practice paper including solutions. Only share
        material you can distribute.
      </p>
      <span role="status">{status}</span>
      {link && (
        <input
          className="w-full"
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  );
}
