import Link from "next/link";
import { Check, Plus, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { type Capture, findCapture, saveCapture } from "@/lib/coach";
import { useVault } from "../Shell";
import { MathText } from "../ui/MathText";
import { useAccount } from "../account/AccountProvider";

export function CaptureCard({
  item,
  photo,
  close,
  solve,
}: {
  item: Capture;
  photo: boolean;
  close: () => void;
  solve?: () => void;
}) {
  const { data, save, local } = useVault();
  const account = useAccount();
  const saved = findCapture(data, item);
  const [pending, set] = useState(false);
  const [error, report] = useState("");
  async function add() {
    if (pending || saved) return;
    set(true);
    try {
      await save(saveCapture(data, item, photo));
    } catch {
      report("Could not save. Check your workspace and try again.");
    } finally {
      set(false);
    }
  }
  return (
    <section className="coach-card">
      <strong>
        {item.subject} · {item.chapter}
      </strong>
      <div className="text-xs text-muted">
        Class {item.classLevel} · {item.marks}M · {item.difficulty}
      </div>
      <p>
        <MathText
          text={[
            item.casePassage,
            item.assertionReason?.assertion,
            item.assertionReason?.reason,
            item.questionText,
            ...(item.options || []),
          ]
            .filter(Boolean)
            .join(" ")}
        />
      </p>
      {saved ? (
        <>
          <div className="coach-saved">
            <Check size={15} /> Saved to {saved.subject} → {saved.chapter}
          </div>
          <Link
            href={"/vault?batch=" + encodeURIComponent(saved.batchId)}
            onClick={close}
          >
            View in Vault <ArrowUpRight size={15} />
          </Link>
          {account.snapshot ? (
            <small>{account.status}</small>
          ) : !local ? (
            <small>Temporary session only</small>
          ) : null}
        </>
      ) : (
        <button type="button" className="btn" disabled={pending} onClick={add}>
          <Plus size={16} />
          Add to My Vault
        </button>
      )}
      {solve && (
        <button className="coach-link" type="button" onClick={solve}>
          Show worked solution
        </button>
      )}
      {error && <span role="alert">{error}</span>}
    </section>
  );
}
