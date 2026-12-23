export default function ApiKeysLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading API keys"
      className="dashboard-shell min-h-screen"
    >
      <div className="border-border bg-card h-[76px] animate-pulse border-b" />
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-7">
        <div className="bg-muted h-20 w-80 max-w-full animate-pulse rounded-2xl" />
        <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
          <div className="bg-muted h-72 animate-pulse rounded-2xl" />
          <div className="bg-muted h-48 animate-pulse rounded-2xl" />
        </div>
        <div className="bg-muted h-64 animate-pulse rounded-2xl" />
      </div>
    </main>
  );
}
