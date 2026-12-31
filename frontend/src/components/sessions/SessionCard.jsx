
import { CalendarIcon, MessageSquareIcon, UsersIcon } from 'lucide-react'

const SessionCard = ({ session, onOpenDetails, onRejoin }) => {
  const isEnded = session.status === 'ended'
  const meetingId = session.meetingId || session.meeting_id
  const createdAt = session.createdAt || session.created_at

  return (
    <div className='group relative flex h-full flex-col justify-between space-y-5 overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.04)] transition-all duration-300 ease-out hover:-translate-y-1 hover:border-blue-400 hover:shadow-[0_14px_35px_rgba(37,99,235,0.13)] sm:p-6'>
      <div className='pointer-events-none absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500 transition-transform duration-300 group-hover:scale-x-100' />

      <div className='pointer-events-none absolute -right-16 -top-16 h-36 w-36 rounded-full bg-blue-100/0 blur-3xl transition-all duration-500 group-hover:bg-blue-100/80' />

      <div className='relative space-y-5'>
        <div className='flex items-center justify-between gap-2'>
          <span className='max-w-[70%] truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-[11px] font-semibold text-slate-500 transition-colors duration-300 group-hover:border-blue-200 group-hover:bg-blue-50 group-hover:text-blue-700'>
            ID: {meetingId}
          </span>

          <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors duration-300 ${isEnded ? 'border-slate-200 bg-slate-100 text-slate-500' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${isEnded ? 'bg-slate-400' : 'bg-emerald-500'}`} />
            {isEnded ? 'Ended' : 'Active'}
          </span>
        </div>

        <div>
          <h3 className='truncate text-lg font-bold tracking-tight text-slate-900 transition-colors duration-300 group-hover:text-blue-700 sm:text-xl'>
            {session.title || 'Instant Meeting'}
          </h3>

          <p className='mt-3 flex items-center gap-2 text-xs font-medium text-slate-400'>
            <span className='flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-all duration-300 group-hover:bg-blue-100 group-hover:text-blue-600'>
              <CalendarIcon className='h-3.5 w-3.5' />
            </span>
            <span>
              {createdAt
                ? new Date(createdAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })
                : 'Date unavailable'}
            </span>
          </p>
        </div>
      </div>

      <div className='relative grid grid-cols-2 gap-3 border-t border-slate-100 pt-4'>
        <div className='flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3 transition-all duration-300 hover:border-blue-200 hover:bg-blue-50 hover:shadow-sm'>
          <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 transition-transform duration-300 hover:scale-110'>
            <UsersIcon className='h-4 w-4' />
          </div>
          <div className='min-w-0'>
            <p className='text-base font-bold leading-5 text-slate-900'>
              {session.participants?.length || 0}
            </p>
            <p className='mt-1 truncate text-[10px] font-semibold text-slate-500 sm:text-xs'>
              Participants
            </p>
          </div>
        </div>

        <div className='flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3 transition-all duration-300 hover:border-indigo-200 hover:bg-indigo-50 hover:shadow-sm'>
          <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 transition-transform duration-300 hover:scale-110'>
            <MessageSquareIcon className='h-4 w-4' />
          </div>
          <div className='min-w-0'>
            <p className='text-base font-bold leading-5 text-slate-900'>
              {session.messages?.length || 0}
            </p>
            <p className='mt-1 truncate text-[10px] font-semibold text-slate-500 sm:text-xs'>
              Messages
            </p>
          </div>
        </div>
      </div>

      <div className='relative flex items-center gap-3 border-t border-slate-100 pt-4'>
        <button
          onClick={() => onOpenDetails(session.id)}
          className='w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-bold text-slate-700 transition-all duration-300 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 hover:shadow-[0_4px_12px_rgba(37,99,235,0.10)] active:scale-[0.98] sm:px-4'
        >
          View Details
        </button>

        {!isEnded && (
          <button
            onClick={() => onRejoin(meetingId)}
            className='w-full rounded-xl border border-blue-600 bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-3 text-xs font-bold text-white shadow-sm shadow-blue-500/20 transition-all duration-300 hover:border-indigo-600 hover:from-blue-700 hover:to-indigo-700 hover:shadow-[0_6px_18px_rgba(37,99,235,0.30)] active:scale-[0.98] sm:px-4'
          >
            Re-join
          </button>
        )}
      </div>
    </div>
  )
}

export default SessionCard
