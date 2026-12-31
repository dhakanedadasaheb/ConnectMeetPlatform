
import { MessageSquareIcon } from 'lucide-react'

const SessionChatTab = ({ messages = [] }) => {
  if (messages.length === 0) {
    return (
      <div className='flex min-h-[280px] h-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-12 text-center transition-all duration-300 hover:border-blue-300 hover:bg-blue-50/40'>
        <div className='mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-100 bg-white text-blue-500 shadow-sm transition-all duration-300 hover:border-blue-300 hover:shadow-md'>
          <MessageSquareIcon className='h-7 w-7' />
        </div>
        <h3 className='text-base font-bold text-slate-800'>
          No messages yet
        </h3>
        <p className='mt-2 max-w-sm text-sm leading-6 text-slate-500'>
          No chat messages were recorded in this meeting session.
        </p>
      </div>
    )
  }

  return (
    <div className='space-y-3'>
      {messages.map((msg, idx) => {
        const senderName = msg.senderName || msg.sender_name
        const messageTime = msg.timestamp

        return (
          <div
            key={msg.id || idx}
            className='group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.025)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50/20 hover:shadow-[0_8px_22px_rgba(37,99,235,0.09)] sm:p-5'
          >
            <div className='absolute bottom-3 left-0 top-3 w-[3px] rounded-r-full bg-blue-500 opacity-0 transition-all duration-300 group-hover:opacity-100' />

            <div className='mb-2 flex flex-wrap items-center justify-between gap-2'>
              <div className='flex min-w-0 items-center gap-2.5'>
                <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-xs font-bold text-blue-700 transition-all duration-300 group-hover:border-blue-200 group-hover:bg-blue-100'>
                  {(senderName || 'Unknown').charAt(0).toUpperCase()}
                </div>

                <div className='min-w-0'>
                  <span className='block truncate text-sm font-bold text-slate-800 transition-colors duration-300 group-hover:text-blue-700'>
                    {senderName || 'Unknown'}
                  </span>
                  <span className='text-[10px] font-medium text-slate-400'>
                    Meeting participant
                  </span>
                </div>
              </div>

              <span className='shrink-0 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-[10px] font-semibold text-slate-500 transition-all duration-300 group-hover:border-blue-100 group-hover:bg-blue-50 group-hover:text-blue-600'>
                {messageTime
                  ? new Date(messageTime).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })
                  : ''}
              </span>
            </div>

            <div className='pl-0 sm:pl-11'>
              <p className='whitespace-pre-wrap break-words text-sm font-normal leading-7 text-slate-600 transition-colors duration-300 group-hover:text-slate-800'>
                {msg.text}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default SessionChatTab
