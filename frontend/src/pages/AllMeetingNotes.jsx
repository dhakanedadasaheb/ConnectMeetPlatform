import { useAuth } from '@clerk/react'
import {
  AlertCircle,
  CalendarDays,
  FileText,
  Loader2,
  RefreshCw,
  Search
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
  'http://localhost:8080/api/meetings'

const AllMeetingNotes = () => {
  const { getToken } = useAuth()

  const [notes, setNotes] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expandedId, setExpandedId] = useState(null)

  const fetchAllNotes = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const token = await getToken()

      if (!token) {
        throw new Error('Authentication token not found')
      }

      const response = await fetch(`${API_BASE_URL}/notes`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error(`Unable to fetch notes (${response.status})`)
      }

      const data = await response.json()

      const records = Array.isArray(data)
        ? data
        : Array.isArray(data.notes)
          ? data.notes
          : []

      setNotes(records)
    } catch (err) {
      console.error('Fetch all meeting notes error:', err)
      setError(err.message || 'Unable to load meeting notes')
    } finally {
      setLoading(false)
    }
  }, [getToken])

  useEffect(() => {
    fetchAllNotes()
  }, [fetchAllNotes])

  const filteredNotes = notes.filter(note => {
    const searchText = search.toLowerCase()

    return (
      String(note.meetingTitle || '').toLowerCase().includes(searchText) ||
      String(note.notesContent || '').toLowerCase().includes(searchText) ||
      String(note.meetingId || '').toLowerCase().includes(searchText)
    )
  })

  const formatDate = value => {
    if (!value) return 'Date unavailable'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return 'Date unavailable'

    return date.toLocaleString()
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f5f7fb] px-4 py-7 text-slate-800 sm:px-8 sm:py-10">
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-200/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-indigo-200/25 blur-3xl" />

      <div className="relative mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 shadow-sm">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600 text-white">
                <FileText size={14} />
              </span>
              <span className="text-xs font-bold tracking-wide text-slate-700">
                CONNECTMEET
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span className="text-xs font-medium text-slate-500">
                Workspace
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
              All Meeting Notes
            </h1>

            <p className="mt-2 text-sm leading-6 text-slate-500 sm:text-base">
              Your meeting notes, organized in one place.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchAllNotes}
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:self-center"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh Notes
          </button>
        </div>

        <div className="mb-7 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                Your Notes Library
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Search through your saved meeting notes.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition-all duration-200 focus-within:border-blue-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10 sm:w-80">
              <Search size={18} className="shrink-0 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Search meeting title or notes..."
                className="w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>

        {!loading && !error && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-500">
              Showing{' '}
              <span className="font-bold text-slate-800">
                {filteredNotes.length}
              </span>{' '}
              {filteredNotes.length === 1 ? 'meeting note' : 'meeting notes'}
            </p>

            {search && (
              <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                Search: {search}
              </span>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
              <Loader2 size={26} className="animate-spin text-blue-600" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              Loading meeting notes
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Please wait while we retrieve your notes.
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm sm:p-12">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50">
              <AlertCircle className="text-red-500" size={28} />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Unable to load notes
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-red-600">
              {error}
            </p>
            <button
              type="button"
              onClick={fetchAllNotes}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
            >
              <RefreshCw size={15} />
              Try Again
            </button>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm sm:py-20">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
              <FileText className="text-slate-400" size={30} />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {search ? 'No matching notes found' : 'No meeting notes yet'}
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              {search
                ? 'Try searching with another keyword.'
                : 'Notes saved during your meetings will appear here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
            {filteredNotes.map((note, index) => {
              const noteId = note.id ?? note.meetingId ?? index
              const isExpanded = expandedId === noteId

              return (
                <article
                  key={noteId}
                  className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/[0.06]"
                >
                  <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-500" />

                  <div className="border-b border-slate-100 p-5 sm:p-6">
                    <div className="mb-5 flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
                        <FileText size={21} />
                      </div>

                      <div className="min-w-0 flex-1 pt-0.5">
                        <h2 className="break-words text-base font-bold leading-6 text-slate-900">
                          {note.meetingTitle || `Meeting ${note.meetingId || ''}`}
                        </h2>
                        <p className="mt-1.5 break-all text-xs text-slate-500">
                          Meeting ID: {note.meetingId || 'N/A'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500">
                        <CalendarDays size={14} className="text-blue-500" />
                        {formatDate(note.updatedAt)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Meeting Content
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        Notes
                      </span>
                    </div>

                    <p
                      className={`whitespace-pre-wrap break-words text-sm leading-7 text-slate-600 ${
                        isExpanded ? '' : 'line-clamp-4'
                      }`}
                    >
                      {note.notesContent || 'This meeting has no notes.'}
                    </p>

                    {note.notesContent && note.notesContent.length > 180 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : noteId)
                        }
                        className="mt-4 inline-flex w-fit items-center gap-1.5 text-sm font-bold text-blue-600 transition-colors hover:text-blue-800"
                      >
                        {isExpanded ? 'Show less' : 'Read more'}
                        <span className="text-base">
                          {isExpanded ? '↑' : '→'}
                        </span>
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        <div className="mt-10 border-t border-slate-200/80 pt-5 text-center">
          <p className="text-xs font-medium text-slate-400">
            ConnectMeet · Your meetings, your notes, all in one place.
          </p>
        </div>
      </div>
    </main>
  )
}

export default AllMeetingNotes