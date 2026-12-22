import { createContext, useContext, useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext'

const SocketContext = createContext({
  socket: null,
  connected: false,
  reconnectTick: 0
})

const getSocketBaseUrl = () => {
  return (
    import.meta.env.VITE_SOCKET_URL ||
    (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '')
  )
}

export function SocketProvider({ children }) {
  const { user } = useAuth()
  const [socket, setSocket] = useState(null)
  const [connected, setConnected] = useState(false)
  const [reconnectTick, setReconnectTick] = useState(0)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!user || user.mustChangePassword || !token) {
      return undefined
    }

    const socketInstance = io(getSocketBaseUrl(), {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500
    })

    let hadConnectedOnce = false

    socketInstance.on('connect', () => {
      setSocket(socketInstance)
      setConnected(true)
      if (hadConnectedOnce) {
        setReconnectTick((t) => t + 1)
      }
      hadConnectedOnce = true
    })

    socketInstance.on('disconnect', () => {
      setConnected(false)
    })

    socketInstance.on('connect_error', () => {
      setConnected(false)
    })

    return () => {
      socketInstance.disconnect()
      setSocket(null)
      setConnected(false)
    }
  }, [user])

  return (
    <SocketContext.Provider value={{ socket, connected, reconnectTick }}>
      {children}
    </SocketContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSocket = () => useContext(SocketContext)
