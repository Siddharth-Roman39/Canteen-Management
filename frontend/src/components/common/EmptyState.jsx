import { Inbox } from 'lucide-react'

function EmptyState({
  icon: Icon = Inbox,
  title = 'No items found',
  description = 'There is nothing to display right now.',
  action = null
}) {
  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] py-12 px-6 text-center">
      <div className="w-12 h-12 rounded-full bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center mx-auto mb-3 text-[#64748B]">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-[#1F2937]">{title}</h3>
      <p className="text-sm text-[#64748B] mt-1 max-w-md mx-auto">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}

export default EmptyState
