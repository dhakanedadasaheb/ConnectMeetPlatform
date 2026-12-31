
import { CrownIcon, UsersIcon } from 'lucide-react'

const SessionParticipantsTab = ({ participants = [], host }) => {
  if (participants.length === 0) {
    return (
      <div className='flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-12 text-center'>
        <div className='mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-500'>
          <UsersIcon className='h-7 w-7' />
        </div>
        <p className='text-sm font-semibold text-slate-700'>
          No participants found
        </p>
        <p className='mt-1 text-xs text-slate-400'>
          No participant logs were recorded for this meeting.
        </p>
      </div>
    )
  }

  const hostId = host?.id

  return (
    <div className='space-y-3'>
      {participants.map((p, idx) => {
        const participantUserId = p.user?.id || p.user_id || p.user
        const isHost = Boolean(
          hostId &&
          participantUserId &&
          participantUserId.toString() === hostId.toString()
        )

        const joinedAt = p.joinedAt || p.joined_at

        return (
          <div
            key={p.id || idx}
            className='group relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50/20 hover:shadow-[0_8px_24px_-12px_rgba(37,99,235,0.3)] sm:flex-row sm:items-center sm:justify-between sm:gap-4'
          >
            <div className='absolute bottom-3 left-0 top-3 w-1 rounded-r-full bg-blue-500 opacity-0 transition-opacity duration-200 group-hover:opacity-100' />

            <div className='flex min-w-0 items-center gap-3'>
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-sm font-bold shadow-sm transition-colors duration-200 ${isHost ? 'border-amber-200 bg-amber-50 text-amber-700 group-hover:bg-amber-100' : 'border-blue-100 bg-blue-50 text-blue-700 group-hover:bg-blue-100'}`}>
                {p.name ? p.name.charAt(0).toUpperCase() : '?'}
              </div>

              <div className='min-w-0'>
                <div className='flex flex-wrap items-center gap-2'>
                  <span className='truncate text-sm font-bold text-slate-800'>
                    {p.name || 'Participant'}
                  </span>

                  {isHost && (
                    <span className='inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700'>
                      <CrownIcon className='h-3 w-3' />
                      Host
                    </span>
                  )}
                </div>

                {p.user?.email && (
                  <span className='mt-1 block truncate text-xs text-slate-500'>
                    {p.user.email}
                  </span>
                )}
              </div>
            </div>

            <div className='flex shrink-0 items-center gap-2 pl-14 sm:pl-0'>
              <span className='rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-500 transition-colors group-hover:border-blue-100 group-hover:bg-blue-50/70'>
                <span className='font-semibold text-slate-600'>Joined:</span>{' '}
                {joinedAt
                  ? new Date(joinedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })
                  : 'Unknown'}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default SessionParticipantsTab
