
import { useAuth } from '@clerk/react'
import {
  Bot,
  MessageCircle,
  Minus,
  Send,
  Sparkles,
  Trash2,
  User,
  X
} from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const ChatbotWidget = () => {
  const { getToken } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello! I am ConnectMeet AI. How can I help you today?'
    }
  ])

  const handleSend = async (e) => {
    e?.preventDefault()
    const message = input.trim()
    if (!message || isLoading) return
    const userMessage = { role: 'user', content: message }
    const previousHistory = messages.map((item) => ({
      role: item.role,
      content: item.content
    }))
    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsLoading(true)
    try {
      const token = await getToken()
      if (!token) {
        throw new Error('Authentication token not available. Please sign in again.')
      }
      const response = await fetch(`${API_URL}/chatbot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          message,
          history: previousHistory
        })
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Unable to get chatbot response.')
      }
      if (!data.reply) {
        throw new Error('The chatbot returned an empty response.')
      }
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }])
    } catch (error) {
      console.error('Chatbot error:', error)
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, I could not process your message. Please try again.'
        }
      ])
      toast.error(error.message || 'Chatbot request failed.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleNewChat = () => {
    if (isLoading) return
    setMessages([
      {
        role: 'assistant',
        content: 'Hello! I am ConnectMeet AI. How can I help you today?'
      }
    ])
    setInput('')
  }

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group fixed bottom-7 right-7 z-[100] flex h-[62px] w-[62px] items-center justify-center rounded-[21px] border border-white/20 bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 text-white shadow-[0_12px_35px_rgba(37,99,235,0.35)] transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:shadow-[0_18px_42px_rgba(37,99,235,0.42)] active:scale-95"
          aria-label="Open ConnectMeet AI chatbot"
        >
          <MessageCircle size={27} strokeWidth={2.2} className="transition-transform duration-300 group-hover:rotate-[-8deg]" />
          <span className="absolute -right-1 -top-1 h-4 w-4 rounded-full border-[3px] border-white bg-emerald-500" />
          <span className="absolute inset-0 rounded-[21px] border border-white/20" />
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-5 right-5 z-[100] flex h-[min(680px,calc(100dvh-40px))] w-[min(420px,calc(100vw-24px))] flex-col overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_25px_90px_rgba(15,23,42,0.24)] animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 px-5 py-5 text-white">
            <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-16 left-20 h-36 w-36 rounded-full bg-indigo-300/20 blur-2xl" />
            <div className="relative flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 shadow-inner backdrop-blur-md">
                  <Bot size={26} />
                  <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-[2.5px] border-blue-600 bg-emerald-400" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold tracking-tight">ConnectMeet AI</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-blue-100">
                    <Sparkles size={12} />
                    Your intelligent meeting assistant
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  onClick={handleNewChat}
                  disabled={isLoading}
                  title="New chat"
                  className="rounded-xl p-2.5 text-white/80 transition-all duration-200 hover:bg-white/15 hover:text-white hover:scale-105 disabled:opacity-50"
                >
                  <Trash2 size={17} />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  title="Minimize chatbot"
                  className="rounded-xl p-2.5 text-white/80 transition-all duration-200 hover:bg-white/15 hover:text-white hover:scale-105"
                >
                  <Minus size={19} />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  title="Close chatbot"
                  className="rounded-xl p-2.5 text-white/80 transition-all duration-200 hover:bg-white/15 hover:text-white hover:scale-105"
                >
                  <X size={19} />
                </button>
              </div>
            </div>
            <div className="relative mt-4 flex items-center justify-between rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
              <span className="text-[11px] font-medium text-blue-50">Ready to help you</span>
              <span className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                Assistant
              </span>
            </div>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto bg-gradient-to-b from-slate-50 via-white to-slate-50/70 p-4 sm:p-5">
            {messages.map((item, index) => (
              <div
                key={index}
                className={`flex items-end gap-2.5 ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {item.role === 'assistant' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700 shadow-sm">
                    <Bot size={17} />
                  </div>
                )}
                <div
                  className={`max-w-[82%] whitespace-pre-wrap break-words rounded-[19px] px-4 py-3.5 text-[13px] leading-[1.7] shadow-sm ${
                    item.role === 'user'
                      ? 'rounded-br-md bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-blue-600/15'
                      : 'rounded-bl-md border border-slate-200/80 bg-white text-slate-700 shadow-[0_3px_12px_rgba(15,23,42,0.04)]'
                  }`}
                >
                  {item.content}
                </div>
                {item.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-600 shadow-sm">
                    <User size={17} />
                  </div>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex items-end gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700">
                  <Sparkles size={17} />
                </div>
                <div className="flex items-center gap-2 rounded-[19px] rounded-bl-md border border-slate-200/80 bg-white px-4 py-3.5 text-xs font-medium text-slate-500 shadow-sm">
                  <span>Thinking</span>
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="shrink-0 border-t border-slate-100 bg-white p-4">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 transition-all duration-200 focus-within:border-blue-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-50">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask ConnectMeet AI anything..."
                maxLength={4000}
                disabled={isLoading}
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-[13px] text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20 transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-blue-600/25 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
                aria-label="Send message"
              >
                <Send size={17} />
              </button>
            </div>
            <p className="mt-3 text-center text-[10px] font-medium text-slate-400">
              Powered by <span className="text-blue-600">ConnectMeet AI</span>
            </p>
          </form>
        </div>
      )}
    </>
  )
}

export default ChatbotWidget
