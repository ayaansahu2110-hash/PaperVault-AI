"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { Welcome } from "./account/Welcome";
import { guestProfile, student, type Guest } from "@/lib/guest";
import { AccountProvider, useAccount } from "./account/AccountProvider";
import {
  AccountButton,
  AccountDialog,
  SyncBanner,
} from "./account/AccountControls";
import { ThemeProvider, useTheme } from "next-themes";
import { AiSettingsModal } from "./ui/AiSettingsModal";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  FolderOpen,
  CloudUpload,
  ClipboardList,
  PanelLeft,
  Search,
  Moon,
  Sun,
  Layers,
  Cloud,
  HardDrive,
  Menu,
  X,
  History,
  FlaskConical,
} from "lucide-react";
import { activeSubjects, subjectStyle } from "@/lib/subjects";
import { type Vault } from "@/lib/types";
import { seedData } from "@/lib/seedData";
import { StudyCoachWidget } from "./assistant/StudyCoachWidget";
import { JudgeTour } from "./ui/JudgeTour";
import {
  activeWorkspace,
  type Workspace as WorkspaceMode,
  repository,
  withDemoHistory,
} from "@/lib/storage";
const context = createContext<{
  identity: Guest;
  data: Vault;
  save: (v: Vault) => Promise<void>;
  local: boolean;
  restored: boolean;
  touring: boolean;
  startTour: () => void;
  mode: WorkspaceMode;
  switchWorkspace: (next: WorkspaceMode) => Promise<void>;
} | null>(null);
export function useVault() {
  const v = useContext(context);
  if (!v) throw Error("Missing workspace");
  return v;
}
const nav = [
  ["/", "Dashboard", LayoutDashboard],
  ["/vault", "My Vault", FolderOpen],
  ["/upload", "Upload", CloudUpload],
  ["/test", "Take Test", ClipboardList],
  ["/results", "Test history", History],
  ["/evaluation", "Impact & Eval", FlaskConical],
] as const;
type ShellProps = {
  children: React.ReactNode;
};
export function Shell({ children }: ShellProps) {
  return (
    <ThemeProvider
      disableTransitionOnChange
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
    >
      <AccountProvider>
        <Workspace>{children}</Workspace>
      </AccountProvider>
    </ThemeProvider>
  );
}
function Workspace({ children }: ShellProps) {
  const path = usePathname(),
    params = useSearchParams(),
    router = useRouter();
  const account = useAccount();
  const [welcome, showWelcome] = useState(false);
  const [personal, identify] = useState(student);
  const [dialog, showDialog] = useState(false);
  function openAccount() {
    setOpen(false);
    showDialog(true);
  }
  const [tour, tourFor] = useState("");
  const closeTour = useCallback(() => tourFor(""), []);
  const [mode, setMode] = useState<WorkspaceMode>("main");
  const [switchError, setSwitchError] = useState(false);
  const [restored, ready] = useState(false);
  const [guest, setData] = useState<Vault>(() => seedData(0)),
    [local, setLocal] = useState(true);
  const data = account.snapshot?.vault ?? guest;
  const [open, setOpen] = useState(false),
    [collapsed, setCollapsed] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    Promise.resolve()
      .then(async () => {
        showWelcome(!localStorage.getItem("pv_onboarded"));
        try {
          identify(
            guestProfile(
              JSON.parse(localStorage.getItem("pv_guest") || "null"),
            ),
          );
        } catch {
          /* Ignore invalid local preferences */
        }
        const current =
          sessionStorage.getItem(activeWorkspace) ??
          localStorage.getItem(activeWorkspace);
        const initial =
          current === "blank" || current === "demo" ? current : "main";
        const saved = await repository.load(initial);
        setMode(initial);
        setData(saved);
      })
      .catch(() => {
        setLocal(false);
        setData(seedData());
      })
      .finally(() => ready(true));
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search.current?.focus();
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  async function switchWorkspace(next: WorkspaceMode) {
    if (account.snapshot || !local || !restored) return;
    try {
      const snapshot = await repository.load(next);
      if (next === "demo") await repository.save(snapshot, next);
      sessionStorage.setItem(activeWorkspace, next);
      localStorage.setItem(activeWorkspace, next);
      setData(snapshot);
      setMode(next);
      setSwitchError(false);
      closeTour();
    } catch {
      setSwitchError(true);
    }
  }
  async function startTour() {
    if (account.snapshot) return;
    const snapshot = withDemoHistory(data);
    if (snapshot !== data) await save(snapshot);
    tourFor(snapshot.attempts![0].id);
  }
  async function save(v: Vault) {
    if (account.snapshot) {
      account.saveVault(v);
      return;
    }
    if (local) {
      try {
        await repository.save(v, mode);
      } catch {
        setLocal(false);
      }
    }
    setData(v);
  }
  return (
    <div
      data-hydrated={restored}
      className={
        path === "/test/run" ? "exam-mode" : collapsed ? "collapsed" : ""
      }
    >
      {open && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={open ? "open" : ""}>
        <div className="flex items-center gap-2.5 h-[78px] px-2">
          <span className="logo">
            <Layers size={24} />
          </span>
          <strong className="text-xl tracking-tight">PaperVault</strong>
          <span className="ai">AI</span>
          <button
            className="ml-auto lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X />
          </button>
        </div>
        <nav onClick={() => setOpen(false)}>
          <p>Workspace</p>
          {nav.map(([url, name, Icon]) => (
            <Link href={url} key={url} className={path === url ? "active" : ""}>
              <Icon size={19} />
              {name}
            </Link>
          ))}
          <p>Subjects</p>
          {activeSubjects(data).map(({ name: s }) => (
            <Link
              key={s}
              href={"/vault?subject=" + encodeURIComponent(s)}
              className={params.get("subject") === s ? "active" : ""}
            >
              <i className="dot" style={subjectStyle(s, data.subjects)} />
              <span className="min-w-0 truncate break-normal" title={s}>
                {s}
              </span>
              <span className="ml-auto shrink-0 text-xs text-muted vault-count">
                {data?.questions.filter((q) => q.subject === s).length}
              </span>
            </Link>
          ))}
        </nav>
        <div className="mt-auto px-1 pb-5 pt-6">
          {!account.snapshot && (
            <div className="flex items-center gap-2 text-xs text-muted mb-4">
              <HardDrive size={16} />
              {local ? "Saved on this device" : "Temporary session only"}
            </div>
          )}
          <AccountButton open={openAccount} side />
        </div>
      </aside>
      <div className="workspace">
        <header>
          <button
            className="hidden lg:block"
            aria-label="Toggle sidebar"
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeft />
          </button>
          <button
            className="lg:hidden"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <span className="border-l pl-5 font-semibold hidden sm:block">
            {nav.find(([url]) => url === path)?.[1] ??
              (path === "/login"
                ? "Student account"
                : path === "/test/run"
                  ? "Test in progress"
                  : /^\/results\/[^/]+$/.test(path)
                    ? "Test results"
                    : "Page not found")}
          </span>
          <form
            key={params.get("q")}
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              router.push(
                "/vault?q=" +
                  encodeURIComponent(search.current?.value.trim() || ""),
              );
            }}
          >
            <Search size={17} />
            <input
              ref={search}
              defaultValue={params.get("q") || ""}
              aria-label="Search your vault"
              placeholder="Search your vault..."
            />
            <kbd>Ctrl K</kbd>
          </form>
          <button
            className="theme"
            aria-label="Toggle light and dark mode"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
          >
            <Moon className="dark:hidden" />
            <Sun className="hidden dark:block" />
          </button>
          <div id="coach-slot" className="shrink-0 empty:hidden" />
          <AiSettingsModal />
          {account.snapshot && (
            <span role="status" className="sync-chip" title={account.status}>
              <Cloud size={15} />
              <span>{account.status}</span>
            </span>
          )}
          <AccountButton open={openAccount} />
        </header>
        <main className="pb-28 lg:pb-24">
          <context.Provider
            value={{
              identity:
                account.snapshot?.profile ??
                (mode === "blank"
                  ? personal
                  : guestProfile(null, mode === "demo")),
              mode,
              switchWorkspace,
              data,
              save,
              local,
              restored,
              startTour,
              touring: !!tour,
            }}
          >
            {restored &&
              welcome &&
              account.authReady &&
              !account.user &&
              !dialog &&
              path !== "/login" && (
                <Welcome
                  login={openAccount}
                  enter={async (profile, demo) => {
                    if (!demo) identify(profile);
                    if (local) {
                      try {
                        if (!demo)
                          localStorage.setItem(
                            "pv_guest",
                            JSON.stringify(profile),
                          );
                        await switchWorkspace(demo ? "demo" : "blank");
                        localStorage.setItem("pv_onboarded", "1");
                      } catch {
                        setLocal(false);
                      }
                    } else {
                      setMode(demo ? "demo" : "blank");
                      setData(
                        demo
                          ? withDemoHistory(seedData())
                          : {
                              ...seedData(),
                              questions: [],
                              batches: [],
                              attempts: [],
                            },
                      );
                    }
                    showWelcome(false);
                  }}
                />
              )}
            <SyncBanner guest={guest} />
            {switchError && (
              <p role="alert">
                Could not switch workspaces. Check available browser storage.
                Your current work is unchanged.
              </p>
            )}
            {!account.snapshot && !local && (
              <p role="alert">
                Storage unavailable. Changes will be lost on reload.
              </p>
            )}
            {children}
            <StudyCoachWidget />
          </context.Provider>
        </main>
        {(dialog || (account.phase === "onboarding" && path !== "/login")) && (
          <AccountDialog close={() => showDialog(false)} />
        )}
        {tour && <JudgeTour attempt={tour} close={closeTour} />}
      </div>
    </div>
  );
}
