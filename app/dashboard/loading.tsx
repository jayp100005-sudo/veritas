export default function DashboardLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading dashboard"
      className="dashboard-shell min-h-screen"
    >
      <div className="dashboard-sidebar bg-card border-border fixed inset-y-0 left-0 hidden w-[252px] animate-pulse border-r lg:block" />
      <div className="lg:ml-[252px]">
        <div className="border-border bg-card h-[76px] animate-pulse border-b" />
        <div className="mx-auto max-w-[1500px] space-y-6 px-5 py-8 sm:px-8 lg:px-10">
          <div className="bg-muted h-24 max-w-md animate-pulse rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="bg-muted h-32 animate-pulse rounded-2xl" />
            <div className="bg-muted h-32 animate-pulse rounded-2xl" />
            <div className="bg-muted h-32 animate-pulse rounded-2xl" />
          </div>
          <div className="bg-muted h-80 animate-pulse rounded-2xl" />
        </div>
      </div>
    </main>
  );
}
