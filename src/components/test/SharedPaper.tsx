"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { readCode } from "@/lib/share";
import type { Paper } from "@/lib/types";
import { BoardPaperPreview } from "./BoardPaperPreview";
import { useExam } from "./useExam";
export function SharedPaper({ code }: { code: string }) {
  const router = useRouter(),
    begin = useExam(),
    [paper, set] = useState<Paper | null>();
  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        set(readCode(code + location.hash.slice(1)));
      } catch {
        set(null);
      }
    });
  }, [code]);
  if (paper === undefined) return <p role="status">Checking shared paper…</p>;
  if (!paper)
    return (
      <p role="alert">
        This paper code is incomplete or invalid.{" "}
        <button className="quiet" onClick={() => router.replace("/test")}>
          Open builder
        </button>
      </p>
    );
  return (
    <BoardPaperPreview
      paper={paper}
      back={() => router.replace("/test")}
      begin={begin}
      student
    />
  );
}
