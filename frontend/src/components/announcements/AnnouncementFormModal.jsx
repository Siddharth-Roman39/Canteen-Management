import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '../common/Modal'
import Input from '../common/Input'
import Select from '../common/Select'
import Textarea from '../common/Textarea'
import Button from '../common/Button'
import ImageUpload from '../common/ImageUpload'
import AvailabilityToggle from '../common/AvailabilityToggle'
import { ANNOUNCEMENT_PRIORITIES } from '../../services/announcementService'

const formatDateInput = (dateVal) => {
  if (!dateVal) return ''
  const d = new Date(dateVal)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

function AnnouncementFormContent({
  initialAnnouncement,
  isAdmin,
  onClose,
  onSubmit,
  submitting,
  setSubmitting
}) {
  const isEditing = Boolean(initialAnnouncement)

  const [title, setTitle] = useState(initialAnnouncement?.title || '')
  const [description, setDescription] = useState(
    initialAnnouncement?.description || ''
  )
  const [priority, setPriority] = useState(
    initialAnnouncement?.priority || 'medium'
  )
  const [expiresAt, setExpiresAt] = useState(
    formatDateInput(initialAnnouncement?.expiresAt)
  )
  const [isPublished, setIsPublished] = useState(
    initialAnnouncement?.isPublished !== undefined
      ? initialAnnouncement.isPublished
      : true
  )
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [removeExistingImage, setRemoveExistingImage] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const handleFileSelect = (file) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setRemoveExistingImage(false)
  }

  const handleRemoveImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setSelectedFile(null)
    setPreviewUrl('')
    setRemoveExistingImage(true)
  }

  const validate = () => {
    const next = {}
    if (!title.trim() || title.trim().length < 3) {
      next.title = 'Title must be at least 3 characters.'
    }
    if (!description.trim() || description.trim().length < 5) {
      next.description = 'Description must be at least 5 characters.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('title', title.trim())
      formData.append('description', description.trim())
      formData.append('priority', priority)
      if (expiresAt) {
        formData.append('expiresAt', `${expiresAt}T23:59:59+05:30`)
      } else if (isEditing) {
        formData.append('expiresAt', '')
      }

      if (isAdmin) {
        formData.append('isPublished', String(isPublished))
      }

      if (selectedFile) {
        formData.append('image', selectedFile)
      } else if (isEditing && removeExistingImage) {
        formData.append('removeImage', 'true')
      }

      await onSubmit(formData)
      onClose()
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          `Unable to ${isEditing ? 'update' : 'create'} announcement`
      )
    } finally {
      setSubmitting(false)
    }
  }

  const hasImage = Boolean(
    previewUrl || (initialAnnouncement?.imageUrl && !removeExistingImage)
  )

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Title"
        value={title}
        onChange={(e) => {
          setTitle(e.target.value.slice(0, 120))
          setErrors((p) => ({ ...p, title: '' }))
        }}
        placeholder="e.g., Special Menu Tomorrow"
        hint={`${title.length}/120 characters`}
        error={errors.title}
        required
      />

      <Textarea
        label="Description"
        value={description}
        onChange={(e) => {
          setDescription(e.target.value.slice(0, 2000))
          setErrors((p) => ({ ...p, description: '' }))
        }}
        placeholder="Write announcement details..."
        rows={4}
        hint={`${description.length}/2000 characters`}
        error={errors.description}
        required
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label="Priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          options={ANNOUNCEMENT_PRIORITIES}
          required
        />

        <Input
          label="Expiry Date (Optional)"
          type="date"
          value={expiresAt}
          onChange={(e) => setExpiresAt(e.target.value)}
          hint="Leave blank if announcement does not expire."
        />
      </div>

      <div className="space-y-2">
        <ImageUpload
          label="Announcement Image (Optional)"
          existingImageUrl={
            removeExistingImage ? '' : initialAnnouncement?.imageUrl || ''
          }
          previewUrl={previewUrl}
          onFileSelect={handleFileSelect}
          onClearSelection={() => {
            if (previewUrl) URL.revokeObjectURL(previewUrl)
            setSelectedFile(null)
            setPreviewUrl('')
          }}
        />
        {hasImage && (
          <button
            type="button"
            onClick={handleRemoveImage}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] hover:underline"
          >
            <X className="w-3.5 h-3.5" />
            Remove image
          </button>
        )}
      </div>

      {isAdmin && (
        <div className="flex items-center justify-between p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
          <div>
            <p className="text-sm font-medium text-[#1F2937]">
              Publish immediately
            </p>
            <p className="text-xs text-[#64748B]">
              Turn off to save as an unpublished draft.
            </p>
          </div>
          <AvailabilityToggle
            checked={isPublished}
            onChange={setIsPublished}
            label="Publish immediately"
          />
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {isEditing
            ? 'Save Changes'
            : isAdmin && !isPublished
            ? 'Save as Draft'
            : 'Publish Announcement'}
        </Button>
      </div>
    </form>
  )
}

function AnnouncementFormModal({
  isOpen,
  onClose,
  initialAnnouncement = null,
  isAdmin = false,
  onSubmit
}) {
  const [submitting, setSubmitting] = useState(false)
  const isEditing = Boolean(initialAnnouncement)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Announcement' : 'Create Announcement'}
      subtitle={
        isEditing
          ? 'Update announcement details, priority, or image.'
          : 'Share an update with students and staff.'
      }
      size="md"
      closeDisabled={submitting}
    >
      {isOpen && (
        <AnnouncementFormContent
          key={initialAnnouncement?._id || 'new'}
          initialAnnouncement={initialAnnouncement}
          isAdmin={isAdmin}
          onClose={onClose}
          onSubmit={onSubmit}
          submitting={submitting}
          setSubmitting={setSubmitting}
        />
      )}
    </Modal>
  )
}

export default AnnouncementFormModal
