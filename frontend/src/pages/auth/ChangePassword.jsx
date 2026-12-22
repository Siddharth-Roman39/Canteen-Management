import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ArrowLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import AuthLayout from '../../layouts/AuthLayout'
import { useAuth } from '../../context/AuthContext'

function ChangePassword() {
  const { user, changePassword, logout } = useAuth()
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [showPasswords, setShowPasswords] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (formData.newPassword.length < 8) {
      toast.error('New password must have at least 8 characters')
      return
    }

    if (new TextEncoder().encode(formData.newPassword).length > 72) {
      toast.error('New password is too long')
      return
    }

    if (formData.newPassword !== formData.confirmPassword) {
      toast.error('New passwords do not match')
      return
    }

    setSubmitting(true)
    try {
      const response = await changePassword(formData)
      toast.success(response.message || 'Password changed successfully')
      navigate(`/${response.user?.role || user?.role}/dashboard`, {
        replace: true
      })
    } catch (error) {
      toast.error(
        error.response?.data?.message || 'Unable to change password'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Change Password"
      subtitle={
        user?.mustChangePassword
          ? 'You must set a new password before continuing.'
          : 'Update your account password.'
      }
    >
      {user?.mustChangePassword && (
        <div className="mb-5 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
          Your account is using a temporary password. Please create a new
          password to access your dashboard.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1.5">
            Current Password
          </label>
          <input
            type={showPasswords ? 'text' : 'password'}
            name="currentPassword"
            value={formData.currentPassword}
            onChange={handleChange}
            placeholder="Enter current password"
            autoComplete="current-password"
            className="form-input"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">
            New Password
          </label>
          <div className="relative">
            <input
              type={showPasswords ? 'text' : 'password'}
              name="newPassword"
              value={formData.newPassword}
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              className="form-input pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setShowPasswords((prev) => !prev)}
              aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]"
            >
              {showPasswords ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">
            Confirm New Password
          </label>
          <input
            type={showPasswords ? 'text' : 'password'}
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter new password"
            autoComplete="new-password"
            className="form-input"
            required
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="primary-button"
        >
          {submitting ? 'Updating Password...' : 'Update Password'}
        </button>
      </form>

      <div className="mt-5 flex items-center justify-between text-sm">
        {!user?.mustChangePassword ? (
          <button
            type="button"
            onClick={() => navigate(`/${user?.role}/dashboard`)}
            className="inline-flex items-center gap-1.5 text-[#64748B] hover:text-[#1F2937]"
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </button>
        ) : (
          <span />
        )}

        <button
          type="button"
          onClick={() => {
            logout()
            navigate('/login', { replace: true })
          }}
          className="text-[#D32F2F] font-medium hover:underline"
        >
          Sign out
        </button>
      </div>
    </AuthLayout>
  )
}

export default ChangePassword
