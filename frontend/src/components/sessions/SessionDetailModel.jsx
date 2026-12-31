
import { XIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import SessionChatTab from './SessionChatTab'
import SessionParticipantsTab from './SessionParticipantsTab'

const SessionDetailModel = ({ session, onClose }) => {
  const [activeTab, setActiveTab] = useState('chat')

  useEffect(() => {
    setActiveTab('chat')
  }, [session])

  if (!session) return null

  const isEnded = session.status === 'ended'
  const meetingId = session.meetingId || session.meeting_id
  const createdAt = session.createdAt || session.created_at
  const participants = session.participants || []
  const messages = session.messages || []

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5'>
      <div className='flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_25px_80px_-20px_rgba(15,23,42,0.35)] animate-in fade-in zoom-in duration-150'>
        <div className='relative border-b border-slate-100 bg-gradient-to-br from-white via-white to-blue-50/50 p-5 sm:p-7'>
          <div className='flex items-start justify-between gap-4'>
            <div className='min-w-0 flex-1'>
              <div className='mb-3 flex flex-wrap items-center gap-2'>
                <span className='inline-flex max-w-full items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-600'>
                  <span className='h-1.5 w-1.5 rounded-full bg-blue-500' />
                  <span className='truncate'>ID: {meetingId}</span>
                </span>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${isEnded ? 'border border-slate-200 bg-slate-100 text-slate-600' : 'border border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${isEnded ? 'bg-slate-400' : 'bg-emerald-500'}`} />
                  {isEnded ? 'Ended' : 'Active'}
                </span>
              </div>

              <h2 className='break-words text-xl font-bold tracking-tight text-slate-900 sm:text-2xl'>
                {session.title || 'Meeting Details'}
              </h2>

              <p className='mt-2 break-words text-xs leading-relaxed text-slate-500 sm:text-sm'>
                <span className='font-semibold text-slate-700'>Host:</span> {session.host?.name || 'Host'}
                <span className='mx-2 text-slate-300'>•</span>
                <span className='font-semibold text-slate-700'>Created:</span>{' '}
                {createdAt ? new Date(createdAt).toLocaleString() : 'Unknown'}
              </p>
            </div>

            <button
              onClick={onClose}
              className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition-all duration-200 hover:border-red-200 hover:bg-red-50 hover:text-red-600 hover:shadow-md cursor-pointer'
              aria-label='Close session details'
            >
              <XIcon className='h-5 w-5' />
            </button>
          </div>
        </div>

        <div className='flex shrink-0 gap-1 overflow-x-auto border-b border-slate-100 bg-slate-50/70 px-4 sm:px-7'>
          <button
            onClick={() => setActiveTab('chat')}
            className={`relative flex shrink-0 items-center gap-2 border-b-2 px-3 py-4 text-xs font-semibold transition-all duration-200 cursor-pointer sm:px-4 sm:text-sm ${activeTab === 'chat' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'}`}
          >
            Chat Transcript
            <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${activeTab === 'chat' ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-600'}`}>
              {messages.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('participants')}
            className={`relative flex shrink-0 items-center gap-2 border-b-2 px-3 py-4 text-xs font-semibold transition-all duration-200 cursor-pointer sm:px-4 sm:text-sm ${activeTab === 'participants' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'}`}
          >
            Participants Log
            <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${activeTab === 'participants' ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-600'}`}>
              {participants.length}
            </span>
          </button>
        </div>

        <div className='min-h-0 min-h-75 flex-1 overflow-y-auto bg-slate-50/40 p-4 sm:p-7'>
          {activeTab === 'chat' ? (
            <SessionChatTab messages={messages} />
          ) : (
            <SessionParticipantsTab
              participants={participants}
              host={session.host}
            />
          )}
        </div>
      </div>
    </div>
  )
}

export default SessionDetailModel
