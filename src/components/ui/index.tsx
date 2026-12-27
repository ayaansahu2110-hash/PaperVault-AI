import Link from "next/link";
import type { ReactNode } from "react";
export function Button({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link href={href} className={"btn " + (secondary ? "secondary" : "")}>
      {children}
    </Link>
  );
}
export function Card({ children }: { children: ReactNode }) {
  return <section className="card p-5 sm:p-7">{children}</section>;
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}
