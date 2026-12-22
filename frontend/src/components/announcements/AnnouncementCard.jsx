import { useState } from 'react'
import { Calendar, Eye, Megaphone } from 'lucide-react'
import PriorityBadge from './PriorityBadge'
import StatusBadge from '../common/StatusBadge'
import Button from '../common/Button'
import { formatDate, resolveAssetUrl } from '../../utils/formatters'

function AnnouncementCard({
  announcement,
  onView,
  showStatus = false,
  actions = null
}) {
  const [imgError, setImgError] = useState(false)
  const imageSrc = resolveAssetUrl(announcement.imageUrl)

  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden shadow-2xs hover:shadow-sm transition-shadow flex flex-col">
      {imageSrc && !imgError ? (
        <div className="h-44 bg-[#F8FAFC] overflow-hidden border-b border-[#E5E7EB]">
          <img
            src={resolveAssetUrl(announcement.imageUrl, { width: 800 })}
            alt={announcement.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className="h-24 bg-[#F8FAFC] border-b border-[#E5E7EB] flex items-center justify-center text-[#CBD5E1]">
          <Megaphone className="w-8 h-8" />
        </div>
      )}

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <PriorityBadge priority={announcement.priority} />
            {showStatus && (
              <StatusBadge
                label={announcement.isPublished ? 'Published' : 'Draft'}
                variant={announcement.isPublished ? 'success' : 'neutral'}
              />
            )}
          </div>

          <h3 className="font-semibold text-base text-[#1F2937] line-clamp-1">
            {announcement.title}
          </h3>

          <p className="text-sm text-[#64748B] line-clamp-3 whitespace-pre-wrap">
            {announcement.description}
          </p>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#F1F5F9]">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {formatDate(announcement.publishedAt || announcement.createdAt)}
            </span>
            {announcement.expiresAt && (
              <span>Expires {formatDate(announcement.expiresAt)}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {onView && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onView(announcement)}
              >
                <Eye className="w-3.5 h-3.5" />
                View Details
              </Button>
            )}
            {actions}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AnnouncementCard
