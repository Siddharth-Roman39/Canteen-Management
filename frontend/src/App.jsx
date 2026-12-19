import { useEffect, useState } from 'react'
import api from './services/api'

function App() {
  const [status, setStatus] = useState('Connecting...')

  useEffect(() => {
    const checkConnection = async () => {
      try {
        const response = await api.get('/health')

        setStatus(
          response.data.success
            ? 'Connected'
            : 'Disconnected'
        )
      } catch (error) {
        setStatus('Connection Failed')
      }
    }

    checkConnection()
  }, [])

  return (
    <div className="min-h-screen flex items-center 
                    justify-center bg-gray-100 p-4">

      <div className="bg-white p-8 rounded-xl 
                      shadow-md w-full max-w-lg">

        <h1 className="text-2xl font-bold 
                       text-primary text-center">
          Canteen Management System
        </h1>

        <p className="text-center text-gray-500 mt-2">
          Phase 1 - Project Setup
        </p>

        <div className="mt-8 space-y-4">

          <div className="flex justify-between">
            <span>React Frontend</span>
            <span className="text-green-600">
              Running
            </span>
          </div>

          <div className="flex justify-between">
            <span>Tailwind CSS</span>
            <span className="text-green-600">
              Configured
            </span>
          </div>

          <div className="flex justify-between">
            <span>Backend & Database</span>
            <span className={
              status === 'Connected'
                ? 'text-green-600'
                : 'text-red-600'
            }>
              {status}
            </span>
          </div>

        </div>

      </div>
    </div>
  )
}

export default App