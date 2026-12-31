
import { useAuth, useUser } from '@clerk/react'
import {
  Copy,
  Download,
  Languages,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  X
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { useParams } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const speechLanguages = [
  { label: 'English (India)', value: 'en-IN' },
  { label: 'English (US)', value: 'en-US' },
  { label: 'Hindi', value: 'hi-IN' },
  { label: 'Marathi', value: 'mr-IN' }
]

const targetLanguages = [
  'English', 'Hindi', 'Marathi', 'Gujarati', 'Tamil',
  'Telugu', 'Kannada', 'Bengali', 'Punjabi', 'Urdu',
  'French', 'German', 'Spanish', 'Japanese', 'Chinese', 'Arabic'
]

const LiveTranscription = ({ onClose }) => {
  const { meetingId } = useParams()
  const { getToken } = useAuth()
  const { user } = useUser()

  const recognitionRef = useRef(null)
  const listeningRef = useRef(false)

  const [supported, setSupported] = useState(true)
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState([])
  const [interimText, setInterimText] = useState('')
  const [speechLanguage, setSpeechLanguage] = useState('en-IN')
  const [typedText, setTypedText] = useState('')
  const [targetLanguage, setTargetLanguage] = useState('Hindi')
  const [translatedText, setTranslatedText] = useState('')
  const [translating, setTranslating] = useState(false)
  const [loading, setLoading] = useState(true)

  const userName =
    user?.fullName || user?.username || user?.firstName || 'Participant'

  const getHeaders = useCallback(async () => {
    const token = await getToken()

    if (!token) {
      throw new Error('Authentication token not available')
    }

    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }, [getToken])

  const loadTranscript = useCallback(async () => {
    if (!meetingId) return

    try {
      const headers = await getHeaders()
      const response = await fetch(
        `${API_URL}/meetings/${encodeURIComponent(meetingId)}/transcription`,
        { headers }
      )

      if (!response.ok) {
        throw new Error('Unable to load meeting transcript')
      }

      const data = await response.json()
      setTranscript(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Load transcript error:', error)
    } finally {
      setLoading(false)
    }
  }, [meetingId, getHeaders])

  const saveTranscript = useCallback(async (text, language) => {
    if (!text?.trim()) return

    try {
      const headers = await getHeaders()
      const response = await fetch(
        `${API_URL}/meetings/${encodeURIComponent(meetingId)}/transcription`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            speakerName: userName,
            transcriptText: text.trim(),
            languageCode: language
          })
        }
      )

      if (!response.ok) {
        throw new Error('Unable to save transcript')
      }

      const savedEntry = await response.json()

      setTranscript(previous => {
        if (previous.some(item => item.id === savedEntry.id)) {
          return previous
        }
        return [...previous, savedEntry]
      })
    } catch (error) {
      console.error('Save transcript error:', error)
      toast.error(error.message || 'Unable to save transcript')
    }
  }, [meetingId, getHeaders, userName])

  useEffect(() => {
    loadTranscript()
  }, [loadTranscript])

  useEffect(() => {
    if (!meetingId) return

    const interval = setInterval(loadTranscript, 3000)
    return () => clearInterval(interval)
  }, [meetingId, loadTranscript])

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      setSupported(false)
      return
    }

    const recognition = new SpeechRecognition()

    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognition.lang = speechLanguage

    recognition.onresult = event => {
      let temporaryText = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        const recognizedText = result[0]?.transcript?.trim()

        if (!recognizedText) continue

        if (result.isFinal) {
          saveTranscript(recognizedText, speechLanguage)
        } else {
          temporaryText += recognizedText + ' '
        }
      }

      setInterimText(temporaryText.trim())
    }

    recognition.onerror = event => {
      console.error('Speech recognition error:', event.error)

      if (
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed'
      ) {
        listeningRef.current = false
        setIsListening(false)
        toast.error('Please allow microphone permission')
      } else if (event.error === 'network') {
        toast.error('Speech recognition network error')
      }
    }

    recognition.onend = () => {
      if (listeningRef.current) {
        try {
          recognition.start()
        } catch (error) {
          console.error('Recognition restart error:', error)
        }
      } else {
        setIsListening(false)
        setInterimText('')
      }
    }

    recognitionRef.current = recognition

    return () => {
      listeningRef.current = false
      recognition.onend = null
      recognition.stop()
      recognitionRef.current = null
    }
  }, [speechLanguage, saveTranscript])

  const startListening = () => {
    if (!supported || !recognitionRef.current) {
      toast.error('Speech recognition is not supported. Try Google Chrome.')
      return
    }

    try {
      listeningRef.current = true
      recognitionRef.current.start()
      setIsListening(true)
      toast.success('Transcription started')
    } catch (error) {
      listeningRef.current = false
      setIsListening(false)
      console.error('Start transcription error:', error)
      toast.error('Unable to start microphone transcription')
    }
  }

  const stopListening = () => {
    listeningRef.current = false
    recognitionRef.current?.stop()
    setIsListening(false)
    setInterimText('')
  }

  const translateText = async () => {
    if (!typedText.trim()) {
      toast.error('Please enter text to translate')
      return
    }

    setTranslating(true)
    setTranslatedText('')

    try {
      const headers = await getHeaders()
      const response = await fetch(
        `${API_URL}/meetings/${encodeURIComponent(meetingId)}/transcription/translate`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            text: typedText.trim(),
            targetLanguage
          })
        }
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.message || 'Translation failed')
      }

      setTranslatedText(data.translatedText || '')
    } catch (error) {
      console.error('Translation error:', error)
      toast.error(error.message || 'Unable to translate text')
    } finally {
      setTranslating(false)
    }
  }

  const getTranscriptText = () => {
    return transcript.map(item => {
      const time = item.createdAt
        ? new Date(item.createdAt).toLocaleTimeString()
        : ''

      return `[${time}] ${item.speakerName}: ${item.transcriptText}`
    }).join('\n')
  }

  const copyTranscript = async () => {
    try {
      await navigator.clipboard.writeText(getTranscriptText())
      toast.success('Transcript copied')
    } catch {
      toast.error('Unable to copy transcript')
    }
  }

  const downloadTranscript = () => {
    const content = getTranscriptText()

    if (!content.trim()) {
      toast.error('No transcript available')
      return
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `ConnectMeet-Transcript-${meetingId}.txt`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)

    toast.success('Transcript downloaded')
  }

  const refreshTranscript = () => {
    setLoading(true)
    loadTranscript()
  }

  const closeTranscription = () => {
    stopListening()
    onClose?.()
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 caret-indigo-600 outline-none transition-all duration-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10'

  const selectClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 outline-none transition-all duration-200 hover:border-indigo-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10'

  const buttonClass =
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50'

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-2 backdrop-blur-md sm:p-5">
      <div className="relative flex max-h-[96vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/20 bg-white text-slate-800 shadow-[0_25px_100px_rgba(0,0,0,0.35)] sm:max-h-[92vh] sm:rounded-3xl">
        <div className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden border-b border-indigo-500/20 bg-gradient-to-r from-[#172554] via-indigo-700 to-[#4338ca] px-4 py-4 text-white sm:px-6 sm:py-5">
          <div className="pointer-events-none absolute -right-12 -top-20 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 left-1/3 h-36 w-36 rounded-full bg-blue-400/20 blur-3xl" />
          <div className="relative flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 shadow-inner backdrop-blur-sm">
              <Radio size={23} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight sm:text-xl">
                  Live Transcription
                </h2>
                <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-100">
                  ConnectMeet
                </span>
              </div>
              <p className="mt-1 text-xs text-indigo-100/80">
                Real-time shared meeting transcript
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeTranscription}
            aria-label="Close transcription"
            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 text-indigo-100 transition-all hover:border-white/20 hover:bg-white/15 hover:text-white"
          >
            <X size={21} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto bg-[#f6f8fc] p-3 sm:space-y-6 sm:p-6">
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-[0_8px_30px_rgba(79,70,229,0.08)] sm:rounded-3xl">
            <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Mic size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                      Speech to Text
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                      Convert your microphone speech into text
                    </p>
                  </div>
                </div>
                <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${
                  isListening
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}>
                  <span className={`h-2 w-2 rounded-full ${
                    isListening ? 'animate-pulse bg-red-500' : 'bg-slate-400'
                  }`} />
                  {isListening ? 'Listening' : 'Stopped'}
                </span>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Select speech language
              </label>
              <select
                value={speechLanguage}
                onChange={event => {
                  stopListening()
                  setSpeechLanguage(event.target.value)
                }}
                disabled={isListening}
                className={`${selectClass} mb-4`}
              >
                {speechLanguages.map(language => (
                  <option key={language.value} value={language.value}>
                    {language.label}
                  </option>
                ))}
              </select>

              {!supported && (
                <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <MicOff size={18} className="mt-0.5 shrink-0" />
                  <span>
                    Speech recognition is not supported in this browser. Please use Google Chrome.
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {!isListening ? (
                  <button
                    type="button"
                    onClick={startListening}
                    disabled={!supported}
                    className={`${buttonClass} bg-indigo-600 px-5 py-3 text-white shadow-lg shadow-indigo-600/20 hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-indigo-600/30`}
                  >
                    <Mic size={17} />
                    Start Transcription
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopListening}
                    className={`${buttonClass} bg-red-600 px-5 py-3 text-white shadow-lg shadow-red-600/20 hover:-translate-y-0.5 hover:bg-red-700`}
                  >
                    <MicOff size={17} />
                    Stop Transcription
                  </button>
                )}
              </div>

              {interimText && (
                <div className="mt-5 overflow-hidden rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-blue-50 p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                      <Radio size={15} />
                    </span>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">
                      Recognizing speech
                    </p>
                    <span className="ml-auto flex gap-1">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400" />
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400 [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400 [animation-delay:300ms]" />
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-indigo-950">
                    {interimText}
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-[0_8px_30px_rgba(79,70,229,0.08)] sm:rounded-3xl">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Radio size={20} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                      Meeting Transcript
                    </h3>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-600">
                      {transcript.length} Entries
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                    Saved speech from meeting participants
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyTranscript}
                  disabled={transcript.length === 0}
                  className={`${buttonClass} border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700`}
                >
                  <Copy size={15} />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={downloadTranscript}
                  disabled={transcript.length === 0}
                  className={`${buttonClass} border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700`}
                >
                  <Download size={15} />
                  Download
                </button>
                <button
                  type="button"
                  onClick={refreshTranscript}
                  className={`${buttonClass} border border-indigo-200 bg-indigo-50 text-indigo-700 hover:border-indigo-300 hover:bg-indigo-100`}
                >
                  <RefreshCw size={15} />
                  Refresh
                </button>
              </div>
            </div>

            <div className="max-h-80 min-h-40 space-y-3 overflow-y-auto bg-slate-50/70 p-3 sm:p-5">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <RefreshCw size={22} className="animate-spin text-indigo-500" />
                  <p className="mt-3 text-sm font-medium text-slate-500">
                    Loading transcript...
                  </p>
                </div>
              ) : transcript.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
                    <Mic size={25} />
                  </div>
                  <p className="text-sm font-bold text-slate-800">
                    No transcript available
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                    Start transcription to add speech to this meeting.
                  </p>
                </div>
              ) : (
                transcript.map(item => (
                  <div
                    key={item.id}
                    className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-[0_8px_20px_rgba(79,70,229,0.08)] sm:p-4"
                  >
                    <div className="absolute bottom-3 left-0 top-3 w-1 rounded-r-full bg-indigo-500 opacity-50 transition-opacity group-hover:opacity-100" />
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 pl-2">
                      <span className="text-sm font-bold text-indigo-700">
                        {item.speakerName}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleTimeString()
                          : ''}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap break-words pl-2 text-sm leading-7 text-slate-700">
                      {item.transcriptText}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-[0_8px_30px_rgba(147,51,234,0.08)] sm:rounded-3xl">
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <Languages size={21} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                  Text Translation
                </h3>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Type in one language and translate into another
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Enter your text
              </label>
              <textarea
                value={typedText}
                onChange={event => setTypedText(event.target.value)}
                rows={5}
                placeholder="Type your text here..."
                spellCheck="true"
                className={`${inputClass} min-h-32 resize-y leading-7`}
              />

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Translate into
                  </label>
                  <select
                    value={targetLanguage}
                    onChange={event => setTargetLanguage(event.target.value)}
                    className={selectClass}
                  >
                    {targetLanguages.map(language => (
                      <option key={language} value={language}>
                        {language}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={translateText}
                  disabled={translating || !typedText.trim()}
                  className={`${buttonClass} w-full bg-indigo-600 px-5 py-3 text-white shadow-lg shadow-indigo-600/20 hover:-translate-y-0.5 hover:bg-indigo-700 sm:w-auto`}
                >
                  <Languages size={17} />
                  {translating ? 'Translating...' : 'Translate Text'}
                </button>
              </div>

              {translatedText && (
                <div className="mt-5 overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200/70 px-4 py-3 sm:px-5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                        Translation Result
                      </p>
                      <p className="mt-1 text-xs text-emerald-700/80">
                        Translated into {targetLanguage}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(translatedText)
                          toast.success('Translation copied')
                        } catch {
                          toast.error('Unable to copy translation')
                        }
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:border-emerald-300 hover:bg-emerald-100"
                    >
                      <Copy size={14} />
                      Copy Translation
                    </button>
                  </div>
                  <p className="whitespace-pre-wrap break-words px-4 py-4 text-sm leading-7 text-slate-800 sm:px-5">
                    {translatedText}
                  </p>
                </div>
              )}
            </div>
          </section>

          <div className="flex items-start gap-3 rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
              <Mic size={16} />
            </div>
            <p className="text-xs leading-6 text-blue-900">
              <strong>Note:</strong> Each participant must start transcription
              on their own device and allow microphone access. Recognized final
              speech is saved to the shared meeting transcript.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 justify-end border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={closeTranscription}
            className={`${buttonClass} border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900`}
          >
            <X size={16} />
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default LiveTranscription
