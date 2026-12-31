
import { useAuth } from '@clerk/react'
import { LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

export default function SuperAdminProtectedRoute() {
  const { isLoaded, isSignedIn, getToken } = useAuth()
  const [status, setStatus] = useState('checking')

  useEffect(() => {
    if (!isLoaded) return

    if (!isSignedIn) {
      setStatus('unauthorized')
      return
    }

    let cancelled = false

    const verifyAccess = async () => {
      setStatus('checking')

      try {
        const token = await getToken()

        if (!token) {
          if (!cancelled) setStatus('unauthorized')
          return
        }

        const response = await fetch(`${API_URL}/organizations`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })

        if (cancelled) return

        if (response.ok) {
          setStatus('authorized')
        } else if (response.status === 401 || response.status === 403) {
          setStatus('forbidden')
        } else {
          setStatus('error')
        }
      } catch (error) {
        console.error('Super Admin verification failed:', error)
        if (!cancelled) setStatus('error')
      }
    }

    verifyAccess()

    return () => {
      cancelled = true
    }
  }, [isLoaded, isSignedIn, getToken])

  if (!isLoaded || status === 'checking') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-950 text-white">
        <LoaderCircle size={34} className="animate-spin text-blue-500" />
        <p className="text-sm text-slate-400">Verifying admin permissions...</p>
      </div>
    )
  }

  if (status === 'unauthorized') {
    return <Navigate to="/super-admin/login" replace />
  }

  if (status === 'forbidden') {
    return <Navigate to="/dashboard" replace />
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-950 text-white">
        <p className="text-lg font-semibold">Unable to verify Super Admin access</p>
        <button
          onClick={() => window.location.reload()}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    )
  }

  return <Outlet />
}
