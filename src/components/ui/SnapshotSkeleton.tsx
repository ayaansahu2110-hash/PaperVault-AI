export function SnapshotSkeleton() {
  return (
    <div className="p-6 space-y-5 motion-safe:animate-pulse" role="status">
      <span className="sr-only">Restoring saved test…</span>
      <div className="h-8 w-48 rounded-xl bg-muted/15" />
      <div className="h-44 rounded-2xl bg-muted/10" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-32 rounded-2xl bg-muted/10" />
        ))}
      </div>
    </div>
  );
}
