
import { useAuth } from '@clerk/react'
import Editor from '@monaco-editor/react'
import {
  Code2,
  Copy,
  Download,
  Play,
  RotateCcw,
  Terminal,
  Trash2,
  X
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'

const API_URL = 'http://localhost:8080/api/developer/execute'

const codeExamples = {
  java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello ConnectMeet!");
    }
}`,
  python: `print("Hello ConnectMeet!")`,
  cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello ConnectMeet!";
    return 0;
}`,
  javascript: `function greet() {
    console.log("Hello ConnectMeet!");
}

greet();`,
  sql: `SELECT *
FROM users
WHERE id = 1;`
}

const languageOptions = [
  { label: 'Java', value: 'java' },
  { label: 'Python', value: 'python' },
  { label: 'C++', value: 'cpp' },
  { label: 'JavaScript', value: 'javascript' },
  { label: 'SQL', value: 'sql' }
]

const extensions = {
  java: 'java',
  python: 'py',
  cpp: 'cpp',
  javascript: 'js',
  sql: 'sql'
}

const DeveloperCollaboration = ({
  onClose,
  sharedCode,
  onUpdateCode,
  sharedLanguage,
  onUpdateLanguage
}) => {
  const { getToken } = useAuth()

  const [language, setLanguage] = useState(sharedLanguage || 'java')
  const [code, setCode] = useState(sharedCode ?? codeExamples.java)
  const [output, setOutput] = useState('Your output will appear here.')
  const [running, setRunning] = useState(false)

  const editorTimer = useRef(null)
  const isRemoteUpdate = useRef(false)

  useEffect(() => {
    if (sharedLanguage && sharedLanguage !== language) {
      setLanguage(sharedLanguage)
    }
  }, [sharedLanguage, language])

  useEffect(() => {
    if (sharedCode !== undefined && sharedCode !== code) {
      isRemoteUpdate.current = true
      setCode(sharedCode)
    }
  }, [sharedCode, code])

  useEffect(() => {
    return () => clearTimeout(editorTimer.current)
  }, [])

  const updateCode = value => {
    setCode(value)
    setOutput('Code updated.')

    if (isRemoteUpdate.current) {
      isRemoteUpdate.current = false
      return
    }

    clearTimeout(editorTimer.current)

    editorTimer.current = setTimeout(() => {
      onUpdateCode?.(value)
    }, 150)
  }

  const handleLanguageChange = event => {
    const selectedLanguage = event.target.value

    setLanguage(selectedLanguage)
    setCode(codeExamples[selectedLanguage])
    setOutput('Language changed. Ready to edit your code.')

    onUpdateLanguage?.(selectedLanguage)
    onUpdateCode?.(codeExamples[selectedLanguage])
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      toast.success('Code copied!')
    } catch {
      toast.error('Unable to copy code')
    }
  }

  const handleDownload = () => {
    const blob = new Blob([code], {
      type: 'text/plain;charset=utf-8'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `ConnectMeet-Code.${extensions[language]}`

    document.body.appendChild(link)
    link.click()
    link.remove()

    URL.revokeObjectURL(url)
    toast.success('Code downloaded!')
  }

  const handleClear = () => {
    updateCode('')
    setOutput('Editor cleared.')
  }

  const handleReset = () => {
    updateCode(codeExamples[language])
    setOutput('Sample code restored.')
  }

  const handleRun = async () => {
    if (!code.trim()) {
      toast.error('Please write some code first.')
      return
    }

    if (language === 'sql') {
      setOutput(
        'SQL execution is not available yet. It requires a separate restricted database sandbox.'
      )
      return
    }

    try {
      setRunning(true)
      setOutput('Connecting to secure execution service...')

      const token = await getToken()

      if (!token) {
        throw new Error(
          'Authentication token unavailable. Please sign in again.'
        )
      }

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          language,
          code
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.message || result.error || 'Code execution failed.'
        )
      }

      setOutput(
        result.output ??
        result.stdout ??
        result.error ??
        'Program executed successfully. No output.'
      )

      if (result.success === false) {
        toast.error('Program execution failed.')
      } else {
        toast.success('Code executed successfully!')
      }
    } catch (error) {
      console.error('Code execution error:', error)

      setOutput(
        error.message === 'Failed to fetch'
          ? 'Cannot connect to the execution backend. Check that Spring Boot is running on port 8080.'
          : error.message
      )

      toast.error('Code execution failed.')
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/80 p-2 backdrop-blur-md sm:p-4">
      <div className="flex h-[94vh] max-h-[950px] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#111827] shadow-[0_25px_100px_rgba(0,0,0,0.55)] sm:h-[90vh] sm:rounded-3xl">

        <div className="flex shrink-0 items-center justify-between border-b border-slate-700/70 bg-[#172033] px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-500/15 text-indigo-400 shadow-inner">
              <Code2 size={21} />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-base font-bold tracking-tight text-white sm:text-lg">
                Developer Collaboration
              </h2>
              <p className="mt-0.5 truncate text-[11px] text-slate-400 sm:text-xs">
                Collaborative coding workspace
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-transparent text-slate-400 transition-all duration-200 hover:border-red-400/20 hover:bg-red-500/10 hover:text-red-400"
            aria-label="Close editor"
          >
            <X size={21} />
          </button>
        </div>

        <div className="flex shrink-0 flex-col gap-3 border-b border-slate-700/70 bg-[#151e2e] px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-3">
            <div className="relative">
              <select
                value={language}
                onChange={handleLanguageChange}
                className="min-w-32 cursor-pointer appearance-none rounded-xl border border-slate-600/80 bg-[#202c40] px-4 py-2.5 pr-9 text-sm font-semibold text-slate-100 outline-none transition-all hover:border-indigo-400/60 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10"
              >
                {languageOptions.map(item => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                ▼
              </span>
            </div>

            <span className="rounded-lg border border-indigo-400/20 bg-indigo-500/10 px-2.5 py-1.5 text-[10px] font-bold tracking-wider text-indigo-300">
              {language.toUpperCase()}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-300 transition-all hover:border-slate-500 hover:bg-slate-700 hover:text-white sm:text-sm"
            >
              <RotateCcw size={15} />
              Reset
            </button>

            <button
              type="button"
              onClick={handleClear}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-300 transition-all hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-400 sm:text-sm"
            >
              <Trash2 size={15} />
              Clear
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-300 transition-all hover:border-indigo-400/40 hover:bg-indigo-500/10 hover:text-indigo-300 sm:text-sm"
            >
              <Copy size={15} />
              Copy
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-300 transition-all hover:border-indigo-400/40 hover:bg-indigo-500/10 hover:text-indigo-300 sm:text-sm"
            >
              <Download size={15} />
              Download
            </button>

            <button
              type="button"
              onClick={handleRun}
              disabled={running}
              className="flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-950/30 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-500 hover:shadow-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:text-sm"
            >
              <Play size={15} fill="currentColor" />
              {running ? 'Running...' : 'Run'}
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden bg-[#1e1e1e]">
          <Editor
            height="100%"
            language={language}
            theme="vs-dark"
            value={code}
            onChange={value => updateCode(value || '')}
            options={{
              fontSize: 14,
              minimap: { enabled: false },
              automaticLayout: true,
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              padding: { top: 18, bottom: 12 },
              suggestOnTriggerCharacters: true
            }}
          />
        </div>

        <div className="flex h-36 shrink-0 flex-col overflow-hidden border-t border-slate-700/80 bg-[#0c1220] sm:h-40">
          <div className="flex shrink-0 items-center justify-between border-b border-slate-800/80 bg-[#151e2e] px-4 py-2.5 sm:px-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                <Terminal size={16} />
              </div>
              <h3 className="text-xs font-bold tracking-wide text-slate-200 sm:text-sm">
                Output
              </h3>
            </div>
            <span className="rounded-md border border-slate-700/70 bg-slate-800/70 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
              Console
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-5">
            <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-6 text-emerald-400 sm:text-sm">
              {output}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DeveloperCollaboration
