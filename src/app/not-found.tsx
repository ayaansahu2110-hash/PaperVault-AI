import Link from "next/link";
import { FileQuestion } from "lucide-react";
export const metadata = { title: "Page not found — PaperVault AI" };
export default function NotFound() {
  return (
    <section className="card p-8 sm:p-12 mx-auto max-w-xl text-center space-y-5">
      <FileQuestion aria-hidden className="mx-auto text-primary" size={42} />
      <p className="text-muted font-mono">404</p>
      <h1>Page not found</h1>
      <p className="text-muted">
        This link may be outdated. Return to your workspace or explore the
        evaluation lab.
      </p>
      <div className="flex justify-center items-center flex-wrap gap-5">
        <Link className="btn" href="/">
          Dashboard
        </Link>
        <Link className="quiet" href="/evaluation">
          Impact &amp; Eval
        </Link>
      </div>
    </section>
  );
}
