"use client";
import { useAccount } from "@/components/account/AccountProvider";
import { Profile } from "@/components/diagnostics/Profile";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Atom,
  FlaskConical,
  Dna,
  Calculator,
  Plus,
  ClipboardList,
  Sparkles,
} from "lucide-react";
import { activeSubjects, subjectStyle } from "@/lib/subjects";
import { BookOpen } from "lucide-react";
import { WorkspaceSubjects } from "@/components/ui/AddSubjectModal";
import { useVault } from "@/components/Shell";
import { Button } from "@/components/ui";
import { Recent } from "@/components/vault/Recent";
import { DemoBar, Mastery } from "@/components/dashboard/Mastery";
const icons = new Map([
  ["Mathematics", Calculator],
  ["Physics", Atom],
  ["Chemistry", FlaskConical],
  ["Biology", Dna],
]);
export default function Dashboard() {
  const profile = useAccount().snapshot?.profile;
  const { data, mode, identity } = useVault();
  const { questions, batches, attempts } = data;
  return (
    <>
      {!profile && <DemoBar />}
      <section className="hero">
        <div className="relative z-10">
          <div className="eyebrow">
            <Sparkles size={16} />{" "}
            {!profile && mode === "demo" ? (
              <>
                <span className="rounded-full px-2 bg-indigo-600 text-white">
                  Demo Mode
                </span>{" "}
                Demo Student · Class 10 · CBSE
              </>
            ) : (
              <>
                Class {identity.class_level} · {identity.board}
              </>
            )}
          </div>
          <h1>Welcome back, {identity.full_name}!</h1>
          <p>
            You have <b>{questions.length} questions</b> across{" "}
            <b>{new Set(questions.map((q) => q.subject)).size} subjects</b> in
            your vault.
          </p>
          <div className="flex gap-3 mt-6">
            <Button href="/test">
              <ClipboardList />
              Take Test
            </Button>
            <Button href="/upload" secondary>
              <Plus />
              Upload
            </Button>
          </div>
        </div>
      </section>

      <Profile attempts={attempts ?? []} />
      <div className="heading">
        <h2>My subjects</h2>
        <Link href="/vault">
          View vault <ArrowRight />
        </Link>
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-4 md:grid-cols-4 gap-3 sm:gap-4">
        {activeSubjects(data).map(({ name: s }) => {
          const Icon = icons.get(s) ?? BookOpen,
            qs = questions.filter((q) => q.subject === s);
          return (
            <motion.div
              key={s}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.18 }}
            >
              <Link
                href={"/vault?subject=" + encodeURIComponent(s)}
                className="card tile"
                style={subjectStyle(s, data.subjects)}
              >
                <div className="flex items-start justify-between">
                  <span className="symbol">
                    <Icon size={24} />
                  </span>
                  <ArrowUpRight className="text-muted" size={17} />
                </div>
                <h3>{s}</h3>
                <div className="text-muted text-[13px]">
                  {qs.length} questions <span className="mx-0.5">·</span>{" "}
                  {new Set(qs.map((q) => q.chapter)).size} chapters
                </div>
              </Link>
            </motion.div>
          );
        })}
        <WorkspaceSubjects />
      </div>
      <Mastery />
      <div className="heading">
        <h2>Recent uploads</h2>
        <Link href="/vault?uploads=all">
          View all <ArrowRight />
        </Link>
      </div>
      <Recent batches={batches.slice(0, 4)} />
    </>
  );
}
