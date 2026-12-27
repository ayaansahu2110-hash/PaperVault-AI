import { activeSubjects, lookup } from "@/lib/subjects";
import { useVault } from "../Shell";
import { useEffect, useState } from "react";
import {
  availableBooks,
  names,
  preferred,
  styleShape,
  type Preferences,
} from "@/lib/paperStyle";
import type { Grade, Subject } from "@/lib/types";
import { useAccount } from "../account/AccountProvider";

const key = "papervault:favorite-books:v1";
export function useBooks(subject: Subject, grade: Grade) {
  const { snapshot, saveProfile } = useAccount();
  const [guest, setGuest] = useState<string[]>([]);
  const [warning, report] = useState("");
  useEffect(() => {
    if (snapshot) return;
    Promise.resolve().then(() => {
      try {
        const v: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
        if (Array.isArray(v) && v.every((b) => typeof b === "string"))
          setGuest(v);
      } catch {
        report("Favorite books are available for this visit only.");
      }
    });
  }, [snapshot]);
  const profile = snapshot?.profile;
  const all = profile?.preferred_books ?? guest;
  const list = activeSubjects(useVault().data),
    config = lookup(subject, list);
  const books = preferred(
    all,
    subject,
    grade,
    config,
    list.flatMap((c) => c.defaultBooks),
  );
  if (
    config?.isCustom &&
    !books.selectedBooks.length &&
    config.defaultBooks[0] !== "School Textbook / Notes"
  )
    books.selectedBooks = config.defaultBooks.slice(0, 2);
  function remember(p: Preferences) {
    if (!styleShape.bookPreferences.safeParse(p).success) return;
    const known = availableBooks(subject, grade, config);
    const incoming = names(p);
    const previous = all.filter(
      (b) => !known.includes(b) && !names(books).includes(b),
    );
    const merged = Array.from(new Set([...incoming, ...previous]));
    if (JSON.stringify(all) === JSON.stringify(merged)) return;
    if (profile) {
      if (merged.length > 15) {
        report(
          "Your profile already has 15 favorites. Edit your profile to make room.",
        );
        return;
      }
      saveProfile({ ...profile, preferred_books: merged });
    } else {
      setGuest(merged);
      try {
        localStorage.setItem(key, JSON.stringify(merged));
      } catch {
        report("Favorite books are available for this visit only.");
      }
    }
  }
  return { books, remember, warning };
}
