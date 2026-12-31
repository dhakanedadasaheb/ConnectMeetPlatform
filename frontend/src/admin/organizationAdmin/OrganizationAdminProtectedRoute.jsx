import { useAuth, useUser } from '@clerk/react'
import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const OrganizationAdminProtectedRoute = () => {
  const { isLoaded: authLoaded, isSignedIn, getToken } = useAuth()
  const { isLoaded: userLoaded } = useUser()
  const [authorized, setAuthorized] = useState(null)

  useEffect(() => {
    let active = true

    const verifyAccess = async () => {
      if (!authLoaded || !userLoaded) return

      if (!isSignedIn) {
        if (active) setAuthorized(false)
        return
      }

      try {
        const token = await getToken()

        if (!token) throw new Error('Authentication token not found')

        const response = await fetch(`${API_URL}/organization-members/my-organization`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })

        if (!response.ok) throw new Error('Organization Admin access denied')

        const data = await response.json()
        const role = String(data.role || data.member?.role || '').toUpperCase()
        const status = String(data.status || data.member?.status || '').toUpperCase()

        const isAdmin = role === 'ORGANIZATION_ADMIN' || role === 'ORG_ADMIN'
        const isApproved = status === 'APPROVED'

        if (active) setAuthorized(isAdmin && isApproved)
      } catch {
        if (active) setAuthorized(false)
      }
    }

    verifyAccess()

    return () => {
      active = false
    }
  }, [authLoaded, userLoaded, isSignedIn, getToken])

  if (!authLoaded || !userLoaded || authorized === null) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-slate-50'>
        <div className='text-center'>
          <div className='mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600' />
          <p className='mt-4 text-sm font-medium text-slate-500'>Verifying admin access...</p>
        </div>
      </div>
    )
  }

  if (!isSignedIn) return <Navigate to='/login' replace />

  if (!authorized) return <Navigate to='/dashboard' replace />

  return <Outlet />
}

export default OrganizationAdminProtectedRoute