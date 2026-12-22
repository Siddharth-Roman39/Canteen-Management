function SkeletonLoader({ variant = 'cards', count = 6 }) {
  if (variant === 'table') {
    return (
      <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] bg-[#F8FAFC]">
          <div className="h-4 bg-slate-200 rounded w-1/3 animate-pulse" />
        </div>
        <div className="divide-y divide-[#E5E7EB]">
          {Array.from({ length: count }).map((_, idx) => (
            <div key={idx} className="p-4 flex items-center gap-4 animate-pulse">
              <div className="w-12 h-12 rounded-lg bg-slate-200 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-slate-200 rounded w-1/4" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
              </div>
              <div className="h-6 bg-slate-200 rounded w-20" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (variant === 'stats') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white rounded-xl border border-[#E5E7EB] p-5 animate-pulse"
          >
            <div className="h-3 bg-slate-200 rounded w-1/2 mb-3" />
            <div className="h-7 bg-slate-200 rounded w-1/3 mb-2" />
            <div className="h-3 bg-slate-100 rounded w-2/3" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden animate-pulse"
        >
          <div className="h-44 bg-slate-200" />
          <div className="p-4 space-y-3">
            <div className="h-4 bg-slate-200 rounded w-2/3" />
            <div className="h-3 bg-slate-100 rounded w-full" />
            <div className="h-3 bg-slate-100 rounded w-4/5" />
            <div className="flex justify-between items-center pt-2">
              <div className="h-5 bg-slate-200 rounded w-16" />
              <div className="h-9 bg-slate-200 rounded w-28" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default SkeletonLoader
