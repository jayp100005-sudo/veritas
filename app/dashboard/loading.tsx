export default function DashboardLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading dashboard"
      className="dashboard-shell min-h-screen"
    >
      <div className="skeleton-shimmer dashboard-sidebar bg-card border-border fixed inset-y-0 left-0 hidden w-[252px] border-r lg:block" />
      <div className="lg:ml-[252px]">
        <div className="skeleton-shimmer border-border bg-card h-[76px] border-b" />
        <div className="mx-auto max-w-[1500px] space-y-6 px-5 py-8 sm:px-8 lg:px-10">
          <div className="skeleton-shimmer bg-muted h-24 max-w-md rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="skeleton-shimmer bg-muted h-32 rounded-2xl" />
            <div className="skeleton-shimmer bg-muted h-32 rounded-2xl" />
            <div className="skeleton-shimmer bg-muted h-32 rounded-2xl" />
          </div>
          <div className="skeleton-shimmer bg-muted h-80 rounded-2xl" />
        </div>
      </div>
    </main>
  );
}
