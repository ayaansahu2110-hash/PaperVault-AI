import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { activeSubjects, defaultSubjects, subjectList } from "../subjects";
import { migrate, mergeVault } from "../backup";
import type { Vault } from "../types";

export const boards = ["CBSE", "ICSE", "State Board"] as const;
export const profileSchema = z.object({
  subjects: subjectList.optional(),
  full_name: z.string().trim().min(1).max(80),
  class_level: z.literal([8, 9, 10, 11, 12]),
  board: z.enum(boards),
  preferred_books: z.array(z.string().trim().min(1).max(100)).max(15),
});
export type Student = z.infer<typeof profileSchema>;
export type Snapshot = { profile: Student; vault: Vault };
export const emptyVault = (): Vault => ({
  subjects: defaultSubjects,
  curriculum: 2,
  questions: [],
  batches: [],
  attempts: [],
});
export type SyncStatus =
  "Cloud Synced" | "Syncing…" | "Sync paused" | "Newer version";

// Only transfer material from the active guest workspace. Never import a demo attempt.
export function guestChanges(guest: Vault, account: Vault) {
  const batchIds = new Set(
    guest.batches
      .filter(
        (b) => !["math", "physics", "chem", "bio", "extension"].includes(b.id),
      )
      .map((b) => b.id),
  );
  const questions = guest.questions.filter((q) => batchIds.has(q.batchId));
  const qids = new Set(questions.map((q) => q.id));
  const additions: Vault = {
    subjects: guest.subjects,
    questions,
    batches: guest.batches.filter((b) => batchIds.has(b.id)),
    attempts: guest.attempts?.filter((a) => !a.demo),
    studyHints: Object.fromEntries(
      Object.entries(guest.studyHints ?? {}).filter(([key]) => qids.has(key)),
    ),
  };
  const merged = mergeVault(account, additions);
  const count = merged.questions.length - account.questions.length;
  const tests =
    (merged.attempts?.length ?? 0) - (account.attempts?.length ?? 0);
  return count ||
    tests ||
    activeSubjects(merged).length > activeSubjects(account).length
    ? { merged, count, tests }
    : null;
}

export async function readAccount(db: SupabaseClient, owner: string) {
  const { data, error } = await db.rpc("read_workspace", { owner_id: owner });
  if (error) throw error;
  if (data === null) return null;
  const revision = z.uuid().parse(data.revision);
  const profile = profileSchema.parse(data.profile);
  return {
    revision,
    profile,
    vault: migrate({
      ...data.vault,
      subjects: profile.subjects?.length
        ? profile.subjects
        : data.vault.subjects,
    }),
  };
}

// At most one write in flight. Fold rapid exam edits into the next snapshot.
// Retain the failed request's version ID if a response is lost after commit.
export class CloudWriter {
  private current?: Snapshot;
  private pending?: { snapshot: Snapshot; version: string };
  private running = false;
  private closed = false;
  private timer?: ReturnType<typeof setTimeout>;
  constructor(
    private db: SupabaseClient,
    private owner: string,
    private revision: string | null,
    private report: (s: SyncStatus) => void,
  ) {}
  close() {
    this.closed = true;
    clearTimeout(this.timer);
  }
  queue(snapshot: Snapshot) {
    if (this.closed) return;
    this.current = snapshot;
    this.report("Syncing…");
    clearTimeout(this.timer);
    this.timer = setTimeout(
      () => void this.flush(),
      snapshot.vault.active ? 350 : 0,
    );
  }
  async flush() {
    if (this.running || this.closed) return;
    this.running = true;
    try {
      while (!this.closed && (this.pending || this.current)) {
        if (!this.pending) {
          this.pending = {
            snapshot: this.current!,
            version: crypto.randomUUID(),
          };
          this.current = undefined;
        }
        const {
          snapshot: { profile, vault },
          version,
        } = this.pending;
        const { data, error } = await this.db.rpc("save_workspace", {
          owner_id: this.owner,
          expected: this.revision,
          version_id: version,
          student: { ...profile, subjects: activeSubjects(vault) },
          snapshot: { ...vault, attempts: vault.attempts ?? [] },
        });
        if (error?.code === "40001") {
          if (!this.closed) this.report("Newer version");
          return;
        }
        if (error || data !== version) throw Error("Sync incomplete");
        this.revision = version;
        this.pending = undefined;
      }
      if (!this.closed) this.report("Cloud Synced");
    } catch {
      if (!this.closed) this.report("Sync paused");
    } finally {
      this.running = false;
    }
  }
}
