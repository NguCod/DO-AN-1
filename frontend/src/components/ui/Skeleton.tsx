export function SkeletonCard() {
  return (
    <div className="group rounded-2xl bg-zinc-900/80 border border-zinc-800/80 overflow-hidden h-full flex flex-col animate-pulse">
      <div className="aspect-square w-full bg-zinc-800/50 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
      </div>
      <div className="p-4 flex flex-col flex-1 space-y-3">
        <div className="h-3 w-1/4 bg-zinc-800/50 rounded" />
        <div className="h-4 w-3/4 bg-zinc-800/50 rounded" />
        <div className="h-4 w-1/2 bg-zinc-800/50 rounded mt-auto" />
        <div className="h-10 w-full bg-zinc-800/50 rounded-xl" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonStat() {
  return (
    <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 p-6 text-center animate-pulse">
      <div className="w-14 h-14 mx-auto mb-3 bg-zinc-800/50 rounded-full" />
      <div className="h-8 w-1/2 mx-auto mb-2 bg-zinc-800/50 rounded" />
      <div className="h-4 w-3/4 mx-auto bg-zinc-800/50 rounded" />
    </div>
  );
}

export function SkeletonStats({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {Array.from({ length: count }, (_, i) => (
        <SkeletonStat key={i} />
      ))}
    </div>
  );
}