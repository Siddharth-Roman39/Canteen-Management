import { Clock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import { useAuth } from '../../context/AuthContext'

function ComingSoon({
  title,
  description,
  phase = 'a later phase'
}) {
  const navigate = useNavigate()
  const { user } = useAuth()

  return (
    <div>
      <PageHeader title={title} description={description} />

      <div className="bg-white rounded-xl border border-[#E5E7EB] p-8 sm:p-12 text-center max-w-2xl mx-auto mt-6">
        <div className="w-14 h-14 rounded-full bg-red-50 text-[#D32F2F] flex items-center justify-center mx-auto mb-4">
          <Clock className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-semibold text-[#1F2937]">
          {title} — Coming Soon
        </h2>
        <p className="text-sm text-[#64748B] mt-2 leading-relaxed max-w-md mx-auto">
          This module is scheduled for {phase}. Navigation and route protection
          are ready; full functionality will be connected in the upcoming
          release.
        </p>
        <div className="mt-6">
          <Button
            variant="secondary"
            onClick={() => navigate(`/${user?.role || 'student'}/dashboard`)}
          >
            Return to Dashboard
          </Button>
        </div>
      </div>
    </div>
  )
}

export default ComingSoon
