import { Server } from 'socket.io'
import { socketAuthMiddleware } from './socketAuth.js'

let ioInstance = null

export const initSocketServer = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']
    }
  })

  ioInstance.use(socketAuthMiddleware)

  ioInstance.on('connection', (socket) => {
    const user = socket.user
    if (!user) {
      socket.disconnect(true)
      return
    }

    socket.join(`user:${String(user._id)}`)
    socket.join('authenticated:menu')

    if (user.role === 'staff') {
      socket.join('role:staff')
    } else if (user.role === 'admin') {
      socket.join('role:admin')
    }
  })

  return ioInstance
}

export const getIO = () => ioInstance
