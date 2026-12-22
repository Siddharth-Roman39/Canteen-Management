import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '../common/Modal'
import Input from '../common/Input'
import Select from '../common/Select'
import Button from '../common/Button'

const INITIAL_STATE = {
  name: '',
  email: '',
  role: 'staff',
  password: '',
  confirmPassword: ''
}

function AddUserFormContent({ onClose, onSubmit, submitting, setSubmitting }) {
  const [formData, setFormData] = useState(INITIAL_STATE)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const nextErrors = {}

    if (!formData.name.trim() || formData.name.trim().length < 2) {
      nextErrors.name = 'Full name must be at least 2 characters.'
    }

    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!['staff', 'admin'].includes(formData.role)) {
      nextErrors.role = 'Role must be Staff or Admin.'
    }

    if (formData.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.'
    } else if (new TextEncoder().encode(formData.password).length > 72) {
      nextErrors.password = 'Password is too long (max 72 bytes).'
    }

    if (formData.confirmPassword !== formData.password) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    try {
      await onSubmit({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        role: formData.role,
        password: formData.password,
        confirmPassword: formData.confirmPassword
      })
      onClose()
    } catch (error) {
      toast.error(
        error.response?.data?.message || 'Unable to create user account'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Full Name"
        value={formData.name}
        onChange={(e) => {
          setFormData({ ...formData, name: e.target.value })
          setErrors((prev) => ({ ...prev, name: '' }))
        }}
        placeholder="Enter full name"
        error={errors.name}
        required
      />

      <Input
        label="Email Address"
        type="email"
        value={formData.email}
        onChange={(e) => {
          setFormData({ ...formData, email: e.target.value })
          setErrors((prev) => ({ ...prev, email: '' }))
        }}
        placeholder="name@college.edu"
        error={errors.email}
        required
      />

      <Select
        label="Account Role"
        value={formData.role}
        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
        options={[
          { value: 'staff', label: 'Staff' },
          { value: 'admin', label: 'Admin' }
        ]}
        error={errors.role}
        required
      />

      <Input
        label="Temporary Password"
        type={showPassword ? 'text' : 'password'}
        value={formData.password}
        onChange={(e) => {
          setFormData({ ...formData, password: e.target.value })
          setErrors((prev) => ({ ...prev, password: '' }))
        }}
        placeholder="Minimum 8 characters"
        error={errors.password}
        required
        rightElement={
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="text-[#64748B] hover:text-[#1F2937]"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        }
      />

      <Input
        label="Confirm Temporary Password"
        type={showPassword ? 'text' : 'password'}
        value={formData.confirmPassword}
        onChange={(e) => {
          setFormData({ ...formData, confirmPassword: e.target.value })
          setErrors((prev) => ({ ...prev, confirmPassword: '' }))
        }}
        placeholder="Re-enter temporary password"
        error={errors.confirmPassword}
        required
      />

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          Create Account
        </Button>
      </div>
    </form>
  )
}

function AddUserModal({ isOpen, onClose, onSubmit }) {
  const [submitting, setSubmitting] = useState(false)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Staff or Admin Account"
      subtitle="The user will be required to change this temporary password on first login."
      size="md"
      closeDisabled={submitting}
    >
      {isOpen && (
        <AddUserFormContent
          onClose={onClose}
          onSubmit={onSubmit}
          submitting={submitting}
          setSubmitting={setSubmitting}
        />
      )}
    </Modal>
  )
}

export default AddUserModal
