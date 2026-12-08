export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse space-y-6">
      <div className="h-3 w-24 rounded-full bg-muted" />
      <div className="h-10 w-72 max-w-full rounded-full bg-muted" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 rounded-table bg-muted" />
        ))}
      </div>
      <div className="h-64 rounded-table bg-muted" />
    </div>
  );
}
