
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Copy,
  LoaderCircle,
  Plus,
  Users,
  Video,
  VideoIcon
} from 'lucide-react'
import { useAuth } from '@clerk/react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'

const API_URL = 'http://localhost:8080/api'

const OrganizationMeetings = () => {
  const { getToken } = useAuth()
  const navigate = useNavigate()

  const [organizations, setOrganizations] = useState([])
  const [organizationId, setOrganizationId] = useState('')
  const [meetingTitle, setMeetingTitle] = useState('')
  const [meetingCode, setMeetingCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [membershipsError, setMembershipsError] = useState('')

  useEffect(() => {
    let active = true

    const loadMemberships = async () => {
      try {
        setLoading(true)
        setMembershipsError('')

        const token = await getToken()
        if (!token) throw new Error('Authentication token not available')

        const response = await fetch(`${API_URL}/organization-members/my-membership`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load organization membership')
        }

        if (!Array.isArray(data)) {
          throw new Error('Invalid membership response received')
        }

        if (active) {
          setOrganizations(data)
          if (data.length > 0) {
            setOrganizationId(String(data[0].organizationId))
          }
        }
      } catch (error) {
        if (active) {
          setMembershipsError(error.message || 'Unable to load your organizations')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadMemberships()

    return () => {
      active = false
    }
  }, [getToken])

  const createMeeting = async (event) => {
    event.preventDefault()

    const cleanTitle = meetingTitle.trim()

    if (!organizationId) {
      toast.error('Please select an organization')
      return
    }

    if (!cleanTitle) {
      toast.error('Please enter a meeting title')
      return
    }

    try {
      setCreating(true)

      const token = await getToken()
      if (!token) throw new Error('Authentication token not available')

      const response = await fetch(`${API_URL}/meetings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: cleanTitle,
          organizationId: Number(organizationId)
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Unable to create organization meeting')
      }

      if (!data.success || !data.meeting?.meeting_id) {
        throw new Error('Invalid meeting response received from server')
      }

      toast.success('Organization meeting created successfully')
      navigate(`/meeting/${encodeURIComponent(data.meeting.meeting_id)}`)
    } catch (error) {
      toast.error(error.message || 'Unable to create meeting')
    } finally {
      setCreating(false)
    }
  }

  const joinMeeting = (event) => {
    event.preventDefault()

    const cleanCode = meetingCode.trim().toLowerCase()

    if (!/^[a-z]{3}(?:-[a-z]{3}){2}$/.test(cleanCode)) {
      toast.error('Enter a valid meeting code')
      return
    }

    navigate(`/meeting/${encodeURIComponent(cleanCode)}`)
  }

  const selectedOrganization = organizations.find(
    item => String(item.organizationId) === organizationId
  )

  if (loading) {
    return (
      <div className='flex min-h-[70vh] items-center justify-center'>
        <div className='flex flex-col items-center gap-3'>
          <LoaderCircle size={35} className='animate-spin text-blue-600' />
          <p className='text-sm font-medium text-slate-500'>Loading your organization workspace...</p>
        </div>
      </div>
    )
  }

  if (membershipsError) {
    return (
      <div className='mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-5 text-center'>
        <div className='flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600'>
          <Building2 size={30} />
        </div>
        <h1 className='mt-5 text-2xl font-bold text-slate-900'>Unable to load workspace</h1>
        <p className='mt-2 text-sm text-slate-500'>{membershipsError}</p>
        <button
          onClick={() => navigate('/dashboard')}
          className='mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700'
        >
          Back to Dashboard
        </button>
      </div>
    )
  }

  if (organizations.length === 0) {
    return (
      <div className='mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-5 text-center'>
        <div className='flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600'>
          <Building2 size={30} />
        </div>
        <h1 className='mt-5 text-2xl font-bold text-slate-900'>No approved organization</h1>
        <p className='mt-2 max-w-md text-sm leading-6 text-slate-500'>
          You need an approved organization membership to create organization meetings.
          Pending membership requests cannot create meetings.
        </p>
        <button
          onClick={() => navigate('/dashboard')}
          className='mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700'
        >
          Back to Dashboard
        </button>
      </div>
    )
  }

  return (
    <div className='min-h-full bg-slate-50 px-4 py-7 sm:px-7 lg:px-10'>
      <div className='mx-auto max-w-6xl space-y-7'>
        <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
          <div>
            <button
              onClick={() => navigate(-1)}
              className='mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-600'
            >
              <ArrowLeft size={17} />
              Go Back
            </button>
            <div className='flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600'>
              <Building2 size={15} />
              Organization Workspace
            </div>
            <h1 className='mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl'>
              Organization Meetings<span className='text-blue-600'>.</span>
            </h1>
            <p className='mt-2 max-w-xl text-sm leading-6 text-slate-500'>
              Create and join meetings with approved members of your organization.
            </p>
          </div>
          <div className='flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2.5'>
            <CheckCircle2 size={16} className='text-emerald-600' />
            <span className='text-xs font-bold text-emerald-700'>Approved Membership</span>
          </div>
        </div>

        <div className='relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#10265b] via-[#1745a5] to-[#4937b8] p-6 text-white shadow-xl shadow-blue-950/10 sm:p-9'>
          <div className='absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-300/20 blur-3xl' />
          <div className='absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-violet-300/20 blur-3xl' />
          <div className='relative flex flex-col justify-between gap-7 lg:flex-row lg:items-center'>
            <div className='max-w-2xl'>
              <span className='inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-100'>
                <Video size={14} />
                Team collaboration
              </span>
              <h2 className='mt-5 text-3xl font-bold leading-tight sm:text-4xl'>
                Bring your team together.
              </h2>
              <p className='mt-3 max-w-xl text-sm leading-7 text-blue-100'>
                Start a secure organization meeting and collaborate with your approved team members.
              </p>
            </div>
            <div className='hidden h-36 w-36 shrink-0 items-center justify-center rounded-[32px] border border-white/20 bg-white/10 shadow-xl backdrop-blur-sm sm:flex'>
              <VideoIcon size={65} strokeWidth={1.2} />
            </div>
          </div>
        </div>

        <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
          <section className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8'>
            <div className='flex items-center gap-4'>
              <div className='flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600'>
                <Plus size={25} />
              </div>
              <div>
                <h2 className='text-lg font-bold text-slate-900'>Create a Meeting</h2>
                <p className='mt-1 text-xs text-slate-500'>Start a new organization meeting</p>
              </div>
            </div>

            <form onSubmit={createMeeting} className='mt-7 space-y-5'>
              <div>
                <label className='mb-2 block text-sm font-semibold text-slate-700'>
                  Select Organization
                </label>
                <div className='relative'>
                  <select
                    value={organizationId}
                    onChange={event => setOrganizationId(event.target.value)}
                    className='w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-10 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10'
                  >
                    {organizations.map(item => (
                      <option key={item.organizationId} value={item.organizationId}>
                        {item.organizationName}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={18} className='pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400' />
                </div>
              </div>

              {selectedOrganization && (
                <div className='flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5'>
                  <Building2 size={20} className='shrink-0 text-blue-600' />
                  <div className='min-w-0 flex-1'>
                    <p className='truncate text-sm font-bold text-slate-800'>
                      {selectedOrganization.organizationName}
                    </p>
                    <p className='mt-1 text-xs text-slate-500'>
                      {selectedOrganization.organizationType} · {selectedOrganization.role}
                    </p>
                  </div>
                  <CheckCircle2 size={18} className='text-emerald-600' />
                </div>
              )}

              <div>
                <label className='mb-2 block text-sm font-semibold text-slate-700'>
                  Meeting Title
                </label>
                <input
                  type='text'
                  value={meetingTitle}
                  onChange={event => setMeetingTitle(event.target.value)}
                  maxLength={150}
                  placeholder='e.g. Weekly Team Meeting'
                  className='w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10'
                />
              </div>

              <button
                type='submit'
                disabled={creating}
                className='flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60'
              >
                {creating ? (
                  <>
                    <LoaderCircle size={18} className='animate-spin' />
                    Creating Meeting...
                  </>
                ) : (
                  <>
                    <Video size={18} />
                    Create Organization Meeting
                  </>
                )}
              </button>
            </form>
          </section>

          <section className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8'>
            <div className='flex items-center gap-4'>
              <div className='flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600'>
                <Users size={24} />
              </div>
              <div>
                <h2 className='text-lg font-bold text-slate-900'>Join a Meeting</h2>
                <p className='mt-1 text-xs text-slate-500'>Enter an existing meeting code</p>
              </div>
            </div>

            <form onSubmit={joinMeeting} className='mt-7 space-y-5'>
              <div>
                <label className='mb-2 block text-sm font-semibold text-slate-700'>
                  Meeting Code
                </label>
                <input
                  type='text'
                  value={meetingCode}
                  onChange={event => setMeetingCode(event.target.value.toLowerCase())}
                  placeholder='abc-def-ghi'
                  maxLength={11}
                  className='w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-semibold tracking-wider text-slate-800 outline-none transition placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10'
                />
                <p className='mt-2 text-xs text-slate-400'>
                  Enter the meeting code shared by your organization.
                </p>
              </div>

              <div className='rounded-xl border border-violet-100 bg-violet-50/70 p-4'>
                <div className='flex items-center gap-2 text-violet-700'>
                  <Clock3 size={17} />
                  <p className='text-sm font-bold'>Ready to collaborate?</p>
                </div>
                <p className='mt-2 text-xs leading-5 text-violet-700/80'>
                  You can join an active organization meeting using its meeting code.
                  Your access will be checked by the server.
                </p>
              </div>

              <button
                type='submit'
                className='flex w-full items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-5 py-3.5 text-sm font-bold text-violet-700 transition hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-100'
              >
                <Video size={18} />
                Join Organization Meeting
              </button>
            </form>
          </section>
        </div>

        <div className='flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center'>
          <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600'>
            <CheckCircle2 size={22} />
          </div>
          <div className='flex-1'>
            <h3 className='text-sm font-bold text-slate-800'>Organization access is protected</h3>
            <p className='mt-1 text-xs leading-5 text-slate-500'>
              Only approved members can create organization meetings. Meeting access is validated by the backend.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrganizationMeetings
