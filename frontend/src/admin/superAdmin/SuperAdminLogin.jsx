
import { SignIn, useAuth } from '@clerk/react'
import { LoaderCircle, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

export default function SuperAdminLogin() {
  const { isLoaded, isSignedIn, getToken } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return

    let cancelled = false

    const verifyAdmin = async () => {
      setLoading(true)
      setError('')

      try {
        const token = await getToken()

        if (!token) {
          throw new Error('Authentication token not found. Please sign in again.')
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
          navigate('/super-admin', { replace: true })
          return
        }

        if (response.status === 401 || response.status === 403) {
          setError('Access denied. Your account does not have Super Admin permission.')
          return
        }

        throw new Error(`Server verification failed (${response.status}).`)
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to verify your account.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    verifyAdmin()

    return () => {
      cancelled = true
    }
  }, [isLoaded, isSignedIn, getToken, navigate])

  if (!isLoaded || (isSignedIn && loading)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#080f20] text-white">
        <LoaderCircle size={36} className="animate-spin text-blue-500" />
        <p className="text-sm text-slate-400">
          {!isLoaded ? 'Loading...' : 'Verifying Super Admin access...'}
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#080f20] via-[#101b35] to-[#0b1530] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 shadow-lg shadow-blue-600/30">
            <ShieldCheck size={34} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">ConnectMeet</h1>
          <p className="mt-2 text-sm font-semibold text-blue-300">Super Admin Portal</p>
          <p className="mt-2 text-sm text-slate-400">
            Sign in to manage ConnectMeet organizations
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-white p-2 shadow-2xl">
          <SignIn
            routing="hash"
            signUpUrl="/super-admin/login"
            forceRedirectUrl="/super-admin"
            fallbackRedirectUrl="/super-admin"
            appearance={{
              elements: {
                rootBox: 'w-full',
                card: 'w-full shadow-none border-0',
                headerTitle: 'text-slate-900 font-bold',
                headerSubtitle: 'text-slate-500',
                formButtonPrimary: 'bg-blue-600 hover:bg-blue-700',
                footerActionLink: 'text-blue-600 hover:text-blue-700',
                formFieldInput: 'rounded-lg',
                footer: 'hidden'
              }
            }}
          />
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          <ShieldCheck size={14} className="inline mr-1" />
          Authorized Super Admin accounts only
        </p>
      </div>
    </div>
  )
}
