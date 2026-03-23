export default function LoadingSkeleton({ variant = "card" }: { variant?: "card" | "timeline" | "gallery" }) {
  if (variant === "timeline") {
    return (
      <div className="space-y-8 max-w-3xl mx-auto px-4 py-10">
        {[1, 2, 3].map((i) => (
          <div key={i} className="pl-16 relative">
            <div className="absolute left-4 top-4 w-5 h-5 rounded-full skeleton-shimmer" />
            <div className="rounded-2xl p-5 space-y-3 glass-card">
              <div className="h-3 w-28 rounded-full skeleton-shimmer" />
              <div className="h-5 w-48 rounded-full skeleton-shimmer" />
              <div className="h-3 w-full rounded-full skeleton-shimmer" />
              <div className="flex gap-2">
                <div className="h-20 w-20 rounded-xl skeleton-shimmer" />
                <div className="h-20 w-20 rounded-xl skeleton-shimmer" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === "gallery") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="rounded-2xl overflow-hidden glass-card">
            <div className="aspect-[4/3] skeleton-shimmer" />
            <div className="p-5 space-y-3">
              <div className="h-3 w-24 rounded-full skeleton-shimmer" />
              <div className="h-5 w-36 rounded-full skeleton-shimmer" />
              <div className="h-3 w-full rounded-full skeleton-shimmer" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex gap-6 overflow-hidden">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="min-w-[300px] rounded-2xl overflow-hidden glass-card flex-shrink-0">
          <div className="aspect-[3/2] skeleton-shimmer" />
          <div className="p-4 space-y-2">
            <div className="h-4 w-32 rounded-full skeleton-shimmer" />
            <div className="h-3 w-24 rounded-full skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}
