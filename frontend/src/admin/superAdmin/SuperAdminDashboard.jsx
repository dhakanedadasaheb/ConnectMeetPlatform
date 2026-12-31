import { useAuth } from '@clerk/react'
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Clock3,
  GraduationCap,
  RefreshCw,
  ShieldCheck,
  Users
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const formatDate = (date) => {
  if (!date) return 'N/A'
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime())
    ? 'N/A'
    : parsed.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      })
}

const StatCard = ({ title, value, description, icon: Icon, color }) => {
  const styles = {
    blue: 'bg-blue-50 text-blue-600 ring-blue-100',
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    violet: 'bg-violet-50 text-violet-600 ring-violet-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100'
  }

  return (
    <div className='group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/60'>
      <div className='absolute -right-8 -top-8 h-28 w-28 rounded-full bg-slate-50 transition-transform duration-500 group-hover:scale-150' />
      <div className='relative flex items-start justify-between'>
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ring-1 ${styles[color]}`}>
          <Icon size={22} />
        </div>
        <ArrowUpRight size={19} className='text-slate-300 transition group-hover:text-blue-600' />
      </div>
      <div className='relative mt-6'>
        <p className='text-sm font-semibold text-slate-500'>{title}</p>
        <h3 className='mt-2 text-3xl font-extrabold tracking-tight text-slate-950'>{value ?? 0}</h3>
        <p className='mt-2 text-xs font-medium text-slate-400'>{description}</p>
      </div>
    </div>
  )
}

const SuperAdminDashboard = () => {
  const { getToken } = useAuth()
  const [organizations, setOrganizations] = useState([])
  const [pendingOrganizations, setPendingOrganizations] = useState([])
  const [dashboardStats, setDashboardStats] = useState({
    totalOrganizations: 0,
    activeOrganizations: 0,
    pendingRequests: 0,
    rejectedOrganizations: 0,
    totalMembers: 0
  })
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const fetchDashboardData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true)
      else setLoading(true)
      setError('')

      const token = await getToken()

      if (!token) {
        throw new Error('Authentication token not found. Please login again.')
      }

      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }

      const [organizationsResponse, pendingResponse, statsResponse] = await Promise.all([
        fetch(`${API_URL}/organizations`, { headers }),
        fetch(`${API_URL}/organizations/pending`, { headers }),
        fetch(`${API_URL}/organizations/dashboard-stats`, { headers })
      ])

      const responses = [organizationsResponse, pendingResponse, statsResponse]

      if (responses.some(response => response.status === 401 || response.status === 403)) {
        throw new Error('Super Admin access denied. Please login with your Super Admin account.')
      }

      if (!organizationsResponse.ok) throw new Error('Failed to load organizations.')
      if (!pendingResponse.ok) throw new Error('Failed to load pending organization requests.')
      if (!statsResponse.ok) throw new Error('Failed to load dashboard statistics.')

      const [organizationData, pendingData, statsData] = await Promise.all([
        organizationsResponse.json(),
        pendingResponse.json(),
        statsResponse.json()
      ])

      setOrganizations(Array.isArray(organizationData) ? organizationData : [])
      setPendingOrganizations(Array.isArray(pendingData) ? pendingData : [])
      setDashboardStats(statsData)
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [getToken])

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  const stats = [
    {
      title: 'Total Organizations',
      value: dashboardStats.totalOrganizations,
      description: 'All registered organizations',
      icon: Building2,
      color: 'blue'
    },
    {
      title: 'Active Organizations',
      value: dashboardStats.activeOrganizations,
      description: 'Approved organizations',
      icon: ShieldCheck,
      color: 'emerald'
    },
    {
      title: 'Total Members',
      value: dashboardStats.totalMembers,
      description: 'Approved organization members',
      icon: Users,
      color: 'violet'
    },
    {
      title: 'Pending Requests',
      value: dashboardStats.pendingRequests,
      description: 'Waiting for approval',
      icon: Clock3,
      color: 'amber'
    }
  ]

  const recentOrganizations = [...organizations]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5)

  const getOrganizationIcon = (type) => {
    return type?.toLowerCase().includes('education')
      ? GraduationCap
      : BriefcaseBusiness
  }

  const getStatusStyle = (status) => {
    switch (status?.toUpperCase()) {
      case 'APPROVED':
        return 'bg-emerald-50 text-emerald-700 ring-emerald-100'
      case 'REJECTED':
        return 'bg-red-50 text-red-700 ring-red-100'
      default:
        return 'bg-amber-50 text-amber-700 ring-amber-100'
    }
  }

  if (loading) {
    return (
      <div className='flex min-h-[450px] flex-col items-center justify-center gap-5'>
        <div className='relative flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50'>
          <div className='h-9 w-9 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-600' />
        </div>
        <div className='text-center'>
          <p className='text-sm font-bold text-slate-800'>Loading dashboard</p>
          <p className='mt-1 text-xs text-slate-400'>Fetching your platform overview...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className='flex min-h-[450px] flex-col items-center justify-center rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm'>
        <div className='flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500'>
          <ShieldCheck size={28} />
        </div>
        <h2 className='mt-5 text-xl font-extrabold text-slate-900'>Unable to load dashboard</h2>
        <p className='mt-2 max-w-md text-sm leading-6 text-slate-500'>{error}</p>
        <button
          onClick={() => fetchDashboardData()}
          className='mt-6 flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700'
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    )
  }

  return (
    <div className='space-y-8'>
      <section className='relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#102b63] via-blue-700 to-indigo-700 p-7 text-white shadow-xl shadow-blue-900/10 sm:p-9'>
        <div className='absolute -right-16 -top-28 h-80 w-80 rounded-full border-[40px] border-white/5' />
        <div className='absolute -bottom-32 right-1/4 h-72 w-72 rounded-full bg-indigo-400/10 blur-3xl' />
        <div className='relative flex flex-col justify-between gap-7 lg:flex-row lg:items-center'>
          <div className='max-w-2xl'>
            <div className='mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-100 backdrop-blur'>
              <ShieldCheck size={14} />
              Super Admin Control Center
            </div>
            <h1 className='text-3xl font-extrabold tracking-tight sm:text-4xl'>
              Welcome to ConnectMeet
            </h1>
            <p className='mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base'>
              Monitor organizations, manage approval requests and oversee your collaboration platform from one place.
            </p>
            <div className='mt-6 flex flex-wrap gap-3'>
              <Link
                to='/super-admin/organizations'
                className='inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-700 shadow-lg transition hover:bg-blue-50'
              >
                View Organizations <ArrowRight size={16} />
              </Link>
              <Link
                to='/super-admin/requests'
                className='inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20'
              >
                Pending Requests
              </Link>
            </div>
          </div>
          <div className='hidden min-w-[190px] rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-xl lg:block'>
            <div className='flex h-11 w-11 items-center justify-center rounded-xl bg-white/15'>
              <CalendarDays size={22} />
            </div>
            <p className='mt-5 text-xs font-semibold text-blue-100'>Current Overview</p>
            <p className='mt-1 text-xl font-extrabold'>
              {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </p>
            <p className='mt-2 text-xs text-blue-100'>Platform administration</p>
          </div>
        </div>
      </section>

      <section className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
        <div>
          <p className='text-xs font-extrabold uppercase tracking-[0.16em] text-blue-600'>Analytics</p>
          <h2 className='mt-1 text-2xl font-extrabold tracking-tight text-slate-900'>Platform Overview</h2>
          <p className='mt-1 text-sm text-slate-500'>A quick look at your organization's activity.</p>
        </div>
        <button
          onClick={() => fetchDashboardData(true)}
          disabled={refreshing}
          className='inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60'
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </section>

      <div className='grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4'>
        {stats.map(item => (
          <StatCard key={item.title} {...item} />
        ))}
      </div>

      <div className='grid grid-cols-1 gap-6 2xl:grid-cols-3'>
        <section className='overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm 2xl:col-span-2'>
          <div className='flex flex-col justify-between gap-4 border-b border-slate-100 p-6 sm:flex-row sm:items-center'>
            <div>
              <div className='flex items-center gap-2'>
                <div className='flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600'>
                  <Building2 size={18} />
                </div>
                <h2 className='text-lg font-extrabold text-slate-900'>Recent Organizations</h2>
              </div>
              <p className='mt-2 text-xs text-slate-500'>Latest organizations registered on ConnectMeet</p>
            </div>
            <Link
              to='/super-admin/organizations'
              className='inline-flex w-fit items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-blue-600 transition hover:bg-blue-50'
            >
              View all <ArrowRight size={16} />
            </Link>
          </div>

          <div className='overflow-x-auto'>
            <table className='w-full min-w-[650px] text-left'>
              <thead className='bg-slate-50/80 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400'>
                <tr>
                  <th className='px-6 py-4'>Organization</th>
                  <th className='px-6 py-4'>Type</th>
                  <th className='px-6 py-4'>Registered</th>
                  <th className='px-6 py-4'>Status</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-slate-100'>
                {recentOrganizations.length > 0 ? (
                  recentOrganizations.map(org => {
                    const Icon = getOrganizationIcon(org.organizationType)
                    return (
                      <tr key={org.id} className='transition hover:bg-slate-50/80'>
                        <td className='px-6 py-4'>
                          <div className='flex items-center gap-3'>
                            <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-600'>
                              <Icon size={20} />
                            </div>
                            <div className='min-w-0'>
                              <p className='truncate text-sm font-bold text-slate-800'>{org.organizationName}</p>
                              <p className='mt-1 truncate text-xs text-slate-400'>{org.officialEmail}</p>
                            </div>
                          </div>
                        </td>
                        <td className='px-6 py-4 text-sm font-medium text-slate-600'>{org.organizationType || 'N/A'}</td>
                        <td className='px-6 py-4 text-sm text-slate-500'>{formatDate(org.createdAt)}</td>
                        <td className='px-6 py-4'>
                          <span className={`inline-flex rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide ring-1 ring-inset ${getStatusStyle(org.status)}`}>
                            {org.status || 'PENDING'}
                          </span>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan='4' className='px-6 py-14 text-center'>
                      <Building2 size={30} className='mx-auto text-slate-300' />
                      <p className='mt-3 text-sm font-semibold text-slate-500'>No organizations registered yet.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className='rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm'>
          <div className='flex items-start justify-between gap-3'>
            <div>
              <div className='flex items-center gap-2'>
                <div className='flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600'>
                  <Clock3 size={18} />
                </div>
                <h2 className='text-lg font-extrabold text-slate-900'>Pending Requests</h2>
              </div>
              <p className='mt-2 text-xs text-slate-500'>Organizations waiting for approval</p>
            </div>
            <span className='flex h-10 min-w-10 items-center justify-center rounded-xl bg-amber-50 px-3 text-sm font-extrabold text-amber-700'>
              {dashboardStats.pendingRequests ?? pendingOrganizations.length}
            </span>
          </div>

          <div className='mt-6 space-y-3'>
            {pendingOrganizations.slice(0, 4).map(org => (
              <div key={org.id} className='flex items-center gap-3 rounded-2xl border border-slate-100 p-3 transition hover:border-amber-100 hover:bg-amber-50/30'>
                <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600'>
                  <Building2 size={18} />
                </div>
                <div className='min-w-0 flex-1'>
                  <p className='truncate text-sm font-bold text-slate-800'>{org.organizationName}</p>
                  <p className='mt-1 truncate text-xs text-slate-400'>{org.officialEmail}</p>
                  <p className='mt-2 text-[10px] font-medium text-slate-400'>{formatDate(org.createdAt)}</p>
                </div>
              </div>
            ))}

            {pendingOrganizations.length === 0 && (
              <div className='rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-9 text-center'>
                <div className='mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm'>
                  <ShieldCheck size={25} />
                </div>
                <p className='mt-3 text-sm font-extrabold text-emerald-800'>All caught up!</p>
                <p className='mt-1 text-xs text-emerald-600'>No pending organization requests.</p>
              </div>
            )}
          </div>

          <Link
            to='/super-admin/requests'
            className='mt-6 flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-700'
          >
            Manage Requests <ArrowRight size={16} />
          </Link>
        </section>
      </div>
    </div>
  )
}

export default SuperAdminDashboard