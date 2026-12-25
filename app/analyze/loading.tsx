import { Card, CardContent } from "@/components/ui/card";

export default function AnalyzeLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading analysis workspace"
      className="workspace-shell min-h-screen"
    >
      <div className="skeleton-shimmer border-border bg-card/70 h-16 border-b" />
      <div className="mx-auto grid max-w-7xl gap-7 px-4 py-8 sm:px-7 lg:grid-cols-[minmax(0,1fr)_300px] lg:py-12">
        <div className="space-y-5">
          <div className="skeleton-shimmer bg-muted h-8 w-64 rounded" />
          <div className="skeleton-shimmer bg-muted h-4 w-96 max-w-full rounded" />
          <Card className="rounded-2xl">
            <CardContent className="space-y-5 p-6">
              <div className="skeleton-shimmer bg-muted h-10 w-40 rounded-xl" />
              <div className="skeleton-shimmer bg-muted h-48 rounded-2xl" />
              <div className="skeleton-shimmer bg-muted h-11 w-40 rounded-xl" />
            </CardContent>
          </Card>
        </div>
        <div className="hidden space-y-4 lg:block">
          <div className="skeleton-shimmer bg-muted h-44 rounded-2xl" />
          <div className="skeleton-shimmer bg-muted h-56 rounded-2xl" />
        </div>
      </div>
    </main>
  );
}
