
import { useAuth } from '@clerk/react'
import {
  Building2,
  CheckCircle2,
  Clock,
  Filter,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserRound,
  Users,
  UserX,
  XCircle
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const OrganizationMembers = ({ organizationId: organizationIdProp }) => {
  const { getToken, isLoaded } = useAuth()
  const { organizationId: routeOrganizationId } = useParams()

  const [storedOrganizationId] = useState(() => {
    return localStorage.getItem('organizationId') ||
      localStorage.getItem('selectedOrganizationId') || ''
  })

  const organizationId = organizationIdProp || routeOrganizationId || storedOrganizationId

  const [members, setMembers] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [actionId, setActionId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadMembers = useCallback(async () => {
    if (!organizationId) {
      setError('Organization ID not found. Please select an organization first.')
      setLoading(false)
      setMembers([])
      return
    }

    try {
      setLoading(true)
      setError('')
      setSuccess('')

      const token = await getToken()

      if (!token) {
        throw new Error('Authentication token not found. Please sign in again.')
      }

      const response = await fetch(
        `${API_URL}/organization-members/organization/${organizationId}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      )

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(data?.message || 'Failed to load organization members.')
      }

      const formattedMembers = Array.isArray(data)
        ? data.map(member => ({
            ...member,
            name: member.fullName || member.name || 'Unknown Member',
            joinedAt: member.requestedAt
              ? new Date(member.requestedAt).toLocaleDateString()
              : '—',
            status: member.status?.toUpperCase() || 'PENDING',
            role: member.role || 'MEMBER'
          }))
        : []

      setMembers(formattedMembers)
    } catch (err) {
      setError(err.message || 'Something went wrong while loading members.')
      setMembers([])
    } finally {
      setLoading(false)
    }
  }, [organizationId, getToken])

  useEffect(() => {
    if (isLoaded) {
      loadMembers()
    }
  }, [isLoaded, loadMembers])

  const updateStatus = async (id, status) => {
    try {
      setSavingId(id)
      setError('')
      setSuccess('')

      const token = await getToken()

      if (!token) {
        throw new Error('Authentication token not found. Please sign in again.')
      }

      const response = await fetch(
        `${API_URL}/organization-members/${id}/status?status=${encodeURIComponent(status)}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      )

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(data?.message || 'Failed to update member status.')
      }

      setActionId(null)

      const messages = {
        APPROVED: 'Member approved successfully.',
        REJECTED: 'Membership request rejected.',
        INACTIVE: 'Member deactivated successfully.'
      }

      setSuccess(messages[status] || 'Member status updated successfully.')
      await loadMembers()
    } catch (err) {
      setError(err.message || 'Unable to update member status.')
    } finally {
      setSavingId(null)
    }
  }

  const filteredMembers = useMemo(() => {
    return members.filter(member => {
      const matchesSearch =
        member.name.toLowerCase().includes(search.toLowerCase()) ||
        (member.email || '').toLowerCase().includes(search.toLowerCase())

      const matchesStatus =
        statusFilter === 'All' || member.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [members, search, statusFilter])

  const stats = [
    {
      title: 'Total Members',
      value: members.length,
      description: 'All registered members',
      icon: Users,
      color: 'text-blue-600',
      bg: 'bg-blue-500/10',
      accent: 'from-blue-500 to-indigo-500'
    },
    {
      title: 'Approved',
      value: members.filter(member => member.status === 'APPROVED').length,
      description: 'Active organization members',
      icon: UserCheck,
      color: 'text-emerald-600',
      bg: 'bg-emerald-500/10',
      accent: 'from-emerald-500 to-teal-500'
    },
    {
      title: 'Pending Requests',
      value: members.filter(member => member.status === 'PENDING').length,
      description: 'Awaiting your approval',
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-500/10',
      accent: 'from-amber-500 to-orange-500'
    },
    {
      title: 'Rejected',
      value: members.filter(member => member.status === 'REJECTED').length,
      description: 'Rejected membership requests',
      icon: UserX,
      color: 'text-red-600',
      bg: 'bg-red-500/10',
      accent: 'from-red-500 to-rose-500'
    }
  ]

  const getStatusStyle = status => {
    const styles = {
      APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      PENDING: 'bg-amber-50 text-amber-700 border-amber-100',
      REJECTED: 'bg-red-50 text-red-700 border-red-100',
      INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200'
    }
    return styles[status] || styles.INACTIVE
  }

  return (
    <div className='min-h-full space-y-7 pb-8'>
      <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
        <div>
          <div className='mb-2 flex items-center gap-2'>
            <span className='h-2 w-2 rounded-full bg-blue-600' />
            <p className='text-xs font-bold uppercase tracking-[0.18em] text-blue-600'>
              Organization Management
            </p>
          </div>
          <h1 className='text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl'>
            Members<span className='text-blue-600'>.</span>
          </h1>
          <p className='mt-2 text-sm text-slate-500'>
            Manage membership requests and control organization access.
          </p>
        </div>

        <button
          onClick={loadMembers}
          disabled={loading || !organizationId}
          className='inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60'
        >
          <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
          Refresh Members
        </button>
      </div>

      <div className='relative isolate overflow-hidden rounded-[26px] bg-gradient-to-br from-[#10265b] via-[#1745a5] to-[#4937b8] p-6 text-white shadow-xl shadow-blue-950/10 sm:p-8'>
        <div className='absolute -right-20 -top-28 -z-10 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl' />
        <div className='absolute -bottom-32 right-1/3 -z-10 h-64 w-64 rounded-full bg-violet-400/20 blur-3xl' />
        <div className='relative flex flex-col justify-between gap-6 md:flex-row md:items-center'>
          <div className='max-w-xl'>
            <div className='inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-100'>
              <Sparkles size={14} />
              Member Administration
            </div>
            <h2 className='mt-5 text-2xl font-bold tracking-tight sm:text-3xl'>
              Build your organization team.
            </h2>
            <p className='mt-3 text-sm leading-7 text-blue-100 sm:text-base'>
              Review membership requests, approve trusted members and manage access to your collaboration workspace.
            </p>
          </div>
          <div className='hidden h-28 w-28 shrink-0 items-center justify-center rounded-[28px] border border-white/20 bg-white/10 md:flex'>
            <Users size={58} strokeWidth={1.2} />
          </div>
        </div>
        <div className='relative mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/15 pt-5 text-xs font-medium text-blue-100'>
          <span className='flex items-center gap-2'>
            <UserCheck size={15} />
            Member approvals
          </span>
          <span className='flex items-center gap-2'>
            <ShieldCheck size={15} />
            Access management
          </span>
          <span className='flex items-center gap-2'>
            <Building2 size={15} />
            Organization workspace
          </span>
        </div>
      </div>

      {error && (
        <div className='flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-700'>
          <XCircle size={19} className='mt-0.5 shrink-0' />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className='flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-700'>
          <CheckCircle2 size={19} className='mt-0.5 shrink-0' />
          <p>{success}</p>
        </div>
      )}

      <div>
        <div className='mb-4'>
          <h2 className='text-lg font-bold text-slate-900'>Membership Overview</h2>
          <p className='mt-1 text-xs text-slate-500'>Current membership statistics</p>
        </div>

        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {stats.map(item => {
            const Icon = item.icon

            return (
              <div key={item.title} className='group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/60'>
                <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${item.accent} opacity-0 transition group-hover:opacity-100`} />
                <div className='flex items-start justify-between'>
                  <div>
                    <p className='text-sm font-semibold text-slate-500'>{item.title}</p>
                    <h2 className='mt-3 text-3xl font-bold tracking-tight text-slate-900'>
                      {loading ? '—' : item.value}
                    </h2>
                  </div>
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.bg} ${item.color} transition group-hover:scale-110`}>
                    <Icon size={23} strokeWidth={1.8} />
                  </div>
                </div>
                <div className='mt-5 flex items-center gap-2 border-t border-slate-100 pt-4'>
                  <ActivityIcon />
                  <p className='text-xs text-slate-500'>{item.description}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <section className='overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm'>
        <div className='border-b border-slate-100 p-5 sm:p-6'>
          <div className='flex flex-col justify-between gap-5 lg:flex-row lg:items-center'>
            <div>
              <div className='flex items-center gap-2'>
                <h2 className='text-lg font-bold text-slate-900'>All Members</h2>
                <span className='rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700'>
                  {loading ? '...' : filteredMembers.length}
                </span>
              </div>
              <p className='mt-1 text-sm text-slate-500'>
                View and manage your organization members.
              </p>
            </div>

            <div className='flex flex-col gap-3 sm:flex-row'>
              <div className='relative'>
                <Search size={17} className='absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400' />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder='Search name or email...'
                  className='w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50 sm:w-64'
                />
              </div>

              <div className='relative'>
                <Filter size={16} className='pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400' />
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className='w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-9 text-sm font-medium text-slate-600 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-50 sm:w-44'
                >
                  <option value='All'>All Status</option>
                  <option value='APPROVED'>Approved</option>
                  <option value='PENDING'>Pending</option>
                  <option value='REJECTED'>Rejected</option>
                  <option value='INACTIVE'>Inactive</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className='overflow-x-auto'>
          <table className='w-full min-w-[780px] text-left'>
            <thead className='bg-slate-50/80'>
              <tr className='text-[11px] uppercase tracking-[0.12em] text-slate-500'>
                <th className='px-6 py-4 font-bold'>Member</th>
                <th className='px-6 py-4 font-bold'>Role</th>
                <th className='px-6 py-4 font-bold'>Requested</th>
                <th className='px-6 py-4 font-bold'>Status</th>
                <th className='px-6 py-4 text-right font-bold'>Actions</th>
              </tr>
            </thead>

            <tbody className='divide-y divide-slate-100'>
              {filteredMembers.map(member => (
                <tr key={member.id} className='group transition hover:bg-blue-50/30'>
                  <td className='px-6 py-4'>
                    <div className='flex items-center gap-3'>
                      <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 font-bold text-blue-700 ring-1 ring-blue-100'>
                        {member.name.charAt(0).toUpperCase()}
                      </div>
                      <div className='min-w-0'>
                        <p className='truncate text-sm font-bold text-slate-800'>
                          {member.name}
                        </p>
                        <p className='mt-1 flex items-center gap-1.5 text-xs text-slate-500'>
                          <Mail size={12} className='shrink-0' />
                          {member.email}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className='px-6 py-4'>
                    <span className='inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600'>
                      <UserRound size={13} />
                      {member.role}
                    </span>
                  </td>

                  <td className='px-6 py-4 text-sm font-medium text-slate-500'>
                    {member.joinedAt}
                  </td>

                  <td className='px-6 py-4'>
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold ${getStatusStyle(member.status)}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${
                        member.status === 'APPROVED'
                          ? 'bg-emerald-500'
                          : member.status === 'PENDING'
                            ? 'bg-amber-500'
                            : member.status === 'REJECTED'
                              ? 'bg-red-500'
                              : 'bg-slate-400'
                      }`} />
                      {member.status}
                    </span>
                  </td>

                  <td className='px-6 py-4'>
                    <div className='flex items-center justify-end gap-2'>
                      {member.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => updateStatus(member.id, 'APPROVED')}
                            disabled={savingId === member.id}
                            className='flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100 disabled:opacity-50'
                            title='Approve member'
                          >
                            <UserCheck size={15} />
                            Approve
                          </button>
                          <button
                            onClick={() => updateStatus(member.id, 'REJECTED')}
                            disabled={savingId === member.id}
                            className='flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-600 transition hover:border-red-300 hover:bg-red-100 disabled:opacity-50'
                            title='Reject member'
                          >
                            <UserX size={15} />
                            Reject
                          </button>
                        </>
                      )}

                      {member.status === 'APPROVED' && (
                        <button
                          onClick={() => setActionId(member.id)}
                          disabled={savingId === member.id}
                          className='flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50'
                          title='Deactivate member'
                        >
                          <UserX size={15} />
                          Deactivate
                        </button>
                      )}

                      {member.status === 'INACTIVE' && (
                        <button
                          onClick={() => updateStatus(member.id, 'APPROVED')}
                          disabled={savingId === member.id}
                          className='flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50'
                          title='Activate member'
                        >
                          <UserCheck size={15} />
                          Activate
                        </button>
                      )}

                      {savingId === member.id && (
                        <RefreshCw size={16} className='animate-spin text-blue-600' />
                      )}
                    </div>

                    {actionId === member.id && (
                      <div className='mt-3 rounded-xl border border-red-100 bg-red-50/70 p-3'>
                        <p className='text-xs font-bold text-red-700'>Deactivate this member?</p>
                        <p className='mt-1 text-[11px] text-red-600'>
                          This will change their membership status to inactive.
                        </p>
                        <div className='mt-3 flex items-center justify-end gap-2'>
                          <button
                            onClick={() => setActionId(null)}
                            className='rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100'
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => updateStatus(member.id, 'INACTIVE')}
                            disabled={savingId === member.id}
                            className='rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700 disabled:opacity-50'
                          >
                            Confirm
                          </button>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {loading && (
            <div className='flex flex-col items-center justify-center py-16 text-center'>
              <RefreshCw size={25} className='animate-spin text-blue-600' />
              <p className='mt-4 text-sm font-semibold text-slate-700'>Loading members</p>
              <p className='mt-1 text-xs text-slate-500'>Fetching organization member details...</p>
            </div>
          )}

          {!loading && filteredMembers.length === 0 && (
            <div className='flex flex-col items-center justify-center px-5 py-16 text-center'>
              <div className='flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 ring-1 ring-slate-100'>
                {search || statusFilter !== 'All'
                  ? <Filter size={27} />
                  : <Users size={27} />}
              </div>
              <h3 className='mt-4 text-sm font-bold text-slate-800'>
                {search || statusFilter !== 'All'
                  ? 'No members found'
                  : 'No members yet'}
              </h3>
              <p className='mt-1.5 max-w-sm text-xs leading-5 text-slate-500'>
                {search || statusFilter !== 'All'
                  ? 'Try changing your search term or selecting a different status filter.'
                  : 'Member registration requests will appear here when users request to join your organization.'}
              </p>
              {(search || statusFilter !== 'All') && (
                <button
                  onClick={() => {
                    setSearch('')
                    setStatusFilter('All')
                  }}
                  className='mt-4 rounded-lg bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100'
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      <div className='rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50/80 to-indigo-50/60 p-5 sm:p-6'>
        <div className='flex items-start gap-3'>
          <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm'>
            <ShieldCheck size={22} />
          </div>
          <div>
            <h3 className='text-sm font-bold text-slate-800'>
              Organization Access Control
            </h3>
            <p className='mt-1 text-xs leading-6 text-slate-600'>
              Only approved members should be allowed to access organization meetings and collaboration features. Backend authorization will enforce these permissions.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

const ActivityIcon = () => (
  <span className='h-1.5 w-1.5 rounded-full bg-blue-500' />
)

export default OrganizationMembers
