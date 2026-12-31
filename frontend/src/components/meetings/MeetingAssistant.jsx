
import { useAuth } from '@clerk/react'
import { Bot, Loader2, Send, User, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const MeetingAssistant = ({ meetingId, onClose, messages = [], transcript = '' }) => {
  const { getToken } = useAuth()

  const [prompt, setPrompt] = useState('')
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)

  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history, loading])

  const sendPrompt = async () => {
    const value = prompt.trim()

    if (!value || loading) return

    const userMessage = {
      id: Date.now(),
      text: value,
      role: 'user'
    }

    setHistory(previous => [...previous, userMessage])
    setPrompt('')
    setLoading(true)

    try {
      const token = await getToken()

      const meetingMessages = Array.isArray(messages)
        ? messages.map(item => ({
            sender: item.senderName || item.sender_name || 'Participant',
            text: item.text || item.message || item.content || ''
          })).filter(item => item.text.trim())
        : []

      const response = await fetch(
        `${API_BASE_URL}/meetings/${meetingId}/assistant`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            prompt: value,
            meetingContent: [
              transcript ? `TRANSCRIPT:\n${transcript}` : '',
              meetingMessages.length
                ? `CHAT MESSAGES:\n${meetingMessages.map(item => `${item.sender}: ${item.text}`).join('\n')}`
                : ''
            ].filter(Boolean).join('\n\n'),
            conversationHistory: history.map(item => ({
              role: item.role,
              text: item.text
            }))
          })
        }
      )

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || 'Assistant request failed')
      }

      const data = await response.json()

      const answer = data.answer || data.response || data.message

      if (!answer) {
        throw new Error('Assistant returned an empty response')
      }

      setHistory(previous => [
        ...previous,
        {
          id: Date.now() + 1,
          text: answer,
          role: 'assistant'
        }
      ])
    } catch (error) {
      console.error('Meeting Assistant error:', error)

      setHistory(previous => [
        ...previous,
        {
          id: Date.now() + 1,
          text: error.message || 'Unable to get a response. Please try again.',
          role: 'error'
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#0b1120] text-white">
      <header className="relative flex h-[72px] shrink-0 items-center justify-between gap-3 overflow-hidden border-b border-white/10 bg-[#111a2c] px-4 sm:px-5">
        <div className="pointer-events-none absolute -right-10 -top-16 h-36 w-36 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="relative flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/15 text-blue-400 shadow-lg shadow-blue-500/10">
            <Bot size={23} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold tracking-wide text-white sm:text-base">
                Meeting Assistant
              </h2>
              <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                AI Powered
              </span>
            </div>
            <p className="mt-1 truncate text-[11px] text-slate-400">
              Meeting {meetingId}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 text-slate-400 transition-all duration-200 hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-400"
          aria-label="Close assistant"
        >
          <X size={19} />
        </button>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto bg-[#0b1120] p-3 sm:p-5">
        {history.length === 0 && (
          <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center py-10 text-center">
            <div className="relative mb-6">
              <div className="absolute inset-0 rounded-3xl bg-blue-500/20 blur-2xl" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl border border-blue-400/20 bg-gradient-to-br from-blue-500/20 to-indigo-500/10 text-blue-400 shadow-xl shadow-blue-950/30">
                <Bot size={39} />
              </div>
            </div>

            <span className="mb-3 rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-300">
              Your Meeting Companion
            </span>

            <h3 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              How can I help with this meeting?
            </h3>

            <p className="mt-3 max-w-md text-sm leading-6 text-slate-400">
              Ask questions, prepare agendas, summarize discussions, or organize meeting tasks.
            </p>

            <div className="mt-7 grid w-full max-w-lg grid-cols-1 gap-2 text-left sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#111a2c] p-3 transition-all hover:border-blue-400/30 hover:bg-blue-500/5">
                <p className="text-xs font-semibold text-slate-200">Meeting summary</p>
                <p className="mt-1 text-[11px] leading-5 text-slate-500">Help organize the key discussion points.</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#111a2c] p-3 transition-all hover:border-blue-400/30 hover:bg-blue-500/5">
                <p className="text-xs font-semibold text-slate-200">Action items</p>
                <p className="mt-1 text-[11px] leading-5 text-slate-500">Identify tasks and meeting follow-ups.</p>
              </div>
            </div>
          </div>
        )}

        {history.map(item => (
          <div
            key={item.id}
            className={`mx-auto flex max-w-3xl gap-3 ${
              item.role === 'user' ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
              item.role === 'user'
                ? 'border-blue-400/20 bg-blue-500/15 text-blue-400'
                : item.role === 'error'
                  ? 'border-red-400/20 bg-red-500/10 text-red-400'
                  : 'border-indigo-400/20 bg-indigo-500/15 text-indigo-400'
            }`}>
              {item.role === 'user' ? <User size={17} /> : <Bot size={18} />}
            </div>

            <div className={`min-w-0 max-w-[85%] overflow-hidden rounded-2xl border p-3.5 shadow-lg sm:p-4 ${
              item.role === 'user'
                ? 'rounded-tr-md border-blue-400/20 bg-blue-600/15'
                : item.role === 'error'
                  ? 'rounded-tl-md border-red-400/20 bg-red-500/10'
                  : 'rounded-tl-md border-white/10 bg-[#151f32]'
            }`}>
              <div className="mb-2 flex items-center gap-2">
                <p className={`text-[11px] font-bold ${
                  item.role === 'user'
                    ? 'text-blue-300'
                    : item.role === 'error'
                      ? 'text-red-400'
                      : 'text-indigo-300'
                }`}>
                  {item.role === 'user'
                    ? 'You'
                    : item.role === 'error'
                      ? 'Error'
                      : 'Meeting Assistant'}
                </p>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-200">
                {item.text}
              </p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-500/15 text-indigo-400">
              <Bot size={18} />
            </div>
            <div className="flex items-center gap-3 rounded-2xl rounded-tl-md border border-white/10 bg-[#151f32] px-4 py-3">
              <Loader2 size={17} className="animate-spin text-blue-400" />
              <p className="text-xs font-medium text-slate-400">
                Assistant is thinking...
              </p>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="shrink-0 border-t border-white/10 bg-[#111a2c] p-3 sm:p-4">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#0b1120] p-2 transition-all duration-200 focus-within:border-blue-500/60 focus-within:shadow-[0_0_0_3px_rgba(59,130,246,0.10)]">
            <input
              value={prompt}
              onChange={event => setPrompt(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  sendPrompt()
                }
              }}
              disabled={loading}
              placeholder="Ask your meeting assistant..."
              className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 disabled:opacity-50"
            />

            <button
              type="button"
              onClick={sendPrompt}
              disabled={!prompt.trim() || loading}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-500/30 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
              aria-label="Send message"
            >
              {loading ? (
                <Loader2 size={19} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}
            </button>
          </div>
          <p className="mt-2 text-center text-[10px] text-slate-500">
            Press Enter to send your message
          </p>
        </div>
      </div>
    </div>
  )
}

export default MeetingAssistant
