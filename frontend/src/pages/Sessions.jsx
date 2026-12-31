
import { useAuth } from '@clerk/react'
import { ArrowLeftIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'react-hot-toast'
import { Link, useNavigate } from 'react-router-dom'
import EmptySessions from '../components/sessions/EmptySessions'
import SessionCard from '../components/sessions/SessionCard'
import SessionDetailModel from '../components/sessions/SessionDetailModel'

const API_URL = 'http://localhost:8080/api'

const Sessions = () => {
  const { getToken, isLoaded, isSignedIn } = useAuth()
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedSession, setSelectedSession] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const fetchSessions = async () => {
      if (!isLoaded) return

      if (!isSignedIn) {
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const token = await getToken()

        if (!token) {
          throw new Error('Authentication token not available. Please log in again.')
        }

        const response = await fetch(`${API_URL}/meetings/sessions`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || data.error || 'Unable to load sessions')
        }

        const meetingList = (data.meetings || []).map((meeting) => ({
          ...meeting,
          meetingId: meeting.meeting_id,
          createdAt: meeting.created_at,
          endedAt: meeting.ended_at,
          host: meeting.host,
          participants: meeting.participants || [],
          messages: meeting.messages || []
        }))

        setSessions(meetingList)
      } catch (error) {
        console.error('Fetch sessions error:', error)
        toast.error(error.message || 'Failed to load meeting sessions')
      } finally {
        setLoading(false)
      }
    }

    fetchSessions()
  }, [isLoaded, isSignedIn, getToken])

  const openSessionDetails = (sessionId) => {
    const session = sessions.find(
      (s) => s.id === sessionId || s.meetingId === sessionId
    )

    if (session) {
      setSelectedSession(session)
    }
  }

  return (
    <main className='relative min-h-full w-full flex-1 overflow-hidden bg-[#f7f9fd]'>
      <div className='pointer-events-none absolute -right-40 -top-40 h-[550px] w-[550px] rounded-full bg-blue-200/30 blur-[110px]' />
      <div className='pointer-events-none absolute -left-40 top-[40%] h-[450px] w-[450px] rounded-full bg-indigo-200/20 blur-[110px]' />

      <div className='relative mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-7 sm:py-9 lg:px-10 lg:py-11'>
        <div className='mb-8'>
          <Link
            to='/dashboard'
            className='group inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 hover:shadow-[0_5px_18px_rgba(37,99,235,0.12)]'
          >
            <ArrowLeftIcon size={16} className='transition-transform duration-300 group-hover:-translate-x-1' />
            Back to Dashboard
          </Link>
        </div>

        <section className='relative mb-10 overflow-hidden rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)] transition-all duration-300 hover:border-blue-200 hover:shadow-[0_10px_35px_rgba(37,99,235,0.08)] sm:p-8 lg:p-10'>
          <div className='pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-blue-100/60 blur-3xl' />
          <div className='pointer-events-none absolute -bottom-32 right-[25%] h-64 w-64 rounded-full bg-indigo-100/40 blur-3xl' />

          <div className='relative flex flex-col justify-between gap-8 md:flex-row md:items-center'>
            <div className='max-w-2xl'>
              <div className='mb-5 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3.5 py-2 text-[11px] font-bold tracking-[0.15em] text-blue-700 transition-all duration-300 hover:border-blue-300 hover:bg-blue-100'>
                <span className='h-2 w-2 rounded-full bg-blue-600' />
                CONNECTMEET WORKSPACE
              </div>

              <h1 className='text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[44px]'>
                Meeting Sessions<span className='text-blue-600'>.</span>
              </h1>

              <p className='mt-3 max-w-xl text-sm leading-7 text-slate-500 sm:text-base'>
                All your conversations, meeting history, participant activity, and chat transcripts in one place.
              </p>

              <div className='mt-6 flex flex-wrap gap-3'>
                <span className='inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 hover:shadow-md'>
                  <span className='h-2 w-2 rounded-full bg-emerald-500' />
                  Meeting History
                </span>
                <span className='inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 hover:shadow-md'>
                  <span className='h-2 w-2 rounded-full bg-blue-500' />
                  Participant Logs
                </span>
                <span className='inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 hover:shadow-md'>
                  <span className='h-2 w-2 rounded-full bg-violet-500' />
                  Chat Transcripts
                </span>
              </div>
            </div>

            <div className='flex shrink-0 items-center gap-4 self-start rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-400 hover:shadow-[0_10px_28px_rgba(37,99,235,0.14)] md:self-center'>
              <div className='flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20'>
                <span className='text-2xl font-extrabold'>
                  {loading ? '—' : sessions.length}
                </span>
              </div>
              <div>
                <p className='text-2xl font-extrabold tracking-tight text-slate-900'>
                  {loading ? 'Loading' : sessions.length}
                </p>
                <p className='mt-1 text-xs font-semibold text-slate-500'>
                  Total Sessions
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className='mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
          <div>
            <h2 className='text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl'>
              Your Meeting History
            </h2>
            <p className='mt-1.5 text-sm text-slate-500'>
              Select a session to explore its details.
            </p>
          </div>

          {!loading && sessions.length > 0 && (
            <span className='w-fit rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 transition-all duration-300 hover:border-blue-400 hover:bg-blue-100 hover:shadow-sm'>
              {sessions.length} {sessions.length === 1 ? 'Session' : 'Sessions'}
            </span>
          )}
        </div>

        {loading ? (
          <div className='flex min-h-[340px] flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-lg'>
            <div className='relative flex h-14 w-14 items-center justify-center'>
              <div className='absolute inset-0 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-600' />
              <div className='h-3 w-3 rounded-full bg-blue-600' />
            </div>
            <h3 className='mt-5 text-base font-bold text-slate-800'>
              Loading your sessions
            </h3>
            <p className='mt-2 text-sm text-slate-500'>
              Please wait while we retrieve your meeting history.
            </p>
          </div>
        ) : sessions.length === 0 ? (
          <div className='rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:border-blue-400 hover:shadow-[0_12px_30px_rgba(37,99,235,0.10)] sm:p-8'>
            <EmptySessions />
          </div>
        ) : (
          <div className='grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 xl:gap-6'>
            {sessions.map((session) => (
              <div
                key={session.id}
                className='group min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-blue-400 hover:shadow-[0_12px_30px_rgba(37,99,235,0.14)]'
              >
                <SessionCard
                  session={session}
                  onOpenDetails={openSessionDetails}
                  onRejoin={(meetingId) =>
                    navigate(`/meeting/${encodeURIComponent(meetingId)}`)
                  }
                />
              </div>
            ))}
          </div>
        )}

        <div className='mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 py-6 text-center sm:flex-row sm:text-left'>
          <p className='text-xs font-medium text-slate-400'>
            © ConnectMeet · Free video meetings and collaboration
          </p>
          <p className='text-xs text-slate-400'>
            Your meetings. Your conversations. All in one place.
          </p>
        </div>
      </div>

      <SessionDetailModel
        session={selectedSession}
        onClose={() => setSelectedSession(null)}
      />
    </main>
  )
}

export default Sessions
