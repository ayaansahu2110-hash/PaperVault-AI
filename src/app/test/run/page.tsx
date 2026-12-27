"use client";
import { SnapshotSkeleton } from "@/components/ui/SnapshotSkeleton";
import { useVault } from "@/components/Shell";
import { TestRunner } from "@/components/test/TestRunner";
import { Button } from "@/components/ui";
export default function Run() {
  const { restored, data } = useVault();
  if (!restored) return <SnapshotSkeleton />;
  return data.active ? (
    <TestRunner key={data.active.id} exam={data.active} />
  ) : (
    <Button href="/test">Return to builder</Button>
  );
}
