
import { SendIcon, XIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const ChatPanel = ({ isOpen, onClose, messages, onSendMessage, currentUser }) => {
  const [text, setText] = useState("")
  const messageEndRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      messageEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }
  }, [messages, isOpen])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (text.trim()) {
      onSendMessage(text)
      setText("")
    }
  }

  if (!isOpen) {
    return null
  }

  return (
    <aside className='z-30 flex h-full w-full flex-col overflow-hidden border-l border-slate-200 bg-white shadow-2xl animate-in slide-in-from-right duration-200 sm:w-80 lg:w-96'>
      <div className='flex shrink-0 items-center justify-between border-b border-slate-100 bg-gradient-to-r from-white to-blue-50/50 px-4 py-4'>
        <div className='flex items-center gap-3'>
          <div className='flex h-10 w-10 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600'>
            <SendIcon className='h-4 w-4' />
          </div>
          <div>
            <h3 className='text-sm font-bold text-slate-900'>In Meeting Chat</h3>
            <p className='mt-0.5 text-[11px] text-slate-400'>Chat with meeting participants</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className='flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-slate-400 transition-all duration-200 hover:border-red-100 hover:bg-red-50 hover:text-red-600 cursor-pointer'
        >
          <XIcon className='h-5 w-5' />
        </button>
      </div>

      <div className='flex-1 space-y-5 overflow-y-auto bg-slate-50/50 p-4'>
        {messages.length === 0 ? (
          <div className='flex h-full min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-5 text-center'>
            <div className='mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-500'>
              <SendIcon className='h-5 w-5' />
            </div>
            <p className='text-sm font-semibold text-slate-700'>No messages yet</p>
            <p className='mt-1 max-w-52 text-xs leading-5 text-slate-400'>
              Send a message to start chatting with participants!
            </p>
          </div>
        ) : (
          messages.map((msg, i) => {
            const isMe = msg.senderId === currentUser?.id
            return (
              <div key={msg.id || i} className={`group flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                <div className={`mb-1.5 flex items-center gap-2 px-1 ${isMe ? 'flex-row-reverse' : ''}`}>
                  <span className='text-[11px] font-bold text-slate-600'>
                    {isMe ? "You" : msg.senderName}
                  </span>
                  <span className='text-[10px] text-slate-400'>{msg.time}</span>
                </div>

                <div className={`max-w-[88%] break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm transition-all duration-200 group-hover:shadow-md ${isMe ? "rounded-tr-md bg-blue-600 font-medium text-white shadow-blue-600/10" : "rounded-tl-md border border-slate-200 bg-white font-medium text-slate-700 group-hover:border-blue-200"}`}>
                  {msg.text}
                </div>
              </div>
            )
          })
        )}

        <div ref={messageEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className='flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white p-3'
      >
        <input
          type="text"
          placeholder='Type a message...'
          value={text}
          onChange={(e) => setText(e.target.value)}
          className='min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 shadow-sm outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10'
        />

        <button
          type='submit'
          disabled={!text.trim()}
          className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-md hover:shadow-blue-600/25 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 cursor-pointer'
        >
          <SendIcon className='h-4 w-4' />
        </button>
      </form>
    </aside>
  )
}

export default ChatPanel
