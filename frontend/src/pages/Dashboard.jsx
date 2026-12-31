
import { useAuth, useUser } from '@clerk/react'
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  CheckCircle2Icon,
  Clock3Icon,
  KeyboardIcon,
  LockKeyholeIcon,
  PlusIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
  VideoIcon,
  XIcon,
  ZapIcon
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { dummyStats } from '../assets/asset'

const API_URL = 'http://localhost:8080/api'

const Dashboard = () => {
  const { user } = useUser()
  const { getToken, isLoaded, isSignedIn } = useAuth()
  const navigate = useNavigate()
  const [isCreating, setIsCreating] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [meetingTitle, setMeetingTitle] = useState('')
  const [joinId, setJoinId] = useState('')
  const [currentTime, setCurrentTime] = useState(new Date())
  const stats = dummyStats
  const firstName = user?.firstName || user?.fullName?.split(' ')[0] || 'there'

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && !isCreating) setShowCreateModal(false)
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isCreating])

  const handleCreateMeeting = async (e) => {
    e.preventDefault()
    const cleanTitle = meetingTitle.trim()
    if (!cleanTitle) {
      toast.error('Please enter a meeting title')
      return
    }
    if (!isLoaded || !isSignedIn) {
      toast.error('Please log in first')
      return
    }
    setIsCreating(true)
    try {
      const token = await getToken()
      if (!token) throw new Error('Authentication token not available. Please log in again.')
      const response = await fetch(`${API_URL}/meetings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title: cleanTitle })
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || data.message || `Request failed: ${response.status}`)
      }
      if (!data.success || !data.meeting?.meeting_id) {
        throw new Error('Invalid response received from server')
      }
      toast.success('Meeting created successfully!')
      setShowCreateModal(false)
      setMeetingTitle('')
      navigate(`/meeting/${encodeURIComponent(data.meeting.meeting_id)}`)
    } catch (error) {
      console.error('Create meeting error:', error)
      toast.error(error.message || 'Failed to create meeting')
    } finally {
      setIsCreating(false)
    }
  }

  const handleJoinMeeting = (e) => {
    e.preventDefault()
    const cleanId = joinId.trim()
    if (!/^[a-z]{3}(?:-[a-z]{3}){2}$/.test(cleanId)) {
      toast.error('Please enter a valid meeting ID')
      return
    }
    navigate(`/meeting/${encodeURIComponent(cleanId)}`)
  }

  return (
    <main className="relative flex-1 w-full overflow-hidden">
      <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-blue-200/30 blur-3xl" />
      <div className="pointer-events-none absolute top-80 -right-40 h-96 w-96 rounded-full bg-indigo-200/30 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
        <div className="mb-9 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/80 px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-sm">
              <SparklesIcon size={14} />
              YOUR COLLABORATION SPACE
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Good {currentTime.getHours() < 12 ? 'morning' : currentTime.getHours() < 17 ? 'afternoon' : 'evening'}, {firstName}
              <span className="text-blue-600">.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-slate-500 sm:text-base">
              Bring your team together. Start a meeting, join a conversation, and make great things happen.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 shadow-sm sm:self-auto">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <CalendarDaysIcon size={19} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">TODAY</p>
              <p className="text-sm font-semibold text-slate-800">
                {currentTime.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#101d43] via-[#172e65] to-[#244db5] p-7 text-white shadow-xl shadow-blue-950/15 sm:p-9 lg:col-span-7 lg:p-11">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl" />
            <div className="relative z-10">
              <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-medium text-blue-100 backdrop-blur">
                <ShieldCheckIcon size={15} />
                Secure meetings. Seamless collaboration.
              </div>
              <h2 className="max-w-xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-[2.8rem]">
                Make every
                <span className="block text-blue-300">conversation</span>
                count.
              </h2>
              <p className="mt-5 max-w-md text-sm leading-7 text-blue-100/80 sm:text-base">
                Meet face-to-face, share your ideas, and collaborate with your team from anywhere.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  disabled={!isLoaded || !isSignedIn || isCreating}
                  className="group inline-flex items-center justify-center gap-2.5 rounded-xl bg-white px-6 py-4 text-sm font-bold text-blue-900 shadow-lg shadow-black/10 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <PlusIcon size={19} />
                  Start a new meeting
                  <ArrowRightIcon size={16} className="transition-transform group-hover:translate-x-1" />
                </button>
                <div className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-4 text-sm font-medium text-white backdrop-blur">
                  <LockKeyholeIcon size={16} className="text-blue-200" />
                  Private workspace
                </div>
              </div>
              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/15 pt-6 text-xs font-medium text-blue-100/80">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2Icon size={15} className="text-emerald-300" />
                  Easy to join
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2Icon size={15} className="text-emerald-300" />
                  Real-time collaboration
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2Icon size={15} className="text-emerald-300" />
                  Built for everyone
                </span>
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-5 lg:col-span-5">
            <div className="relative flex-1 overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-500">Your local time</p>
                  <h2 className="mt-2 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                    {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </h2>
                  <p className="mt-2 text-sm font-medium text-blue-600">
                    {currentTime.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <Clock3Icon size={23} />
                </div>
              </div>
              <div className="mt-7 rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Signed in account</p>
                <p className="mt-2 truncate text-sm font-semibold text-slate-800">
                  {user?.primaryEmailAddress?.emailAddress || 'Account connected'}
                </p>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Account active
                  </span>
                  <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${stats.plan === 'premium' ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-600'}`}>
                    {stats.plan || 'Free'} plan
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-500">Meeting activity</p>
                  <h3 className="mt-1 text-xl font-bold text-slate-900">Your workspace</h3>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <VideoIcon size={21} />
                </div>
              </div>
              <div className="mt-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-3xl font-bold tracking-tight text-slate-900">{stats.monthlyCount ?? 0}</p>
                  <p className="mt-1 text-xs text-slate-500">Meetings created</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-slate-700">
                    {stats.monthlyLimit ? `${stats.monthlyCount} / ${stats.monthlyLimit}` : 'Unlimited'}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Monthly usage</p>
                </div>
              </div>
              {stats.monthlyLimit && (
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all"
                    style={{ width: `${Math.min(100, (stats.monthlyCount / stats.monthlyLimit) * 100)}%` }}
                  />
                </div>
              )}
            </div>
          </section>
        </div>

        <section className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <form onSubmit={handleJoinMeeting} className="flex flex-col justify-between gap-5 rounded-[1.75rem] border border-slate-200/80 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <KeyboardIcon size={21} />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">Join a meeting</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">Have a meeting code? Enter it below to join.</p>
              </div>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600">Join</span>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                placeholder="abc-def-ghi"
                value={joinId}
                onChange={(e) => setJoinId(e.target.value.toLowerCase())}
                maxLength={11}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
              />
              <button
                type="submit"
                disabled={!joinId.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Join now
                <ArrowRightIcon size={16} />
              </button>
            </div>
          </form>

          <div className="flex flex-col justify-between gap-5 rounded-[1.75rem] border border-slate-200/80 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <UsersIcon size={21} />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">Collaborate together</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">Share ideas and work together with your team in real time.</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600">Connect</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <ZapIcon size={15} className="text-amber-500" />
              Meetings, notes, presentations and more
            </div>
          </div>
        </section>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-200/70 pt-5 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
          <p>ConnectMeet · Bring people closer, wherever they are.</p>
          <p className="inline-flex items-center gap-1.5">
            <ShieldCheckIcon size={13} />
            Your workspace, your conversations.
          </p>
        </div>
      </div>

      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !isCreating) setShowCreateModal(false)
          }}
        >
          <div className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/50 bg-white p-7 shadow-2xl sm:p-9">
            <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-blue-100/70 blur-3xl" />
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              disabled={isCreating}
              className="absolute right-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900 disabled:opacity-50"
              aria-label="Close"
            >
              <XIcon size={18} />
            </button>
            <div className="relative z-10">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
                <VideoIcon size={26} />
              </div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Let's get started</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Create a meeting</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Give your meeting a name and invite people to connect.</p>
              <form onSubmit={handleCreateMeeting} className="mt-7">
                <label htmlFor="meetingTitle" className="mb-2 block text-sm font-semibold text-slate-700">
                  Meeting title
                </label>
                <input
                  id="meetingTitle"
                  type="text"
                  placeholder="e.g. Project Discussion"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  maxLength={255}
                  autoFocus
                  disabled={isCreating}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
                />
                <div className="mt-2 flex justify-between text-xs text-slate-400">
                  <span>Choose a clear meeting name</span>
                  <span>{meetingTitle.length}/255</span>
                </div>
                <div className="mt-7 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    disabled={isCreating}
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-3.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating || !meetingTitle.trim() || !isLoaded || !isSignedIn}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isCreating ? 'Creating...' : 'Create meeting'}
                    {!isCreating && <ArrowRightIcon size={16} />}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default Dashboard
