"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, UserRound, X } from "lucide-react";
import { useAccount } from "./AccountProvider";
import { AccountPanel } from "./AccountPanel";
import { guestChanges } from "@/lib/supabase/workspace";
import { exportVault } from "@/lib/storage";
import type { Vault } from "@/lib/types";

export function AccountButton({
  side,
  open,
}: {
  side?: boolean;
  open: () => void;
}) {
  const { snapshot, status, phase } = useAccount();
  const p = snapshot?.profile;
  const name =
    p?.full_name ??
    (phase === "guest" ? "Sign In / Create Account" : "My account");
  return (
    <button
      className={"account-btn " + (side ? "account-side" : "account-top")}
      onClick={open}
      aria-label={p ? "Profile menu for " + name : name}
      aria-haspopup="dialog"
    >
      {p ? (
        <span className="avatar">
          {name
            .split(/\s+/)
            .slice(0, 2)
            .map((x) => x[0])
            .join("")
            .toUpperCase()}
        </span>
      ) : (
        <UserRound size={16} />
      )}
      <span className="account-label">
        <strong>{name}</strong>
        {p && (
          <small>
            Class {p.class_level} · {p.board}
          </small>
        )}
        {side && <small>{p ? status : "Local Guest"}</small>}
      </span>
      {!side && !p && <span className="account-short">Sign In</span>}
      {p && <ChevronDown size={14} />}
    </button>
  );
}
export function AccountDialog({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { phase } = useAccount();
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const onboarding = phase === "onboarding";
  return (
    <dialog
      ref={ref}
      aria-label="Student account"
      className="pv-dialog account-dialog"
      onCancel={(e) => {
        if (onboarding) e.preventDefault();
      }}
      onClose={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      {!onboarding && (
        <button
          aria-label="Close account"
          className="absolute right-4 top-4"
          onClick={close}
        >
          <X size={20} />
        </button>
      )}
      <AccountPanel close={close} />
    </dialog>
  );
}
export function SyncBanner({ guest }: { guest: Vault }) {
  const { snapshot, phase, status, retry, saveVault } = useAccount();
  const [dismissed, dismiss] = useState(false);
  if (phase === "failed")
    return (
      <div className="cloud-banner" role="alert">
        Couldn’t load your account. Changes stay in Guest mode.
        <button onClick={retry}>Retry connection</button>
      </div>
    );
  if (!snapshot) return null;
  if (status === "Sync paused" || status === "Newer version")
    return (
      <div role="alert" className="cloud-banner">
        <span>
          {status === "Newer version"
            ? "Another device saved newer work. Export this copy, then reload to see the latest version."
            : "Cloud sync paused. Keep this tab open until your changes sync."}
        </span>
        <button onClick={() => exportVault(snapshot.vault)}>
          Export this copy
        </button>
        {status === "Sync paused" && (
          <button onClick={retry}>Retry sync</button>
        )}
      </div>
    );
  if (dismissed) return null;
  const additions = guestChanges(guest, snapshot.vault);
  if (!additions) return null;
  return (
    <section className="cloud-banner">
      <span>
        This browser has {additions.count} guest questions and {additions.tests}{" "}
        completed tests. Copy only your own work. The local copy stays here.
      </span>
      <button
        onClick={() => {
          saveVault(additions.merged);
          dismiss(true);
        }}
      >
        Migrate Guest Data to My Account
      </button>
      <button onClick={() => dismiss(true)}>Not now</button>
    </section>
  );
}
