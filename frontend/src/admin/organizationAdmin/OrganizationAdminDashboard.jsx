
import { useAuth } from '@clerk/react'
import {
  Activity,
  ArrowUpRight,
  Building2,
  CalendarDays,
  ChevronRight,
  Clock3,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Video
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const OrganizationAdminDashboard = () => {
  const navigate = useNavigate()
  const { getToken } = useAuth()

  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const token = await getToken()

      if (!token) {
        throw new Error('Authentication token not available')
      }

      const response = await fetch(`${API_URL}/organization-members/dashboard`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load dashboard')
      }

      setDashboard(data)

      if (data.organization?.id) {
        localStorage.setItem('organizationId', String(data.organization.id))
        localStorage.setItem('selectedOrganizationId', String(data.organization.id))
      } else {
        localStorage.removeItem('organizationId')
        localStorage.removeItem('selectedOrganizationId')
      }
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }, [getToken])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const organization = dashboard?.organization || {}
  const statsData = dashboard?.stats || {}

  const stats = [
    {
      title: 'Total Members',
      value: statsData.totalMembers ?? 0,
      description: 'Registered organization members',
      icon: Users,
      color: 'text-blue-600',
      bg: 'bg-blue-500/10',
      accent: 'from-blue-500 to-indigo-500'
    },
    {
      title: 'Active Meetings',
      value: statsData.activeMeetings ?? 0,
      description: 'Meetings currently running',
      icon: Video,
      color: 'text-emerald-600',
      bg: 'bg-emerald-500/10',
      accent: 'from-emerald-500 to-teal-500'
    },
    {
      title: 'Total Meetings',
      value: statsData.totalMeetings ?? 0,
      description: 'Organization meetings created',
      icon: CalendarDays,
      color: 'text-violet-600',
      bg: 'bg-violet-500/10',
      accent: 'from-violet-500 to-purple-500'
    },
    {
      title: 'Pending Approvals',
      value: statsData.pendingMembers ?? 0,
      description: 'Members awaiting approval',
      icon: UserCheck,
      color: 'text-amber-600',
      bg: 'bg-amber-500/10',
      accent: 'from-amber-500 to-orange-500'
    }
  ]

  const quickActions = [
    {
      title: 'Manage Members',
      description: 'Approve members and manage organization access.',
      icon: Users,
      path: '/organization-admin/members',
      color: 'text-blue-600',
      bg: 'bg-blue-500/10',
      label: 'Member administration'
    },
    {
      title: 'Manage Meetings',
      description: 'Create, organize and manage team meetings.',
      icon: Video,
      path: '/organization-admin/meetings',
      color: 'text-violet-600',
      bg: 'bg-violet-500/10',
      label: 'Meeting workspace'
    },
    {
      title: 'Meeting Permissions',
      description: 'Control who can access your organization meetings.',
      icon: ShieldCheck,
      path: '/organization-admin/permissions',
      color: 'text-emerald-600',
      bg: 'bg-emerald-500/10',
      label: 'Access management'
    }
  ]

  return (
    <div className='min-h-full space-y-7 pb-8'>
      <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
        <div>
          <div className='mb-2 flex items-center gap-2'>
            <span className='h-2 w-2 rounded-full bg-blue-600' />
            <p className='text-xs font-bold uppercase tracking-[0.18em] text-blue-600'>
              Organization Workspace
            </p>
          </div>

          <h1 className='text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl'>
            Dashboard<span className='text-blue-600'>.</span>
          </h1>

          <p className='mt-2 text-sm text-slate-500'>
            {organization.organizationName || 'Manage your organization, members and collaboration activities.'}
          </p>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <button
            onClick={loadDashboard}
            disabled={loading}
            className='flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50'
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>

          <div className='flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2.5'>
            <span className='h-2.5 w-2.5 rounded-full bg-emerald-500' />
            <span className='text-xs font-bold text-emerald-700'>
              {organization.status || 'Loading'}
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className='flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between'>
          <p className='text-sm text-red-700'>{error}</p>
          <button
            onClick={loadDashboard}
            className='text-sm font-bold text-red-700 underline'
          >
            Try again
          </button>
        </div>
      )}

      <div className='relative isolate overflow-hidden rounded-[28px] bg-gradient-to-br from-[#10265b] via-[#1745a5] to-[#4937b8] p-6 text-white shadow-xl shadow-blue-950/15 sm:p-9'>
        <div className='absolute -right-20 -top-28 -z-10 h-80 w-80 rounded-full bg-blue-400/20 blur-3xl' />
        <div className='absolute -bottom-36 right-1/3 -z-10 h-80 w-80 rounded-full bg-violet-400/20 blur-3xl' />

        <div className='absolute right-8 top-8 hidden h-44 w-44 items-center justify-center rounded-[36px] border border-white/15 bg-white/[0.07] backdrop-blur-sm lg:flex'>
          <div className='flex h-28 w-28 items-center justify-center rounded-[28px] border border-white/20 bg-white/10 shadow-2xl'>
            <Building2 size={58} strokeWidth={1.2} />
          </div>
          <div className='absolute -bottom-4 -left-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/15'>
            <Video size={23} />
          </div>
          <div className='absolute -right-3 -top-3 flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/15'>
            <Users size={20} />
          </div>
        </div>

        <div className='relative max-w-2xl'>
          <div className='inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-100'>
            <Sparkles size={14} />
            Your collaboration starts here
          </div>

          <h2 className='mt-5 text-3xl font-bold leading-tight tracking-tight sm:text-4xl'>
            Welcome to <span className='text-blue-200'>ConnectMeet</span>
          </h2>

          <p className='mt-3 max-w-lg text-sm leading-7 text-blue-100 sm:text-base'>
            {organization.organizationName
              ? `Manage ${organization.organizationName}, its members and organization meetings from one central workspace.`
              : 'Your central workspace to manage members, organize meetings and bring your entire organization together.'}
          </p>

          <button
            onClick={() => navigate('/organization-admin/members')}
            className='mt-7 inline-flex items-center gap-3 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-blue-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50'
          >
            Manage Members
            <ArrowUpRight size={17} />
          </button>
        </div>

        <div className='relative mt-7 flex items-center gap-2 border-t border-white/15 pt-5 text-xs font-medium text-blue-100 lg:max-w-2xl'>
          <ShieldCheck size={15} />
          Secure organization workspace
          <span className='mx-1 text-white/40'>•</span>
          <Video size={15} />
          Connected collaboration
        </div>
      </div>

      <div className='flex items-center justify-between'>
        <div>
          <h2 className='text-lg font-bold text-slate-900'>Organization Overview</h2>
          <p className='mt-1 text-xs text-slate-500'>Live data from your organization</p>
        </div>
        <span className='rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-500'>
          Overview
        </span>
      </div>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {stats.map(item => {
          const Icon = item.icon

          return (
            <div
              key={item.title}
              className='group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-xl'
            >
              <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${item.accent} opacity-0 transition group-hover:opacity-100`} />

              <div className='flex items-start justify-between'>
                <div>
                  <p className='text-sm font-semibold text-slate-500'>{item.title}</p>
                  <h3 className='mt-4 text-3xl font-bold tracking-tight text-slate-900'>
                    {loading ? '—' : item.value}
                  </h3>
                </div>

                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.bg} ${item.color}`}>
                  <Icon size={23} />
                </div>
              </div>

              <div className='mt-5 flex items-center gap-2 border-t border-slate-100 pt-4'>
                <Activity size={14} className='text-slate-400' />
                <p className='text-xs text-slate-500'>{item.description}</p>
              </div>
            </div>
          )
        })}
      </div>

      <div className='grid grid-cols-1 gap-5 xl:grid-cols-3'>
        <section className='rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2'>
          <div className='flex items-center justify-between gap-3'>
            <div>
              <h2 className='text-lg font-bold text-slate-900'>Quick Management</h2>
              <p className='mt-1 text-sm text-slate-500'>
                Everything you need to manage your workspace.
              </p>
            </div>
            <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600'>
              <Activity size={20} />
            </div>
          </div>

          <div className='mt-6 grid grid-cols-1 gap-3 md:grid-cols-2'>
            {quickActions.map(item => {
              const Icon = item.icon

              return (
                <button
                  key={item.title}
                  onClick={() => navigate(item.path)}
                  className='group flex min-h-[130px] items-start gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50/50'
                >
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${item.bg} ${item.color}`}>
                    <Icon size={22} />
                  </div>

                  <div className='min-w-0 flex-1'>
                    <p className='mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400'>
                      {item.label}
                    </p>
                    <h3 className='text-sm font-bold text-slate-800'>{item.title}</h3>
                    <p className='mt-1.5 text-xs leading-5 text-slate-500'>
                      {item.description}
                    </p>
                  </div>

                  <ChevronRight size={18} className='mt-1 shrink-0 text-slate-400 group-hover:translate-x-1 group-hover:text-blue-600' />
                </button>
              )
            })}
          </div>
        </section>

        <section className='rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6'>
          <div className='flex items-center justify-between'>
            <div>
              <h2 className='text-lg font-bold text-slate-900'>Organization Status</h2>
              <p className='mt-1 text-sm text-slate-500'>Workspace details and access</p>
            </div>
            <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600'>
              <ShieldCheck size={20} />
            </div>
          </div>

          <div className='mt-6 space-y-5'>
            <div className='flex items-center gap-3'>
              <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600'>
                <ShieldCheck size={19} />
              </div>
              <div className='min-w-0 flex-1'>
                <p className='text-sm font-bold text-slate-800'>Organization Verification</p>
                <p className='mt-1 text-xs text-slate-500'>{organization.status || 'Loading status'}</p>
              </div>
              <span className='rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700'>
                {organization.status || '—'}
              </span>
            </div>

            <div className='h-px bg-slate-100' />

            <div className='flex items-center gap-3'>
              <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600'>
                <Users size={19} />
              </div>
              <div className='min-w-0 flex-1'>
                <p className='text-sm font-bold text-slate-800'>Approved Members</p>
                <p className='mt-1 text-xs text-slate-500'>
                  {statsData.approvedMembers ?? 0} members have access
                </p>
              </div>
            </div>

            <div className='h-px bg-slate-100' />

            <div className='flex items-center gap-3'>
              <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600'>
                <Clock3 size={19} />
              </div>
              <div className='min-w-0 flex-1'>
                <p className='text-sm font-bold text-slate-800'>Meeting Control</p>
                <p className='mt-1 text-xs text-slate-500'>
                  {statsData.activeMeetings ?? 0} active meetings
                </p>
              </div>
            </div>
          </div>

          <div className='mt-6 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5'>
            <div className='flex items-center gap-2 text-emerald-700'>
              <Activity size={15} />
              <span className='text-xs font-bold'>Workspace status</span>
            </div>
            <p className='mt-1.5 text-xs leading-5 text-emerald-700/80'>
              {organization.organizationName || 'Your organization'} workspace information is loaded from the server.
            </p>
          </div>
        </section>
      </div>

      <section className='overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm'>
        <div className='flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6'>
          <div>
            <h2 className='text-lg font-bold text-slate-900'>Organization Information</h2>
            <p className='mt-1 text-sm text-slate-500'>Registered organization details</p>
          </div>
          <Building2 size={20} className='text-slate-500' />
        </div>

        <div className='grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3 sm:p-6'>
          {[
            ['Organization Name', organization.organizationName],
            ['Organization Type', organization.organizationType],
            ['Official Email', organization.officialEmail],
            ['Contact Person', organization.contactPerson],
            ['Phone', organization.phone],
            ['Location', organization.location]
          ].map(([label, value]) => (
            <div key={label}>
              <p className='text-xs font-semibold text-slate-400'>{label}</p>
              <p className='mt-1 break-words text-sm font-semibold text-slate-800'>
                {value || '—'}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default OrganizationAdminDashboard
