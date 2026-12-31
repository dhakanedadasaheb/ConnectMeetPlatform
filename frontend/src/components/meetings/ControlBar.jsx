
import {
  MessageSquare,
  Mic,
  MicOff,
  MonitorOff,
  MonitorUp,
  MoreHorizontal,
  PhoneOff,
  Users,
  Video,
  VideoOff,
  Wrench,
  X
} from 'lucide-react'
import { useState } from 'react'

const ControlBar = ({
  roomId,
  audioEnabled,
  videoEnabled,
  onToggleAudio,
  onToggleVideo,
  onToggleChat,
  onToggleParticipants,
  onToggleTools,
  isChatOpen,
  isParticipantsOpen,
  isToolsOpen,
  unreadCount = 0,
  participantCount = 1,
  isHost = false,
  onLeave,
  onEndMeeting,
  isScreenSharing = false,
  onStartScreenShare,
  onStopScreenShare
}) => {
  const [showMore, setShowMore] = useState(false)
  const [showEndConfirm, setShowEndConfirm] = useState(false)

  const handleScreenShare = async () => {
    try {
      if (isScreenSharing) {
        await onStopScreenShare?.()
      } else {
        await onStartScreenShare?.()
      }
    } catch (error) {
      console.error('Screen sharing error:', error)
    }
  }

  const handleLeave = () => {
    setShowMore(false)
    onLeave?.()
  }

  const handleEndMeeting = () => {
    setShowEndConfirm(false)
    setShowMore(false)
    onEndMeeting?.()
  }

  const ControlButton = ({
    icon: Icon,
    label,
    onClick,
    active = false,
    danger = false,
    badge,
    disabled = false
  }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`group relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all duration-200 sm:h-12 sm:w-12 lg:h-14 lg:w-14 disabled:cursor-not-allowed disabled:opacity-50 ${
        danger
          ? 'border-red-500/30 bg-red-600 text-white shadow-lg shadow-red-950/20 hover:-translate-y-0.5 hover:border-red-400 hover:bg-red-500 hover:shadow-red-500/20'
          : active
            ? 'border-blue-400/40 bg-blue-600 text-white shadow-lg shadow-blue-950/30 hover:-translate-y-0.5 hover:bg-blue-500'
            : 'border-white/10 bg-[#303136] text-slate-200 shadow-sm hover:-translate-y-0.5 hover:border-white/20 hover:bg-[#45464d] hover:text-white'
      }`}
    >
      <Icon size={20} strokeWidth={2.1} className='transition-transform duration-200 group-hover:scale-105' />
      {badge > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#202124] bg-red-500 px-1 text-[10px] font-bold text-white shadow-sm">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  )

  return (
    <>
      <div className="fixed bottom-0 left-0 z-40 w-full border-t border-white/10 bg-[#202124]/95 px-2 py-2.5 text-white shadow-[0_-12px_35px_rgba(0,0,0,0.2)] backdrop-blur-xl sm:px-5 sm:py-3">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4">
          <div className="hidden min-w-0 flex-1 sm:block">
            <div className='flex items-center gap-2'>
              <div className='flex h-9 w-9 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-500/15 text-blue-400'>
                <Video size={18} />
              </div>
              <div className='min-w-0'>
                <p className="truncate text-sm font-bold tracking-wide text-white">
                  ConnectMeet
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  Meeting ID: {roomId || 'Meeting'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-center gap-2 sm:gap-3 lg:gap-4">
            <div className='flex flex-col items-center gap-1'>
              <ControlButton
                icon={audioEnabled ? Mic : MicOff}
                label={audioEnabled ? 'Turn off microphone' : 'Turn on microphone'}
                onClick={onToggleAudio}
                active={!audioEnabled}
              />
              <span className='hidden text-[10px] font-medium text-slate-400 sm:block'>
                {audioEnabled ? 'Mute' : 'Unmute'}
              </span>
            </div>

            <div className='flex flex-col items-center gap-1'>
              <ControlButton
                icon={videoEnabled ? Video : VideoOff}
                label={videoEnabled ? 'Turn off camera' : 'Turn on camera'}
                onClick={onToggleVideo}
                active={!videoEnabled}
              />
              <span className='hidden text-[10px] font-medium text-slate-400 sm:block'>
                {videoEnabled ? 'Camera' : 'Video off'}
              </span>
            </div>

            <div className="hidden flex-col items-center gap-1 sm:flex">
              <ControlButton
                icon={isScreenSharing ? MonitorOff : MonitorUp}
                label={isScreenSharing ? 'Stop sharing screen' : 'Share screen'}
                onClick={handleScreenShare}
                active={isScreenSharing}
              />
              <span className='text-[10px] font-medium text-slate-400'>
                {isScreenSharing ? 'Stop share' : 'Present'}
              </span>
            </div>

            <div className="hidden flex-col items-center gap-1 sm:flex">
              <ControlButton
                icon={MessageSquare}
                label="Chat"
                onClick={onToggleChat}
                active={isChatOpen}
                badge={unreadCount}
              />
              <span className='text-[10px] font-medium text-slate-400'>Chat</span>
            </div>

            <div className="hidden flex-col items-center gap-1 sm:flex">
              <ControlButton
                icon={Users}
                label="Participants"
                onClick={onToggleParticipants}
                active={isParticipantsOpen}
                badge={participantCount}
              />
              <span className='text-[10px] font-medium text-slate-400'>People</span>
            </div>

            <div className="hidden flex-col items-center gap-1 sm:flex">
              <ControlButton
                icon={Wrench}
                label="Meeting tools"
                onClick={onToggleTools}
                active={isToolsOpen}
              />
              <span className='text-[10px] font-medium text-slate-400'>Tools</span>
            </div>

            <div className='flex flex-col items-center gap-1'>
              <ControlButton
                icon={PhoneOff}
                label="Leave meeting"
                onClick={handleLeave}
                danger
              />
              <span className='hidden text-[10px] font-medium text-red-400 sm:block'>Leave</span>
            </div>

            <div className="relative flex flex-col items-center gap-1 sm:hidden">
              <ControlButton
                icon={showMore ? X : MoreHorizontal}
                label="More controls"
                onClick={() => setShowMore(!showMore)}
                active={showMore}
              />

              {showMore && (
                <div className="absolute bottom-16 right-0 flex w-64 flex-col gap-1 rounded-2xl border border-white/10 bg-[#292a2f] p-2 shadow-[0_15px_50px_rgba(0,0,0,0.45)] animate-in fade-in slide-in-from-bottom-2 duration-150">
                  <button
                    type="button"
                    onClick={() => {
                      handleScreenShare()
                      setShowMore(false)
                    }}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    {isScreenSharing ? <MonitorOff size={19} /> : <MonitorUp size={19} />}
                    {isScreenSharing ? 'Stop sharing screen' : 'Share screen'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onToggleChat?.()
                      setShowMore(false)
                    }}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <MessageSquare size={19} />
                    Chat
                    {unreadCount > 0 && (
                      <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onToggleParticipants?.()
                      setShowMore(false)
                    }}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <Users size={19} />
                    Participants ({participantCount})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onToggleTools?.()
                      setShowMore(false)
                    }}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <Wrench size={19} />
                    Meeting tools
                  </button>

                  {isHost && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowEndConfirm(true)
                        setShowMore(false)
                      }}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
                    >
                      <PhoneOff size={19} />
                      End meeting for everyone
                    </button>
                  )}
                </div>
              )}
              <span className='hidden text-[10px] font-medium text-slate-400'>More</span>
            </div>
          </div>

          <div className="hidden flex-1 justify-end sm:flex">
            {isHost && (
              <button
                type="button"
                onClick={() => setShowEndConfirm(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-600/15 px-4 py-2.5 text-sm font-semibold text-red-400 transition-all duration-200 hover:-translate-y-0.5 hover:border-red-400/50 hover:bg-red-600 hover:text-white hover:shadow-lg hover:shadow-red-950/30"
              >
                <PhoneOff size={16} />
                End meeting
              </button>
            )}
          </div>
        </div>
      </div>

      {showEndConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-white/10 bg-[#292a2f] text-white shadow-[0_25px_80px_rgba(0,0,0,0.5)] animate-in fade-in zoom-in duration-150">
            <div className='border-b border-white/10 bg-gradient-to-br from-red-500/10 to-transparent px-6 py-5'>
              <div className='mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-red-400'>
                <PhoneOff size={22} />
              </div>
              <h2 className="text-lg font-bold tracking-tight">
                End meeting for everyone?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-400">
                All participants will be disconnected from this meeting.
              </p>
            </div>

            <div className="flex justify-end gap-3 p-5">
              <button
                type="button"
                onClick={() => setShowEndConfirm(false)}
                className="rounded-xl border border-white/10 bg-[#45464d] px-5 py-2.5 text-sm font-semibold text-slate-200 transition-all hover:border-white/20 hover:bg-[#55565e]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleEndMeeting}
                className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-red-950/20 transition-all hover:-translate-y-0.5 hover:bg-red-500 hover:shadow-red-500/20"
              >
                End meeting
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default ControlBar
