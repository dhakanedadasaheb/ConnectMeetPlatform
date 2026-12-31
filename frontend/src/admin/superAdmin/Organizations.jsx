
import { useAuth } from '@clerk/react'
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Eye,
  Filter,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  UserPlus,
  X
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

export default function Organizations() {
  const { getToken } = useAuth()
  const [organizations, setOrganizations] = useState([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [selectedOrganization, setSelectedOrganization] = useState(null)
  const [clerkUserId, setClerkUserId] = useState('')
  const [assigning, setAssigning] = useState(false)
  const [assignMessage, setAssignMessage] = useState('')
  const [assignError, setAssignError] = useState('')
  const [assignedAdmin, setAssignedAdmin] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchOrganizations = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const token = await getToken()

      if (!token) {
        throw new Error('Authentication token not found. Please sign in again.')
      }

      const response = await fetch(`${API_URL}/organizations`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json'
        }
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(data?.message || data?.error || 'Unable to fetch organizations.')
      }

      setOrganizations(Array.isArray(data) ? data.filter(org => org.status === 'APPROVED') : [])
    } catch (err) {
      setError(err.message || 'Unable to load organizations.')
    } finally {
      setLoading(false)
    }
  }, [getToken])

  useEffect(() => {
    fetchOrganizations()
  }, [fetchOrganizations])

  const assignOrganizationAdmin = async () => {
    const cleanClerkUserId = clerkUserId.trim()

    if (!selectedOrganization?.id) {
      setAssignError('Please select an organization.')
      return
    }

    if (!cleanClerkUserId) {
      setAssignError('Please enter the Clerk User ID.')
      return
    }

    if (!cleanClerkUserId.startsWith('user_')) {
      setAssignError('Please enter a valid Clerk User ID.')
      return
    }

    try {
      setAssigning(true)
      setAssignError('')
      setAssignMessage('')
      setAssignedAdmin(null)

      const token = await getToken()

      if (!token) {
        throw new Error('Authentication token not found. Please sign in again.')
      }

      const response = await fetch(
        `${API_URL}/organization-members/organization/${selectedOrganization.id}/assign-admin`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({ clerkUserId: cleanClerkUserId })
        }
      )

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(data?.message || data?.error || 'Unable to assign Organization Admin.')
      }

      const adminData =
        data?.data ||
        data?.member ||
        data?.organizationMember ||
        data

      setAssignedAdmin({
        fullName: adminData?.fullName || adminData?.name || adminData?.firstName || '',
        email: adminData?.email || adminData?.emailAddress || '',
        role: adminData?.role || 'ORG_ADMIN',
        status: adminData?.status || 'APPROVED'
      })

      setAssignMessage('Organization Admin assigned successfully!')
      setClerkUserId('')
    } catch (err) {
      setAssignError(err.message || 'Something went wrong while assigning the admin.')
    } finally {
      setAssigning(false)
    }
  }

  const filteredOrganizations = useMemo(() => {
    const query = search.trim().toLowerCase()

    return organizations.filter(org => {
      const matchesSearch = [
        org.organizationName,
        org.officialEmail,
        org.contactPerson
      ].some(value => String(value || '').toLowerCase().includes(query))

      const matchesType = typeFilter === 'All' || org.organizationType === typeFilter

      return matchesSearch && matchesType
    })
  }, [organizations, search, typeFilter])

  const stats = [
    {
      title: 'Total Organizations',
      value: organizations.length,
      subtitle: 'Approved on ConnectMeet',
      icon: Building2,
      color: 'blue'
    },
    {
      title: 'Colleges',
      value: organizations.filter(org => org.organizationType === 'College').length,
      subtitle: 'Educational institutions',
      icon: GraduationCap,
      color: 'violet'
    },
    {
      title: 'Companies',
      value: organizations.filter(org => org.organizationType === 'Company').length,
      subtitle: 'Business organizations',
      icon: BriefcaseBusiness,
      color: 'emerald'
    }
  ]

  const formatDate = date => {
    if (!date) return 'Not available'

    const parsed = new Date(date)

    if (Number.isNaN(parsed.getTime())) return 'Not available'

    return parsed.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const openOrganization = org => {
    setSelectedOrganization(org)
    setClerkUserId('')
    setAssignMessage('')
    setAssignError('')
    setAssignedAdmin(null)
  }

  const statStyles = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
  }

  return (
    <div className="min-h-screen space-y-7 pb-8 text-slate-900 dark:text-white">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101d40] via-[#172c59] to-[#234b83] p-6 shadow-xl shadow-blue-950/10 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.05]" />
        <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-100">
              <ShieldCheck size={14} />
              SUPER ADMIN CONTROL CENTER
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Organizations
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/75">
              Manage and monitor approved colleges and companies registered on the ConnectMeet platform.
            </p>

            <div className="mt-5 flex items-center gap-2 text-xs font-medium text-blue-100/80">
              <CheckCircle2 size={15} />
              Verified organization directory
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-white">
              <Building2 size={25} />
            </div>

            <div>
              <p className="text-2xl font-bold text-white">{organizations.length}</p>
              <p className="text-xs font-medium text-blue-100/75">Approved organizations</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(item => {
          const Icon = item.icon

          return (
            <div key={item.title} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900">
              <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-slate-100/80 blur-2xl dark:bg-slate-700/30" />

              <div className="relative flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{item.title}</p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{item.value}</h2>
                  <p className="mt-2 text-xs text-slate-400">{item.subtitle}</p>
                </div>

                <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${statStyles[item.color]}`}>
                  <Icon size={26} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 p-5 dark:border-slate-800 sm:p-6">
          <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Approved Organizations</h2>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                  {filteredOrganizations.length}
                </span>
              </div>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                View organizations and assign their first Organization Admin.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative min-w-0 sm:w-64">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />

                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search organizations..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-900"
                />

                {search && (
                  <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white">
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="relative">
                <Filter size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />

                <select
                  value={typeFilter}
                  onChange={e => setTypeFilter(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-9 text-sm font-medium text-slate-600 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 sm:w-40"
                >
                  <option value="All">All Types</option>
                  <option value="College">College</option>
                  <option value="Company">Company</option>
                </select>
              </div>

              <button
                onClick={fetchOrganizations}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-blue-500/10"
              >
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                Refresh
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-72 flex-col items-center justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-500/10">
              <RefreshCw size={26} className="animate-spin text-blue-600" />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Loading organizations...</p>
            <p className="mt-1 text-xs text-slate-400">Fetching approved organizations</p>
          </div>
        ) : error ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500 dark:bg-red-500/10">
              <Building2 size={26} />
            </div>

            <h3 className="mt-4 font-semibold text-slate-800 dark:text-white">Unable to load organizations</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-red-500">{error}</p>

            <button
              onClick={fetchOrganizations}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        ) : filteredOrganizations.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
              {search || typeFilter !== 'All' ? <Search size={28} /> : <Building2 size={28} />}
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">No organizations found</h3>

            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
              {search || typeFilter !== 'All'
                ? 'Try changing your search or filters to find organizations.'
                : 'Approved organizations will appear here once registration requests are accepted.'}
            </p>

            {(search || typeFilter !== 'All') && (
              <button
                onClick={() => {
                  setSearch('')
                  setTypeFilter('All')
                }}
                className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50/80 dark:bg-slate-950/50">
                  <tr>
                    {['Organization', 'Type', 'Contact Person', 'Registered', 'Status', 'Actions'].map((heading, index) => (
                      <th key={heading} className={`px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 ${index === 5 ? 'text-right' : ''}`}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredOrganizations.map(org => {
                    const isCollege = org.organizationType === 'College'
                    const Icon = isCollege ? GraduationCap : BriefcaseBusiness

                    return (
                      <tr key={org.id} className="group transition hover:bg-blue-50/40 dark:hover:bg-blue-500/[0.04]">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${isCollege ? 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400' : 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400'}`}>
                              <Icon size={21} />
                            </div>

                            <div className="min-w-0">
                              <p className="max-w-[230px] truncate text-sm font-bold text-slate-800 dark:text-slate-100">{org.organizationName || 'Unnamed Organization'}</p>
                              <p className="mt-1 max-w-[230px] truncate text-xs text-slate-500 dark:text-slate-400">{org.officialEmail || 'No email provided'}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${isCollege ? 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300' : 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300'}`}>
                            <Icon size={14} />
                            {org.organizationType || 'Other'}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-sm font-medium text-slate-600 dark:text-slate-300">{org.contactPerson || 'Not provided'}</td>
                        <td className="px-6 py-4 text-sm text-slate-500 dark:text-slate-400">{formatDate(org.createdAt)}</td>

                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            APPROVED
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex justify-end">
                            <button
                              onClick={() => openOrganization(org)}
                              title="View organization details and assign admin"
                              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:bg-blue-500/10 dark:hover:text-blue-400"
                            >
                              <Eye size={15} />
                              View
                              <ArrowUpRight size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col justify-between gap-2 border-t border-slate-100 px-6 py-4 text-xs text-slate-400 dark:border-slate-800 sm:flex-row">
              <p>
                Showing <span className="font-bold text-slate-600 dark:text-slate-300">{filteredOrganizations.length}</span> of <span className="font-bold text-slate-600 dark:text-slate-300">{organizations.length}</span> organizations
              </p>
              <p className="inline-flex items-center gap-1.5"><ShieldCheck size={14} /> Verified organization directory</p>
            </div>
          </>
        )}
      </section>

      {selectedOrganization && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={e => {
            if (e.target === e.currentTarget && !assigning) setSelectedOrganization(null)
          }}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="relative overflow-hidden bg-gradient-to-br from-[#101d40] to-[#234b83] p-6">
              <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full border-[20px] border-white/[0.06]" />

              <div className="relative flex items-start justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-blue-100">
                    <ShieldCheck size={13} />
                    ORGANIZATION PROFILE
                  </div>

                  <h2 className="mt-4 text-xl font-bold text-white">Organization Details</h2>
                  <p className="mt-1 text-sm text-blue-100/70">Registered organization information</p>
                </div>

                <button
                  onClick={() => setSelectedOrganization(null)}
                  disabled={assigning}
                  className="rounded-xl border border-white/15 bg-white/10 p-2 text-white transition hover:bg-white/20 disabled:opacity-50"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="flex items-center gap-4">
                <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${selectedOrganization.organizationType === 'College' ? 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400' : 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400'}`}>
                  {selectedOrganization.organizationType === 'College' ? <GraduationCap size={30} /> : <BriefcaseBusiness size={30} />}
                </div>

                <div className="min-w-0">
                  <h3 className="break-words text-lg font-bold text-slate-900 dark:text-white">{selectedOrganization.organizationName || 'Unnamed Organization'}</h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{selectedOrganization.organizationType || 'Organization'}</p>

                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                    <CheckCircle2 size={13} />
                    APPROVED
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {[
                  { label: 'Official Email', value: selectedOrganization.officialEmail, icon: Mail },
                  { label: 'Contact Person', value: selectedOrganization.contactPerson, icon: ShieldCheck },
                  { label: 'Phone Number', value: selectedOrganization.phone, icon: Phone },
                  { label: 'Location', value: selectedOrganization.location, icon: MapPin },
                  { label: 'Registration Date', value: formatDate(selectedOrganization.createdAt), icon: Building2 }
                ].map(item => {
                  const Icon = item.icon

                  return (
                    <div key={item.label} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                      <div className="rounded-lg bg-white p-2 text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-300">
                        <Icon size={16} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{item.label}</p>
                        <p className="mt-1 break-words text-sm font-semibold text-slate-700 dark:text-slate-200">{item.value || 'Not provided'}</p>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50/70 p-5 dark:border-blue-900/50 dark:bg-blue-500/[0.06]">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
                    <UserPlus size={18} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Assign Organization Admin</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Assign the first admin for this organization.</p>
                  </div>
                </div>

                <label className="mb-2 mt-4 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Clerk User ID
                </label>

                <input
                  type="text"
                  value={clerkUserId}
                  onChange={e => {
                    setClerkUserId(e.target.value)
                    setAssignError('')
                    setAssignMessage('')
                  }}
                  placeholder="user_xxxxxxxxxxxxx"
                  disabled={assigning || Boolean(assignedAdmin)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />

                <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  Enter the Clerk User ID of the person who should become this organization's admin.
                </p>

                {assignError && (
                  <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-400">
                    {assignError}
                  </div>
                )}

                {assignMessage && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-400">
                    <div className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 size={16} />
                      {assignMessage}
                    </div>

                    {assignedAdmin && (
                      <div className="mt-2 space-y-1 text-xs">
                        <p>Name: {assignedAdmin.fullName || 'Name not returned by server'}</p>
                        <p>Email: {assignedAdmin.email || 'Email not returned by server'}</p>
                        <p>Role: {assignedAdmin.role}</p>
                        <p>Status: {assignedAdmin.status}</p>
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={assignOrganizationAdmin}
                  disabled={assigning || Boolean(assignedAdmin) || !clerkUserId.trim()}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {assigning ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      Assigning Admin...
                    </>
                  ) : assignedAdmin ? (
                    <>
                      <CheckCircle2 size={16} />
                      Admin Assigned
                    </>
                  ) : (
                    <>
                      <UserPlus size={16} />
                      Assign Admin
                    </>
                  )}
                </button>
              </div>

              <button
                onClick={() => setSelectedOrganization(null)}
                disabled={assigning}
                className="mt-4 w-full rounded-xl border border-slate-200 bg-white py-3.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
