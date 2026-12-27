"use client";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
export default function Template({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const path = usePathname();
  if (path === "/test" || path === "/upload")
    return <div className="route-content">{children}</div>;
  return (
    <motion.div
      className="route-content"
      initial={false}
      animate={reduced ? undefined : { opacity: [0.95, 1] }}
      transition={{ duration: 0.18 }}
    >
      {children}
    </motion.div>
  );
}
