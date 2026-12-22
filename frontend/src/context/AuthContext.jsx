import {
  createContext,
  useContext,
  useState,
  useEffect
} from 'react'

import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore login after page refresh
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token')

      if (!token) {
        setLoading(false)
        return
      }

      try {
        const response = await api.get('/auth/me')
        setUser(response.data.user)
      } catch {
        localStorage.removeItem('token')
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [])

  // Login
  const login = async (credentials) => {
    const response = await api.post('/auth/login', credentials)
    const { token, user: loggedInUser } = response.data

    localStorage.setItem('token', token)
    setUser(loggedInUser)

    return loggedInUser
  }

  // Register
  const register = async (studentData) => {
    const response = await api.post('/auth/register', studentData)
    return response.data
  }

  // Change password (and refresh session token)
  const changePassword = async (payload) => {
    const response = await api.patch('/auth/change-password', payload)
    const { token, user: updatedUser } = response.data

    if (token) {
      localStorage.setItem('token', token)
    }
    if (updatedUser) {
      setUser(updatedUser)
    }

    return response.data
  }

  // Logout
  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        changePassword,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  return useContext(AuthContext)
}
