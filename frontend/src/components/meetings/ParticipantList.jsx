
import {
  Crown,
  Mic,
  MicOff,
  Monitor,
  MoreVertical,
  Users,
  Video,
  VideoOff,
  X
} from 'lucide-react'
import { useState } from 'react'

const ParticipantList = ({
  participants = [],
  localUser,
  isHost = false,
  onClose,
  onMuteParticipant,
  onRemoveParticipant
}) => {
  const [menuUser, setMenuUser] = useState(null)

  const normalizedParticipants = participants.map((participant, index) => ({
    ...participant,
    id: participant.id || participant.userId || `participant-${index}`,
    name: participant.name || 'Participant',
    isHost: Boolean(participant.isHost),
    audioEnabled: participant.audioEnabled ?? true,
    videoEnabled: participant.videoEnabled ?? true,
    isScreenSharing: Boolean(participant.isScreenSharing)
  }))

  const currentUserId = localUser?.id

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#111827] text-white">
      <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#151e2d] px-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-500/10 text-blue-400">
            <Users size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-base font-bold tracking-tight">
              Participants
              <span className="rounded-full border border-blue-400/20 bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-300">
                {normalizedParticipants.length}
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              People in this meeting
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-all duration-200 hover:bg-white/10 hover:text-white"
          aria-label="Close participants"
        >
          <X size={20} />
        </button>
      </div>

      <div className="shrink-0 border-b border-white/[0.07] p-4">
        <div className="relative overflow-hidden rounded-xl border border-blue-400/20 bg-gradient-to-br from-blue-500/15 to-indigo-500/[0.06] p-4">
          <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-blue-500/10 blur-2xl" />
          <div className="relative flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
              <Users size={19} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-blue-200">
                In this meeting
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {normalizedParticipants.length} participant(s) connected
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3 sm:p-4">
        {normalizedParticipants.map(participant => {
          const isCurrentUser = participant.id === currentUserId
          const canManage = isHost && !isCurrentUser

          return (
            <div
              key={participant.id}
              className="group relative flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.035] p-3 transition-all duration-200 hover:border-blue-400/30 hover:bg-blue-500/[0.07] hover:shadow-[0_4px_18px_rgba(37,99,235,0.08)]"
            >
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-blue-400/20 bg-gradient-to-br from-blue-500/25 to-indigo-500/20 text-base font-bold text-blue-200 shadow-inner">
                {participant.name.charAt(0).toUpperCase()}
                {isCurrentUser && (
                  <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#182233] bg-emerald-400" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-slate-100">
                    {participant.name}
                    {isCurrentUser ? ' (You)' : ''}
                  </p>

                  {participant.isHost && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-400/20 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-300">
                      <Crown size={10} />
                      Host
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex min-h-4 flex-wrap items-center gap-x-2 gap-y-1">
                  {participant.isScreenSharing && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                      <Monitor size={11} />
                      Sharing
                    </span>
                  )}

                  {!participant.isScreenSharing && (
                    <span className="text-[10px] text-slate-500">
                      {isCurrentUser ? 'Your device' : 'Meeting participant'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <div
                  title={participant.audioEnabled ? 'Microphone on' : 'Microphone off'}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                    participant.audioEnabled
                      ? 'border-emerald-400/10 bg-emerald-400/[0.08] text-emerald-400'
                      : 'border-red-400/15 bg-red-400/10 text-red-400'
                  }`}
                >
                  {participant.audioEnabled
                    ? <Mic size={15} />
                    : <MicOff size={15} />
                  }
                </div>

                <div
                  title={participant.videoEnabled ? 'Camera on' : 'Camera off'}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                    participant.videoEnabled
                      ? 'border-emerald-400/10 bg-emerald-400/[0.08] text-emerald-400'
                      : 'border-red-400/15 bg-red-400/10 text-red-400'
                  }`}
                >
                  {participant.videoEnabled
                    ? <Video size={15} />
                    : <VideoOff size={15} />
                  }
                </div>

                {canManage && (
                  <button
                    onClick={() => setMenuUser(
                      menuUser === participant.id ? null : participant.id
                    )}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-all duration-200 ${
                      menuUser === participant.id
                        ? 'bg-blue-500/20 text-blue-300'
                        : 'text-slate-400 hover:bg-white/10 hover:text-white'
                    }`}
                    aria-label={`Manage ${participant.name}`}
                  >
                    <MoreVertical size={18} />
                  </button>
                )}
              </div>

              {menuUser === participant.id && (
                <div className="absolute right-3 top-14 z-20 w-52 overflow-hidden rounded-xl border border-white/10 bg-[#202c3e] p-1.5 shadow-[0_12px_35px_rgba(0,0,0,0.4)]">
                  <div className="border-b border-white/[0.07] px-3 py-2">
                    <p className="truncate text-xs font-semibold text-slate-300">
                      {participant.name}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      Participant controls
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      onMuteParticipant?.(participant.id)
                      setMenuUser(null)
                    }}
                    className="w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.08] hover:text-white"
                  >
                    <span className="flex items-center gap-2.5">
                      <MicOff size={15} className="text-slate-400" />
                      Mute participant
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      onRemoveParticipant?.(participant.id)
                      setMenuUser(null)
                    }}
                    className="w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
                  >
                    <span className="flex items-center gap-2.5">
                      <X size={15} />
                      Remove participant
                    </span>
                  </button>
                </div>
              )}
            </div>
          )
        })}

        {normalizedParticipants.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-14 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-500">
              <Users size={29} />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-300">
              No participants found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Participants will appear here when they join.
            </p>
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-white/[0.08] bg-[#151e2d] px-4 py-3">
        <p className="text-center text-[11px] leading-relaxed text-slate-500">
          Participant controls are managed by the meeting host.
        </p>
      </div>
    </div>
  )
}

export default ParticipantList
