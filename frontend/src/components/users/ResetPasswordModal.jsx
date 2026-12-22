import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '../common/Modal'
import Input from '../common/Input'
import Button from '../common/Button'

function ResetPasswordFormContent({
  user,
  onClose,
  onConfirmReset,
  submitting,
  setSubmitting
}) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const nextErrors = {}

    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.'
    } else if (new TextEncoder().encode(password).length > 72) {
      nextErrors.password = 'Password is too long (max 72 bytes).'
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate() || !user) return

    setSubmitting(true)
    try {
      await onConfirmReset(user._id, { password, confirmPassword })
      onClose()
    } catch (error) {
      toast.error(
        error.response?.data?.message || 'Unable to reset password'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="New Temporary Password"
        type={showPassword ? 'text' : 'password'}
        value={password}
        onChange={(e) => {
          setPassword(e.target.value)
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
        value={confirmPassword}
        onChange={(e) => {
          setConfirmPassword(e.target.value)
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
        <Button type="submit" variant="danger" loading={submitting}>
          Reset Password
        </Button>
      </div>
    </form>
  )
}

function ResetPasswordModal({ isOpen, onClose, user, onConfirmReset }) {
  const [submitting, setSubmitting] = useState(false)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reset Staff Password"
      subtitle={
        user
          ? `Set a new temporary password for ${user.name} (${user.email}). Active sessions will be revoked.`
          : ''
      }
      size="sm"
      closeDisabled={submitting}
    >
      {isOpen && (
        <ResetPasswordFormContent
          key={user?._id || 'reset'}
          user={user}
          onClose={onClose}
          onConfirmReset={onConfirmReset}
          submitting={submitting}
          setSubmitting={setSubmitting}
        />
      )}
    </Modal>
  )
}

export default ResetPasswordModal
