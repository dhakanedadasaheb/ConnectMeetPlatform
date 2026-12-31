
import {
  Bot,
  Captions,
  CircleDot,
  Code2,
  FileText,
  MessageSquare,
  PenTool,
  Presentation,
  Settings,
  StickyNote
} from 'lucide-react'

const TOOLS = [
  {
    id: 'whiteboard',
    label: 'Whiteboard',
    icon: PenTool,
    localOnly: false,
    hostOnly: true
  },
  {
    id: 'presentation',
    label: 'Presentation',
    icon: Presentation,
    localOnly: false,
    hostOnly: true
  },
  {
    id: 'assistant',
    label: 'Assistant',
    icon: Bot,
    localOnly: true,
    hostOnly: false
  },
  {
    id: 'summary',
    label: 'Summary',
    icon: FileText,
    localOnly: true,
    hostOnly: false
  },
  {
    id: 'transcription',
    label: 'Transcription',
    icon: Captions,
    localOnly: true,
    hostOnly: false
  },
  {
    id: 'developer',
    label: 'Developer',
    icon: Code2,
    localOnly: false,
    hostOnly: true
  },
  {
    id: 'interactions',
    label: 'Interactions',
    icon: MessageSquare,
    localOnly: true,
    hostOnly: false
  },
  {
    id: 'notes',
    label: 'Notes',
    icon: StickyNote,
    localOnly: false,
    hostOnly: false
  },
  {
    id: 'recording',
    label: 'Recording',
    icon: CircleDot,
    localOnly: true,
    hostOnly: false
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    localOnly: true,
    hostOnly: false
  }
]

const MeetingToolsPanel = ({
  onSelectTool,
  activeTool,
  isHost = false,
  canUseSharedTools = false
}) => {
  const handleSelect = tool => {
    if (tool.hostOnly && !isHost && !canUseSharedTools) {
      return
    }

    const nextTool = activeTool === tool.id ? null : tool.id

    onSelectTool?.(nextTool, {
      localOnly: tool.localOnly,
      broadcast: !tool.localOnly,
      hostOnly: tool.hostOnly
    })
  }

  return (
    <div className="w-full rounded-2xl border border-white/[0.08] bg-[#1b1c20]/95 p-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.4)] backdrop-blur-2xl sm:rounded-3xl sm:p-3">
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 sm:gap-2">
        {TOOLS.map(tool => {
          const Icon = tool.icon
          const isActive = activeTool === tool.id
          const isDisabled =
            tool.hostOnly && !isHost && !canUseSharedTools

          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => handleSelect(tool)}
              disabled={isDisabled}
              title={
                isDisabled
                  ? 'Ask the host to allow shared meeting tools'
                  : tool.label
              }
              aria-label={tool.label}
              aria-pressed={isActive}
              className={`group relative flex min-w-0 flex-col items-center justify-center gap-2 rounded-xl px-1 py-2.5 transition-all duration-200 sm:rounded-2xl sm:py-3 ${
                isDisabled
                  ? 'cursor-not-allowed text-slate-600 opacity-40'
                  : isActive
                    ? 'bg-blue-500/15 text-blue-300 ring-1 ring-inset ring-blue-400/40 shadow-[0_0_18px_rgba(59,130,246,0.12)]'
                    : 'text-slate-400 hover:bg-white/[0.07] hover:text-white active:scale-95'
              }`}
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 sm:h-10 sm:w-10 ${
                isActive
                  ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/25'
                  : isDisabled
                    ? 'bg-white/[0.025]'
                    : 'bg-white/[0.05] group-hover:bg-white/[0.10]'
              }`}>
                <Icon
                  size={19}
                  strokeWidth={isActive ? 2.3 : 1.9}
                  className="shrink-0"
                />
              </span>

              <span className="w-full truncate text-center text-[9px] font-medium tracking-tight sm:text-[11px]">
                {tool.label}
              </span>

              {isActive && (
                <span className="absolute bottom-1 h-0.5 w-5 rounded-full bg-blue-400 sm:bottom-1.5" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default MeetingToolsPanel
