import { Utensils } from 'lucide-react'


function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-gray-50 flex
                    items-center justify-center p-4">

      <div className="w-full max-w-md">

        <div className="text-center mb-6">
          <div className="bg-primary text-white
                          w-14 h-14 rounded-xl flex
                          items-center justify-center
                          mx-auto mb-3">
            <Utensils size={28} />
          </div>

          <h1 className="text-2xl font-bold">
            Canteen Management
          </h1>

          <p className="text-gray-500 text-sm mt-1">
            Order. Enjoy. Repeat.
          </p>
        </div>

        <div className="bg-white rounded-2xl
                        border border-gray-200
                        shadow-sm p-8">

          <h2 className="text-2xl font-bold">
            {title}
          </h2>

          <p className="text-gray-500 text-sm mt-1 mb-6">
            {subtitle}
          </p>

          {children}

        </div>

        <p className="text-center text-xs
                      text-gray-400 mt-6">
          College Canteen Management System
        </p>

      </div>
    </div>
  )
}

export default AuthLayout