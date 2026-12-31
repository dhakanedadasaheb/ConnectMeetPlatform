
import { useAuth } from '@clerk/react'
import {
  Bot,
  FileText,
  Lightbulb,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  Trash2,
  User,
  Video
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const suggestions = [
  {
    icon: Video,
    title: 'Meeting assistance',
    description: 'How can I make my meetings more productive?'
  },
  {
    icon: FileText,
    title: 'Meeting summary',
    description: 'How do I create a meeting summary?'
  },
  {
    icon: Lightbulb,
    title: 'Productivity tips',
    description: 'Give me tips for better online meetings.'
  },
  {
    icon: MessageCircle,
    title: 'ConnectMeet help',
    description: 'What features are available in ConnectMeet?'
  }
]

const Chatbot = () => {
  const { getToken } = useAuth()

  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    })
  }, [messages, isTyping])

  const handleSend = async (e, selectedMessage) => {
    e?.preventDefault()

    const cleanMessage = (selectedMessage ?? input).trim()

    if (!cleanMessage || isTyping) return

    const previousHistory = messages.map((item) => ({
      role: item.role,
      content: item.content
    }))

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: cleanMessage
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsTyping(true)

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
          message: cleanMessage,
          history: previousHistory
        })
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          data.error ||
          data.message ||
          `Chatbot request failed (${response.status}).`
        )
      }

      if (!data.reply || !data.reply.trim()) {
        throw new Error('Gemini returned an empty response.')
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          content: data.reply
        }
      ])

    } catch (error) {
      console.error('ConnectMeet chatbot error:', error)

      toast.error(error.message || 'Unable to connect to Gemini.')

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          content: 'Sorry, I could not get a response. Please check your connection and try again.'
        }
      ])
    } finally {
      setIsTyping(false)
    }
  }

  const handleNewChat = () => {
    if (isTyping) return

    setMessages([])
    setInput('')
    inputRef.current?.focus()
  }

  const handleSuggestion = (text) => {
    handleSend(null, text)
  }

  return (
    <div className='relative mx-auto flex min-h-[calc(100dvh-80px)] w-full max-w-7xl flex-1 flex-col overflow-hidden px-3 py-4 text-slate-800 sm:px-5 sm:py-6 lg:px-8'>
      <div className='pointer-events-none absolute -right-32 top-0 h-96 w-96 rounded-full bg-blue-200/30 blur-3xl' />
      <div className='pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-indigo-200/25 blur-3xl' />

      <div className='relative flex min-h-[650px] flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl shadow-slate-900/[0.04] sm:rounded-3xl'>

        <div className='relative flex items-center justify-between gap-3 border-b border-slate-100 bg-white/95 px-4 py-4 sm:px-6 sm:py-5'>
          <div className='flex min-w-0 items-center gap-3'>
            <div className='relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/20 sm:h-12 sm:w-12'>
              <Bot size={25} />
              <span className='absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500' />
            </div>

            <div className='min-w-0'>
              <h1 className='truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg'>
                ConnectMeet AI
              </h1>
              <div className='mt-1 flex items-center gap-1.5'>
                <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                <span className='text-xs font-medium text-slate-500'>
                  AI Assistant
                </span>
                <span className='mx-1 text-slate-300'>·</span>
                <span className='text-xs text-slate-400'>Powered by Gemini</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleNewChat}
            disabled={isTyping}
            className='inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-200 hover:bg-blue-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 sm:px-4'
          >
            <Plus size={17} />
            <span className='hidden sm:inline'>New Chat</span>
          </button>
        </div>

        <div className='flex-1 overflow-y-auto bg-[#f8faff] p-4 sm:p-6 md:p-8'>
          {messages.length === 0 ? (
            <div className='mx-auto flex min-h-full max-w-3xl flex-col justify-center py-8'>
              <div className='mb-9 text-center'>
                <div className='relative mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-xl shadow-blue-600/20 sm:h-24 sm:w-24'>
                  <Sparkles size={40} />
                  <span className='absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-xl border-4 border-[#f8faff] bg-amber-400 text-white'>
                    <Lightbulb size={15} />
                  </span>
                </div>

                <div className='mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700'>
                  <Sparkles size={13} />
                  Your intelligent meeting companion
                </div>

                <h2 className='text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl'>
                  How can I help you today?
                </h2>

                <p className='mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500 sm:text-base'>
                  Get help with meetings, discover productivity tips, and explore everything ConnectMeet can do.
                </p>
              </div>

              <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                {suggestions.map((item, index) => {
                  const Icon = item.icon

                  return (
                    <button
                      key={index}
                      onClick={() => handleSuggestion(item.description)}
                      disabled={isTyping}
                      className='group rounded-2xl border border-slate-200 bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-900/[0.05] disabled:cursor-not-allowed disabled:opacity-50 sm:p-5'
                    >
                      <div className='mb-3 flex items-center gap-3'>
                        <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white'>
                          <Icon size={20} />
                        </div>

                        <h3 className='text-sm font-bold text-slate-800'>
                          {item.title}
                        </h3>
                      </div>

                      <p className='text-xs leading-6 text-slate-500'>
                        {item.description}
                      </p>
                    </button>
                  )
                })}
              </div>

              <p className='mt-7 text-center text-xs text-slate-400'>
                Select a suggestion or type your own question below.
              </p>
            </div>
          ) : (
            <div className='mx-auto max-w-3xl space-y-7 py-3 sm:space-y-8'>
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex min-w-0 gap-3 sm:gap-4 ${
                    message.role === 'user'
                      ? 'flex-row-reverse'
                      : 'flex-row'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm sm:h-10 sm:w-10 ${
                      message.role === 'user'
                        ? 'bg-slate-800 text-white'
                        : 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white'
                    }`}
                  >
                    {message.role === 'user'
                      ? <User size={19} />
                      : <Bot size={19} />
                    }
                  </div>

                  <div
                    className={`max-w-[88%] min-w-0 rounded-2xl px-4 py-3.5 text-sm leading-7 shadow-sm sm:max-w-[82%] sm:px-5 ${
                      message.role === 'user'
                        ? 'rounded-tr-sm bg-blue-600 text-white shadow-blue-900/10'
                        : 'rounded-tl-sm border border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <p className='whitespace-pre-wrap break-words'>
                      {message.content}
                    </p>
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className='flex items-center gap-3 sm:gap-4'>
                  <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm sm:h-10 sm:w-10'>
                    <Bot size={19} />
                  </div>

                  <div className='flex items-center gap-2 rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-5 py-4 shadow-sm'>
                    <span className='h-2 w-2 animate-bounce rounded-full bg-blue-500' />
                    <span className='h-2 w-2 animate-bounce rounded-full bg-blue-500 [animation-delay:150ms]' />
                    <span className='h-2 w-2 animate-bounce rounded-full bg-blue-500 [animation-delay:300ms]' />
                    <span className='ml-2 text-xs font-medium text-slate-400'>
                      AI is thinking
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div className='border-t border-slate-200 bg-white px-3 py-4 sm:px-6 sm:py-5'>
          <form
            onSubmit={handleSend}
            className='mx-auto max-w-3xl'
          >
            <div className='flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 shadow-sm transition-all duration-200 focus-within:border-blue-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10 sm:gap-3'>
              <input
                ref={inputRef}
                type='text'
                placeholder='Ask anything about ConnectMeet...'
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isTyping}
                maxLength={4000}
                className='min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400'
              />

              <button
                type='submit'
                disabled={!input.trim() || isTyping}
                className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/20 transition-all duration-200 hover:bg-blue-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40'
                aria-label='Send message'
              >
                <Send size={19} />
              </button>
            </div>

            <div className='mt-3 flex items-center justify-between gap-3 px-1'>
              <p className='text-[11px] font-medium text-slate-400'>
                ConnectMeet AI Assistant
              </p>

              {messages.length > 0 && (
                <button
                  type='button'
                  onClick={handleNewChat}
                  disabled={isTyping}
                  className='inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50'
                >
                  <Trash2 size={13} />
                  Clear chat
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Chatbot
