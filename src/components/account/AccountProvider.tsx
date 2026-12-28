"use client";
import { activeSubjects } from "@/lib/subjects";
import {
  Fragment,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { browserClient } from "@/lib/supabase/client";
import {
  CloudWriter,
  emptyVault,
  readAccount,
  type Student,
  type Snapshot,
  type SyncStatus,
} from "@/lib/supabase/workspace";
import type { Vault } from "@/lib/types";

type Account = {
  authReady: boolean;
  user: User | null;
  snapshot: Snapshot | null;
  status: SyncStatus;
  phase: "guest" | "connecting" | "onboarding" | "ready" | "failed";
  saveVault: (vault: Vault) => void;
  saveProfile: (profile: Student) => void;
  signOut: () => Promise<void>;
  retry: () => void;
};
const Provider = createContext<Account | null>(null);
export function useAccount() {
  const account = useContext(Provider);
  if (!account) throw Error("Account provider missing");
  return account;
}
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [authReady, ready] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [phase, setPhase] = useState<Account["phase"]>("guest");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [status, setStatus] = useState<SyncStatus>("Cloud Synced");
  const [retryId, reconnect] = useState(0);
  const [error, showError] = useState("");
  const writer = useRef<CloudWriter | null>(null);
  const [channel, setChannel] = useState<CloudWriter | null>(null);
  const latest = useRef<Snapshot | null>(null);
  useEffect(() => {
    const db = browserClient();
    if (!db) {
      queueMicrotask(() => ready(true));
      return;
    }
    let disposed = false;
    let owner: string | null | undefined;
    let change = 0;
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((_event, session) => {
      const next = session?.user ?? null;
      if (disposed || owner === (next?.id ?? null)) return;
      ready(true);
      if (owner) {
        try {
          sessionStorage.removeItem("papervault:coach:" + owner);
        } catch {
          /* Storage disabled */
        }
      }
      const ticket = ++change;
      owner = next?.id ?? null;
      writer.current?.close();
      writer.current = null;
      setChannel(null);
      latest.current = null;
      setSnapshot(null);
      setUser(next);
      showError("");
      setPhase(next ? "connecting" : "guest");
      if (!next) return;
      // Leave the auth callback before using the client's authenticated RPC.
      setTimeout(async () => {
        if (disposed || ticket !== change) return;
        try {
          const saved = await readAccount(db, next.id);
          if (disposed || ticket !== change) return;
          writer.current = new CloudWriter(
            db,
            next.id,
            saved?.revision ?? null,
            setStatus,
          );
          setChannel(writer.current);
          setStatus("Cloud Synced");
          if (saved) {
            latest.current = { profile: saved.profile, vault: saved.vault };
            setSnapshot(latest.current);
            setPhase("ready");
          } else setPhase("onboarding");
        } catch {
          if (!disposed && ticket === change) setPhase("failed");
        }
      }, 0);
    });
    const flush = () => void writer.current?.flush();
    window.addEventListener("online", flush);
    document.addEventListener("visibilitychange", flush);
    return () => {
      disposed = true;
      subscription.unsubscribe();
      writer.current?.close();
      window.removeEventListener("online", flush);
      document.removeEventListener("visibilitychange", flush);
    };
  }, [retryId]);
  useEffect(() => {
    if (status === "Cloud Synced" || !snapshot) return;
    const guard = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [snapshot, status]);
  // Reject saves captured by an unmounted account after a sign-out or account switch.

  function commit(next: Snapshot) {
    if (!channel || channel !== writer.current) return;
    next = {
      ...next,
      profile: { ...next.profile, subjects: activeSubjects(next.vault) },
    };
    latest.current = next;
    setSnapshot(next);
    setPhase("ready");
    channel.queue(next);
  }
  async function signOut() {
    try {
      const result = await browserClient()?.auth.signOut({ scope: "local" });
      if (result?.error) throw result.error;
    } catch {
      showError("Sign out failed. Check your connection and try again.");
    }
  }
  return (
    <Provider.Provider
      value={{
        user,
        authReady,
        phase,
        snapshot,
        status,
        signOut,
        saveProfile: (profile) =>
          commit({
            profile,
            vault: {
              ...(latest.current?.vault ?? emptyVault()),
              subjects:
                profile.subjects ??
                latest.current?.vault.subjects ??
                emptyVault().subjects,
            },
          }),
        saveVault: (vault) => {
          if (latest.current) commit({ ...latest.current, vault });
        },
        retry: () =>
          phase === "failed" ? reconnect((n) => n + 1) : void channel?.flush(),
      }}
    >
      {error && <p role="alert">{error}</p>}
      <Fragment key={snapshot ? user?.id : "guest"}>{children}</Fragment>
    </Provider.Provider>
  );
}
