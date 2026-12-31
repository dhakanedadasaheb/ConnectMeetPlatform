
import { useAuth } from '@clerk/react'
import {
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Lightbulb,
  ListChecks,
  RefreshCw,
  Sparkles,
  X
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const MeetingSummary = ({
  meetingId,
  onClose,
  transcript = '',
  messages = []
}) => {
  const { getToken } = useAuth()

  const [summary, setSummary] = useState('')
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)

  const meetingContent = useMemo(() => {
    const content = []

    if (typeof transcript === 'string' && transcript.trim()) {
      content.push('MEETING TRANSCRIPT:\n' + transcript.trim())
    }

    const messageList = Array.isArray(messages)
      ? messages
      : Array.isArray(messages?.messages)
        ? messages.messages
        : []

    const chatContent = messageList
      .map((item) => {
        if (typeof item === 'string') {
          return item.trim()
        }

        const sender =
          item?.senderName ||
          item?.sender_name ||
          item?.name ||
          item?.userName ||
          item?.sender?.name ||
          'Participant'

        const message =
          item?.text ||
          item?.message ||
          item?.content ||
          item?.messageContent ||
          item?.message_content ||
          ''

        if (typeof message !== 'string' || !message.trim()) {
          return ''
        }

        return `${sender}: ${message.trim()}`
      })
      .filter(Boolean)

    if (chatContent.length > 0) {
      content.push('MEETING CHAT MESSAGES:\n' + chatContent.join('\n'))
    }

    return content.join('\n\n')
  }, [transcript, messages])

  useEffect(() => {
    const fetchSummary = async () => {
      if (!meetingId) return

      try {
        setLoading(true)

        const token = await getToken()

        const response = await fetch(
          `${API_BASE_URL}/meetings/${meetingId}/summary`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        )

        if (!response.ok) {
          const errorText = await response.text()
          throw new Error(errorText || 'Failed to load meeting summary')
        }

        const data = await response.json()

        setSummary(data.summaryContent || '')
      } catch (error) {
        console.error('Fetch summary error:', error)
        toast.error('Unable to load saved summary')
      } finally {
        setLoading(false)
      }
    }

    fetchSummary()
  }, [meetingId, getToken])

  const generateSummary = async () => {
    if (!meetingId) {
      toast.error('Meeting ID is missing')
      return
    }

    if (!meetingContent.trim()) {
      console.log('Messages received:', messages)
      console.log('Transcript received:', transcript)
      console.log('Generated meeting content:', meetingContent)

      toast.error('No meeting transcript or chat messages available')
      return
    }

    try {
      setGenerating(true)

      const token = await getToken()

      const response = await fetch(
        `${API_BASE_URL}/meetings/${meetingId}/summary`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            meetingContent
          })
        }
      )

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || 'Failed to generate summary')
      }

      const data = await response.json()

      if (!data.summaryContent) {
        throw new Error('The server returned an empty summary')
      }

      setSummary(data.summaryContent)
      toast.success('Meeting summary generated and saved')
    } catch (error) {
      console.error('Generate summary error:', error)
      toast.error(error.message || 'Unable to generate meeting summary')
    } finally {
      setGenerating(false)
    }
  }

  const copySummary = async () => {
    if (!summary.trim()) {
      toast.error('No summary available to copy')
      return
    }

    try {
      await navigator.clipboard.writeText(summary)
      setCopied(true)
      toast.success('Summary copied')

      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Copy summary error:', error)
      toast.error('Unable to copy summary')
    }
  }

  const downloadSummary = () => {
    if (!summary.trim()) {
      toast.error('No summary available to download')
      return
    }

    const blob = new Blob([summary], {
      type: 'text/plain;charset=utf-8'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `meeting-summary-${meetingId}.txt`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
    toast.success('Summary downloaded')
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#f5f7fc] text-slate-800 dark:bg-[#111827] dark:text-gray-100">
      <div className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden border-b border-white/10 bg-gradient-to-r from-[#172554] via-indigo-800 to-[#4338ca] px-4 py-4 text-white sm:px-5">
        <div className="pointer-events-none absolute -right-10 -top-16 h-36 w-36 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 shadow-inner">
            <Sparkles className="h-5 w-5 text-indigo-100" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-tight sm:text-lg">
              Meeting Summary
            </h2>
            <p className="mt-0.5 text-xs text-indigo-100/80">
              AI-generated meeting insights
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-indigo-100 transition-all hover:bg-white/15 hover:text-white"
          aria-label="Close summary"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-5">
        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-900/30">
              <RefreshCw className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
            </div>
            <span className="mt-4 text-sm font-semibold text-slate-700 dark:text-gray-200">
              Loading saved summary...
            </span>
            <span className="mt-1 text-xs text-slate-400">
              Please wait a moment
            </span>
          </div>
        ) : summary ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-500/20 dark:bg-emerald-500/10">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Summary available
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                Generated
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:border-indigo-200 hover:shadow-md dark:border-gray-700 dark:bg-gray-800">
              <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-800/80">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400">
                  <FileText size={16} />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-gray-300">
                  Meeting Notes
                </span>
              </div>
              <div className="whitespace-pre-wrap break-words p-4 text-sm leading-7 text-slate-700 dark:text-gray-200 sm:p-5">
                {summary}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-indigo-200 bg-white px-5 py-10 text-center shadow-sm dark:border-indigo-500/20 dark:bg-gray-800/60">
            <div className="relative mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-purple-50 dark:border-indigo-500/20 dark:from-indigo-900/30 dark:to-purple-900/20">
              <FileText className="h-9 w-9 text-indigo-500 dark:text-indigo-400" />
              <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-xl border-2 border-white bg-purple-500 text-white shadow-sm dark:border-gray-800">
                <Sparkles size={13} />
              </span>
            </div>

            <h3 className="text-base font-bold text-slate-800 dark:text-gray-100">
              No Summary Generated Yet
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-gray-400">
              Generate a summary from the available meeting transcript and chat
              messages.
            </p>
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-slate-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-2.5 py-2 text-xs font-semibold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
            <Lightbulb className="h-3.5 w-3.5" />
            Gemini AI
          </span>

          <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-gray-400">
            <ListChecks className="h-3.5 w-3.5" />
            {Array.isArray(messages) ? messages.length : 0} chat messages
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={generateSummary}
            disabled={generating || loading}
            className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-3 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition-all duration-200 hover:-translate-y-0.5 hover:from-indigo-700 hover:to-purple-700 hover:shadow-indigo-600/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
          >
            {generating ? (
              <>
                <RefreshCw className="h-4 w-4 shrink-0 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  {summary ? 'Regenerate Summary' : 'Generate Summary'}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={copySummary}
            disabled={!summary || generating}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-all hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
            title="Copy summary"
          >
            {copied ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={downloadSummary}
            disabled={!summary || generating}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-all hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
            title="Download summary"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default MeetingSummary
