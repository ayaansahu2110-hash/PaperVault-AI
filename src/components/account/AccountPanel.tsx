"use client";
import { AddSubjectModal } from "../ui/AddSubjectModal";
import { defaultSubjects } from "@/lib/subjects";
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Cloud,
  LogOut,
  LoaderCircle,
  UserRoundPen,
} from "lucide-react";
import { config } from "@/lib/supabase/config";
import { browserClient } from "@/lib/supabase/client";
import { boards, profileSchema } from "@/lib/supabase/workspace";
import { useAccount } from "./AccountProvider";

export function AccountPanel({ close }: { close?: () => void }) {
  const { user, phase, signOut, snapshot, status, retry } = useAccount();
  const [edit, editing] = useState(false);
  const path = usePathname(),
    router = useRouter();
  function home() {
    close?.();
    if (path === "/login") router.replace("/");
  }
  if (phase === "guest") return <AuthForm done={home} />;
  if (phase === "connecting")
    return <p role="status">Checking your account…</p>;
  if (phase === "onboarding" || edit)
    return (
      <Personalize
        done={() => {
          editing(false);
          home();
        }}
        cancel={edit ? () => editing(false) : undefined}
      />
    );
  const profile = snapshot?.profile;
  return (
    <div className="account-panel">
      {profile ? (
        <>
          <h2>{profile.full_name}</h2>
          <p>
            Class {profile.class_level} · {profile.board}
          </p>
          <p className="flex gap-2 items-center">
            <Cloud size={17} />
            {status}
          </p>
          {!!profile.preferred_books.length && (
            <p>Favorite books · {profile.preferred_books.join(", ")}</p>
          )}
          <button className="quiet" onClick={() => editing(true)}>
            <UserRoundPen size={16} />
            Edit Profile
          </button>
          <button className="btn" onClick={home}>
            {close ? "Back to workspace" : "Open dashboard"}
            <ArrowRight />
          </button>
        </>
      ) : (
        <>
          <h2>Cloud connection unavailable</h2>
          <p role="alert">
            We couldn’t load your account. Your guest workspace is still
            available.
          </p>
          <button className="btn" onClick={retry}>
            Retry connection
          </button>
        </>
      )}
      <p className="text-xs">{user?.email}</p>
      {profile && status !== "Cloud Synced" && (
        <p>
          Wait for sync or export your vault before signing out. Unsynced
          changes will be lost.
        </p>
      )}
      <button
        className="quiet"
        disabled={status === "Syncing…" && !!profile}
        onClick={async () => {
          await signOut();
          home();
        }}
      >
        <LogOut size={16} />
        Sign Out
      </button>
    </div>
  );
}
function AuthForm({ done }: { done: () => void }) {
  const [signup, switchMode] = useState(false),
    [busy, working] = useState<"google" | "email" | null>(null),
    [message, inform] = useState("");
  const params = useSearchParams();
  async function authenticate(form?: FormData) {
    const db = browserClient();
    if (!db || !config || busy) return;
    let leaving = false;
    working(form ? "email" : "google");
    inform("");
    try {
      const redirectTo = location.origin + "/auth/callback";
      if (!form) {
        // The SDK redirects even for a disabled provider. Check before leaving.
        const settings = await fetch(new URL("/auth/v1/settings", config.url), {
          headers: { apikey: config.key },
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        if (!settings.ok) throw Error();
        if (!(await settings.json()).external?.google) {
          inform(
            "Google sign-in isn’t enabled in Supabase yet. Use email or continue as a guest.",
          );
          return;
        }
        const { error } = await db.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo,
            scopes: "https://www.googleapis.com/auth/userinfo.email",
            queryParams: { prompt: "select_account" },
          },
        });
        if (error) throw error;
        leaving = true;
        return;
      }
      const input = {
        email: String(form.get("email")).trim(),
        password: String(form.get("password")),
      };
      const { data, error } = signup
        ? await db.auth.signUp({
            ...input,
            options: { emailRedirectTo: redirectTo },
          })
        : await db.auth.signInWithPassword(input);
      if (error) throw error;
      if (!data.session)
        inform(
          "Check your email for a confirmation link, then finish your profile. You can keep using Guest mode.",
        );
    } catch (e) {
      inform(
        e instanceof Error && e.name === "AuthApiError"
          ? e.message
          : "Could not connect. Try again or continue as a guest.",
      );
    } finally {
      if (!leaving) working(null);
    }
  }
  return (
    <div className="account-panel">
      <div className="account-icon">
        <Cloud size={22} />
      </div>
      <div>
        <h2>{signup ? "Create your account" : "Sign in to PaperVault"}</h2>
        <p>
          Keep your questions, mistakes and test history together across
          devices.
        </p>
      </div>
      {["callback", "oauth_failed"].includes(params.get("error") ?? "") && (
        <p role="alert">
          This link couldn’t be verified. Try signing in again in the same
          browser.
        </p>
      )}
      {config ? (
        <>
          <div className="auth-tabs">
            {["Sign In", "Sign Up"].map((v, i) => (
              <button
                type="button"
                aria-pressed={signup === !!i}
                key={v}
                onClick={() => {
                  switchMode(!!i);
                  inform("");
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void authenticate(new FormData(e.currentTarget));
            }}
          >
            <label>
              Email
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete={signup ? "new-password" : "current-password"}
                name="password"
                minLength={signup ? 8 : 1}
                maxLength={256}
                required
                placeholder={signup ? "At least 8 characters" : "Your password"}
              />
            </label>
            <button className="btn" disabled={!!busy}>
              {busy === "email"
                ? "Connecting…"
                : signup
                  ? "Create Account"
                  : "Sign in with email"}
              <ArrowRight />
            </button>
          </form>
          {message && <p role="status">{message}</p>}
          <button
            type="button"
            className="quiet w-full"
            disabled={!!busy}
            aria-busy={busy === "google"}
            onClick={() => void authenticate()}
          >
            {busy === "google" && (
              <LoaderCircle className="animate-spin" size={16} aria-hidden />
            )}
            Continue with Google
          </button>
        </>
      ) : (
        <div className="account-note">
          <strong>Local Guest</strong>
          <p>
            Account sign-in isn’t configured on this site yet. Your vault stays
            in this browser.
          </p>
        </div>
      )}
      <button className="guest-link" onClick={done}>
        Continue as Guest / Judge Demo
      </button>
    </div>
  );
}

function Personalize({
  done,
  cancel,
}: {
  done: () => void;
  cancel?: () => void;
}) {
  const { snapshot, saveProfile, signOut, user } = useAccount();
  const [error, report] = useState("");
  const current = snapshot?.profile;
  const [subjects, setSubjects] = useState(
    snapshot?.vault.subjects ?? defaultSubjects,
  );
  const name = user?.user_metadata.full_name || user?.user_metadata.name;
  return (
    <form
      className="account-panel"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const parsed = profileSchema.safeParse({
          subjects,
          full_name: form.get("name"),
          class_level: Number(form.get("grade")),
          board: form.get("board"),
          preferred_books: [
            ...new Set(
              String(form.get("books"))
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean),
            ),
          ],
        });
        if (!parsed.success)
          return report(
            "Enter your name and up to 15 books, each under 101 characters.",
          );
        saveProfile(parsed.data);
        done();
      }}
    >
      <div className="account-icon">
        <BookOpen size={21} />
      </div>
      <h2>{current ? "Edit Profile" : "Make PaperVault yours"}</h2>
      <label>
        Student Name
        <input
          name="name"
          autoComplete="name"
          defaultValue={
            current?.full_name ?? (typeof name === "string" ? name : "")
          }
          maxLength={80}
          required
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>
          Class
          <select name="grade" defaultValue={current?.class_level ?? 10}>
            {[8, 9, 10, 11, 12].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          Board
          <select name="board" defaultValue={current?.board}>
            {boards.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid gap-2">
        <strong>Subjects by stream</strong>
        <p className="break-words">{subjects.map((s) => s.name).join(" · ")}</p>
        <AddSubjectModal list={subjects} onChange={setSubjects} />
      </div>
      <label>
        Favorite Reference Books
        <input
          name="books"
          defaultValue={current?.preferred_books.join(", ")}
          placeholder="NCERT, R.D. Sharma"
        />
      </label>
      <p>Optional · Separate titles with commas.</p>
      {error && <p role="alert">{error}</p>}
      <button className="btn">
        {current ? "Save Profile" : "Open my workspace"}
        <ArrowRight />
      </button>
      <button
        className="guest-link"
        type="button"
        onClick={cancel ?? (() => void signOut())}
      >
        {cancel ? "Cancel" : "Sign out and continue as guest"}
      </button>
    </form>
  );
}
