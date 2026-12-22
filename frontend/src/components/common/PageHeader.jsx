function PageHeader({ title, description, actions = null }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937] tracking-tight">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-[#64748B] mt-1">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  )
}

export default PageHeader
