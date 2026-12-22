import { useRef, useState } from 'react'
import { ImagePlus, Upload, X, RotateCcw } from 'lucide-react'
import { resolveAssetUrl } from '../../utils/formatters'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE_BYTES = 5 * 1024 * 1024

function ImageUpload({
  label = 'Food Image',
  existingImageUrl = '',
  previewUrl = '',
  onFileSelect,
  onClearSelection = null,
  error = '',
  required = false
}) {
  const inputRef = useRef(null)
  const [localError, setLocalError] = useState('')
  const [isDragging, setIsDragging] = useState(false)

  const displaySrc =
    previewUrl || (existingImageUrl ? resolveAssetUrl(existingImageUrl) : '')

  const processFile = (file) => {
    if (!file) return

    if (!ALLOWED_TYPES.includes(file.type)) {
      setLocalError('Invalid image format. Only JPEG, PNG, and WebP are allowed.')
      return
    }

    if (file.size > MAX_SIZE_BYTES) {
      setLocalError('Image exceeds maximum file size of 5 MB.')
      return
    }

    setLocalError('')
    onFileSelect(file)
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    processFile(file)
    e.target.value = ''
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    processFile(file)
  }

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-[#1F2937]">
        {label}
        {required && <span className="text-[#DC2626] ml-0.5">*</span>}
      </label>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 rounded-xl border border-dashed transition ${
          isDragging
            ? 'border-[#D32F2F] bg-red-50/40'
            : 'border-[#CBD5E1] bg-[#F8FAFC]'
        }`}
      >
        <div className="w-28 h-24 rounded-lg border border-[#E5E7EB] bg-white overflow-hidden flex items-center justify-center shrink-0">
          {displaySrc ? (
            <img
              src={displaySrc}
              alt="Selected preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImagePlus className="w-7 h-7 text-[#94A3B8]" />
          )}
        </div>

        <div className="flex-1 space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-[#1F2937] hover:bg-[#F8FAFC] transition"
            >
              <Upload className="w-4 h-4 text-[#64748B]" />
              {displaySrc ? 'Replace Image' : 'Select an Image'}
            </button>

            {previewUrl && onClearSelection && (
              <button
                type="button"
                onClick={onClearSelection}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E5E7EB] bg-white text-xs font-medium text-[#64748B] hover:text-[#DC2626] hover:border-red-200 transition"
              >
                {existingImageUrl ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    Cancel Replacement
                  </>
                ) : (
                  <>
                    <X className="w-3.5 h-3.5" />
                    Remove
                  </>
                )}
              </button>
            )}
          </div>

          <p className="text-xs text-[#64748B]">
            Click to upload or drag and drop. JPG, PNG or WebP. Maximum file size: 5 MB.
          </p>
        </div>
      </div>

      {(localError || error) && (
        <p className="text-xs text-[#DC2626]">{localError || error}</p>
      )}
    </div>
  )
}

export default ImageUpload
