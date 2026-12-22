import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Modal from '../common/Modal'
import Input from '../common/Input'
import Select from '../common/Select'
import Textarea from '../common/Textarea'
import Button from '../common/Button'
import ImageUpload from '../common/ImageUpload'
import AvailabilityToggle from '../common/AvailabilityToggle'
import { MENU_CATEGORIES } from '../../services/menuService'

const INITIAL_FORM = {
  name: '',
  description: '',
  category: 'Snacks',
  price: '',
  isAvailable: true
}

function MenuFormContent({ initialItem, onClose, onSubmit, submitting, setSubmitting }) {
  const isEditing = Boolean(initialItem)

  const [formData, setFormData] = useState(() =>
    initialItem
      ? {
          name: initialItem.name || '',
          description: initialItem.description || '',
          category: initialItem.category || 'Snacks',
          price:
            initialItem.price !== undefined ? String(initialItem.price) : '',
          isAvailable:
            initialItem.isAvailable !== undefined
              ? initialItem.isAvailable
              : true
        }
      : INITIAL_FORM
  )
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handleFileSelect = (file) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setErrors((prev) => ({ ...prev, image: '' }))
  }

  const validate = () => {
    const nextErrors = {}

    if (!formData.name.trim() || formData.name.trim().length < 2) {
      nextErrors.name = 'Item name must be at least 2 characters.'
    }

    if (
      !formData.description.trim() ||
      formData.description.trim().length < 5
    ) {
      nextErrors.description = 'Description must be at least 5 characters.'
    }

    const priceNum = Number(formData.price)
    if (
      !formData.price ||
      !Number.isFinite(priceNum) ||
      priceNum <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(formData.price.trim())
    ) {
      nextErrors.price =
        'Enter a valid positive price (up to 2 decimal places).'
    }

    if (!MENU_CATEGORIES.includes(formData.category)) {
      nextErrors.category = 'Select a valid category.'
    }

    if (!isEditing && !selectedFile) {
      nextErrors.image = 'Please upload a food image.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    try {
      const payload = new FormData()
      payload.append('name', formData.name.trim())
      payload.append('description', formData.description.trim())
      payload.append('category', formData.category)
      payload.append('price', formData.price.trim())
      payload.append('isAvailable', String(formData.isAvailable))

      if (selectedFile) {
        payload.append('image', selectedFile)
      }

      await onSubmit(payload)
      onClose()
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          `Unable to ${isEditing ? 'update' : 'create'} menu item`
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Item Name"
        name="name"
        value={formData.name}
        onChange={(e) => {
          setFormData({ ...formData, name: e.target.value })
          setErrors((prev) => ({ ...prev, name: '' }))
        }}
        placeholder="e.g., Masala Dosa"
        error={errors.name}
        required
      />

      <Textarea
        label="Description"
        name="description"
        value={formData.description}
        onChange={(e) => {
          setFormData({ ...formData, description: e.target.value })
          setErrors((prev) => ({ ...prev, description: '' }))
        }}
        placeholder="Short description of the dish"
        rows={3}
        error={errors.description}
        required
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label="Category"
          name="category"
          value={formData.category}
          onChange={(e) =>
            setFormData({ ...formData, category: e.target.value })
          }
          options={MENU_CATEGORIES.map((cat) => ({
            value: cat,
            label: cat
          }))}
          error={errors.category}
          required
        />

        <Input
          label="Price (INR)"
          name="price"
          type="number"
          step="0.01"
          min="0.01"
          value={formData.price}
          onChange={(e) => {
            setFormData({ ...formData, price: e.target.value })
            setErrors((prev) => ({ ...prev, price: '' }))
          }}
          placeholder="e.g., 60"
          error={errors.price}
          required
        />
      </div>

      <ImageUpload
        label="Item Image"
        existingImageUrl={initialItem?.imageUrl || ''}
        previewUrl={previewUrl}
        onFileSelect={handleFileSelect}
        onClearSelection={() => {
          if (previewUrl) URL.revokeObjectURL(previewUrl)
          setSelectedFile(null)
          setPreviewUrl('')
        }}
        error={errors.image}
        required={!isEditing}
      />

      <div className="flex items-center justify-between p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
        <div>
          <p className="text-sm font-medium text-[#1F2937]">
            Available for ordering
          </p>
          <p className="text-xs text-[#64748B]">
            Students can see and order available items.
          </p>
        </div>
        <AvailabilityToggle
          checked={formData.isAvailable}
          onChange={(val) => setFormData({ ...formData, isAvailable: val })}
          label="Toggle item availability"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {isEditing ? 'Save Changes' : 'Create Item'}
        </Button>
      </div>
    </form>
  )
}

function MenuFormModal({ isOpen, onClose, initialItem = null, onSubmit }) {
  const [submitting, setSubmitting] = useState(false)
  const isEditing = Boolean(initialItem)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Menu Item' : 'Add Menu Item'}
      subtitle={
        isEditing
          ? 'Update item details, price, or image.'
          : 'Create a new dish for the canteen menu.'
      }
      size="md"
      closeDisabled={submitting}
    >
      {isOpen && (
        <MenuFormContent
          key={initialItem?._id || 'new'}
          initialItem={initialItem}
          onClose={onClose}
          onSubmit={onSubmit}
          submitting={submitting}
          setSubmitting={setSubmitting}
        />
      )}
    </Modal>
  )
}

export default MenuFormModal
