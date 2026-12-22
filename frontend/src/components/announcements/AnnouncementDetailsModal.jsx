import { Calendar } from 'lucide-react'
import Modal from '../common/Modal'
import PriorityBadge from './PriorityBadge'
import { formatDateTime, resolveAssetUrl } from '../../utils/formatters'

function AnnouncementDetailsModal({ isOpen, onClose, announcement }) {
  if (!announcement) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={announcement.title}
      size="md"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PriorityBadge priority={announcement.priority} />
          <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
            <Calendar className="w-3.5 h-3.5" />
            Published{' '}
            {formatDateTime(announcement.publishedAt || announcement.createdAt)}
          </span>
        </div>

        {announcement.imageUrl && (
          <div className="rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#F8FAFC]">
            <img
              src={resolveAssetUrl(announcement.imageUrl)}
              alt={announcement.title}
              className="w-full max-h-72 object-cover"
            />
          </div>
        )}

        <p className="text-sm text-[#1F2937] leading-relaxed whitespace-pre-wrap">
          {announcement.description}
        </p>

        {announcement.expiresAt && (
          <p className="text-xs text-[#64748B] pt-2 border-t border-[#E5E7EB]">
            Valid until: {formatDateTime(announcement.expiresAt)}
          </p>
        )}
      </div>
    </Modal>
  )
}

export default AnnouncementDetailsModal
