import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

import AuthLayout from '../../layouts/AuthLayout'
import { useAuth } from '../../context/AuthContext'

function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  })

  const [showPassword, setShowPassword] =
    useState(false)

  const [submitting, setSubmitting] =
    useState(false)

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (formData.password.length < 8) {
      toast.error(
        'Password must have at least 8 characters'
      )
      return
    }

    if (
      formData.password !== formData.confirmPassword
    ) {
      toast.error('Passwords do not match')
      return
    }

    setSubmitting(true)

    try {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password
      })

      toast.success(
        'Registration successful! Please login.'
      )

      navigate('/login', { replace: true })

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        'Registration failed'
      )

    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Register as a student"
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-4"
      >

        {/* Name */}
        <div>
          <label className="block text-sm
                            font-medium mb-2">
            Full Name
          </label>

          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter your full name"
            autoComplete="name"
            className="form-input"
            required
          />
        </div>

        {/* Email */}
        <div>
          <label className="block text-sm
                            font-medium mb-2">
            Email Address
          </label>

          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Enter your email"
            autoComplete="email"
            className="form-input"
            required
          />
        </div>

        {/* Password */}
        <div>
          <label className="block text-sm
                            font-medium mb-2">
            Password
          </label>

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              className="form-input pr-12"
              required
            />

            <button
              type="button"
              onClick={() =>
                setShowPassword(!showPassword)
              }
              aria-label={
                showPassword
                  ? 'Hide password'
                  : 'Show password'
              }
              className="absolute right-3 top-1/2
                         -translate-y-1/2 text-gray-500"
            >
              {showPassword
                ? <EyeOff size={20} />
                : <Eye size={20} />
              }
            </button>
          </div>
        </div>

        {/* Confirm Password */}
        <div>
          <label className="block text-sm
                            font-medium mb-2">
            Confirm Password
          </label>

          <input
            type={showPassword ? 'text' : 'password'}
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            className="form-input"
            required
          />
        </div>

        {/* Role Information */}
        <div className="bg-red-50 text-primary
                        text-sm rounded-lg p-3">
          Registration is available for students only.
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="primary-button"
        >
          {submitting
            ? 'Creating account...'
            : 'Create Account'
          }
        </button>

      </form>

      <p className="text-center text-sm
                    text-gray-500 mt-6">
        Already have an account?{' '}

        <Link
          to="/login"
          className="text-primary font-semibold"
        >
          Sign In
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Register