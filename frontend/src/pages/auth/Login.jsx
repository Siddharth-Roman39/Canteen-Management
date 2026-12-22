import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

import AuthLayout from '../../layouts/AuthLayout'
import { useAuth } from '../../context/AuthContext'

function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'student'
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
    setSubmitting(true)

    try {
      const user = await login(formData)

      if (user.mustChangePassword) {
        toast('Please update your temporary password to continue.')
        navigate('/change-password', { replace: true })
        return
      }

      toast.success('Login successful')

      navigate(`/${user.role}/dashboard`, {
        replace: true
      })

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        'Unable to login'
      )

    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to your account"
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >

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
              placeholder="Enter your password"
              autoComplete="current-password"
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

        {/* Role */}
        <div>
          <label className="block text-sm
                            font-medium mb-2">
            Login As
          </label>

          <select
            name="role"
            value={formData.role}
            onChange={handleChange}
            className="form-input"
          >
            <option value="student">Student</option>
            <option value="staff">Staff</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        {/* Login Button */}
        <button
          type="submit"
          disabled={submitting}
          className="primary-button"
        >
          {submitting ? 'Signing in...' : 'Sign In'}
        </button>

      </form>

      <p className="text-center text-sm
                    text-gray-500 mt-6">

        Don't have an account?{' '}

        <Link
          to="/register"
          className="text-primary font-semibold"
        >
          Register as Student
        </Link>

      </p>
    </AuthLayout>
  )
}

export default Login