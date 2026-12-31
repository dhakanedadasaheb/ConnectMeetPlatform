
import { useAuth } from '@clerk/react'
import { Building2, Check, Clock3, Mail, MapPin, Phone, RefreshCw, Search, ShieldCheck, Sparkles, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

export default function OrganizationRequests() {
  const { getToken } = useAuth()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState(null)
  const [search, setSearch] = useState('')

  const fetchRequests = useCallback(async () => {
    setLoading(true)
    try {
      const token = await getToken()
      if (!token) throw new Error('Authentication token not found')
      const response = await fetch(`${API_URL}/organizations/pending`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!response.ok) throw new Error(response.status === 403 ? 'Super Admin access denied' : 'Failed to load organization requests')
      const data = await response.json()
      setRequests(Array.isArray(data) ? data : [])
    } catch (error) {
      toast.error(error.message || 'Unable to load requests')
    } finally {
      setLoading(false)
    }
  }, [getToken])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  const updateStatus = async (id, status) => {
    setProcessingId(id)
    try {
      const token = await getToken()
      if (!token) throw new Error('Authentication token not found')
      const response = await fetch(`${API_URL}/organizations/${id}/status`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message || `Unable to ${status.toLowerCase()} organization`)
      setRequests(current => current.filter(item => item.id !== id))
      toast.success(`Organization ${status.toLowerCase()} successfully`)
    } catch (error) {
      toast.error(error.message || 'Something went wrong')
    } finally {
      setProcessingId(null)
    }
  }

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return requests
    return requests.filter(item =>
      [item.organizationName, item.officialEmail, item.contactPerson, item.organizationType, item.location]
        .filter(Boolean)
        .some(value => String(value).toLowerCase().includes(query))
    )
  }, [requests, search])

  return (
    <div className="min-h-screen space-y-7 pb-8 text-slate-900 dark:text-white">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101d40] via-[#172c59] to-[#234b83] p-6 shadow-xl shadow-blue-950/10 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.05]" />
        <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-100">
              <Sparkles size={14} />
              SUPER ADMIN CONTROL CENTER
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Organization Requests</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/75">
              Review organization applications, verify submitted information and manage approval decisions.
            </p>
            <div className="mt-5 flex items-center gap-2 text-xs font-medium text-blue-100/80">
              <ShieldCheck size={15} />
              Organization verification management
            </div>
          </div>
          <button onClick={fetchRequests} disabled={loading} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 disabled:opacity-50">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh Requests
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="group relative overflow-hidden rounded-2xl border border-amber-200/70 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-amber-900/40 dark:bg-slate-900">
          <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full bg-amber-100/70 blur-2xl dark:bg-amber-500/10" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Pending Applications</p>
              <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{requests.length}</p>
              <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">Awaiting admin review</p>
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
              <Clock3 size={27} />
            </div>
          </div>
        </div>
        <div className="group relative overflow-hidden rounded-2xl border border-blue-200/70 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-blue-900/40 dark:bg-slate-900">
          <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full bg-blue-100/70 blur-2xl dark:bg-blue-500/10" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Matching Applications</p>
              <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{filteredRequests.length}</p>
              <p className="mt-2 text-xs text-blue-600 dark:text-blue-400">Based on current search</p>
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Building2 size={27} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Applications Overview</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Organization details and verification actions</p>
        </div>
        <div className="relative w-full sm:max-w-sm">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search organizations..."
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={15} /></button>}
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-72 flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-500/10">
            <RefreshCw size={26} className="animate-spin text-blue-600" />
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Loading applications...</p>
          <p className="mt-1 text-xs text-slate-400">Fetching organization requests</p>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center dark:border-slate-700 dark:bg-slate-900">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            {search ? <Search size={28} /> : <Building2 size={28} />}
          </div>
          <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">{search ? 'No matching organizations' : 'All caught up!'}</h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
            {search ? 'No applications match your search. Try a different organization name or email.' : 'There are currently no pending organization applications to review.'}
          </p>
          {search && <button onClick={() => setSearch('')} className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700">Clear Search</button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {filteredRequests.map(item => (
            <div key={item.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-900">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white p-5 dark:border-slate-800 dark:from-slate-900 dark:to-slate-900">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
                    <Building2 size={23} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">{item.organizationName || 'Unnamed Organization'}</h3>
                    <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">{item.organizationType || 'Organization'}</p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-700 dark:border-amber-900/50 dark:bg-amber-500/10 dark:text-amber-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  PENDING
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="rounded-lg bg-slate-100 p-2 text-slate-500 dark:bg-slate-800 dark:text-slate-400"><Mail size={16} /></div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Official Email</p>
                    <p className="mt-1 break-all text-sm font-medium text-slate-700 dark:text-slate-200">{item.officialEmail || 'Not provided'}</p>
                  </div>
                </div>
                <div className="flex min-w-0 items-start gap-3">
                  <div className="rounded-lg bg-slate-100 p-2 text-slate-500 dark:bg-slate-800 dark:text-slate-400"><Phone size={16} /></div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Phone Number</p>
                    <p className="mt-1 break-all text-sm font-medium text-slate-700 dark:text-slate-200">{item.phone || 'Not provided'}</p>
                  </div>
                </div>
                <div className="flex min-w-0 items-start gap-3">
                  <div className="rounded-lg bg-slate-100 p-2 text-slate-500 dark:bg-slate-800 dark:text-slate-400"><MapPin size={16} /></div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Location</p>
                    <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">{item.location || 'Not provided'}</p>
                  </div>
                </div>
                <div className="flex min-w-0 items-start gap-3">
                  <div className="rounded-lg bg-slate-100 p-2 text-slate-500 dark:bg-slate-800 dark:text-slate-400"><ShieldCheck size={16} /></div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Contact Person</p>
                    <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">{item.contactPerson || 'Not provided'}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row dark:border-slate-800 dark:bg-slate-950/30">
                <button
                  onClick={() => updateStatus(item.id, 'APPROVED')}
                  disabled={processingId !== null}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/10 transition hover:bg-emerald-700 hover:shadow-emerald-600/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {processingId === item.id ? <RefreshCw size={17} className="animate-spin" /> : <Check size={17} />}
                  {processingId === item.id ? 'Processing...' : 'Approve Organization'}
                </button>
                <button
                  onClick={() => updateStatus(item.id, 'REJECTED')}
                  disabled={processingId !== null}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-bold text-red-600 transition hover:border-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/50 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  <X size={17} />
                  Reject Request
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && requests.length > 0 && (
        <div className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row dark:border-slate-800">
          <p>Showing <span className="font-semibold text-slate-600 dark:text-slate-300">{filteredRequests.length}</span> of <span className="font-semibold text-slate-600 dark:text-slate-300">{requests.length}</span> pending applications</p>
          <p className="inline-flex items-center gap-1"><ShieldCheck size={14} /> Secure organization verification</p>
        </div>
      )}
    </div>
  )
}
