
import VideoTile from './VideoTile'

const VideoGrid = ({
  localStream,
  screenStream = null,
  remoteUsers = [],
  user,
  audioEnabled = true,
  videoEnabled = true,
  isScreenSharing = false,
  showLocal = true
}) => {
  const activeLocalStream =
    isScreenSharing && screenStream ? screenStream : localStream

  const localParticipant = showLocal
    ? {
        userId: user?.id || 'local-user',
        name: user?.fullName || user?.firstName || 'You',
        stream: activeLocalStream,
        streamVersion: activeLocalStream?.id || 'local',
        audioEnabled,
        videoEnabled,
        isScreenSharing,
        isLocal: true
      }
    : null

  const allParticipants = [
    ...(localParticipant ? [localParticipant] : []),
    ...remoteUsers.map(participant => ({
      ...participant,
      isLocal: false
    }))
  ]

  if (allParticipants.length === 0) return null

  const presenter =
    remoteUsers.find(participant => participant.isScreenSharing) ||
    (isScreenSharing && localParticipant ? localParticipant : null)

  if (presenter) {
    const stripParticipants = allParticipants.filter(
      participant => String(participant.userId) !== String(presenter.userId)
    )

    return (
      <div className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden lg:flex-row">
        <div className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-[#101114] p-1 shadow-2xl">
          <div className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/5" />
          <VideoTile
            key={`stage-${presenter.userId}`}
            stream={presenter.stream}
            streamVersion={presenter.streamVersion || presenter.stream?.id || 0}
            name={presenter.name}
            muted={Boolean(presenter.isLocal)}
            audioEnabled={presenter.audioEnabled}
            videoEnabled={presenter.videoEnabled}
            isScreenSharing
            isLocal={Boolean(presenter.isLocal)}
            featured
          />
        </div>

        {stripParticipants.length > 0 && (
          <div className="flex h-32 shrink-0 gap-3 overflow-x-auto rounded-2xl bg-[#1b1c20] p-2 lg:h-full lg:w-64 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden">
            {stripParticipants.map(participant => (
              <div
                key={participant.userId}
                className="h-full w-44 shrink-0 overflow-hidden rounded-xl lg:h-40 lg:w-full"
              >
                <VideoTile
                  stream={participant.stream}
                  streamVersion={participant.streamVersion || participant.stream?.id || 0}
                  name={participant.name}
                  muted={Boolean(participant.isLocal)}
                  audioEnabled={participant.audioEnabled}
                  videoEnabled={participant.videoEnabled}
                  isScreenSharing={false}
                  isLocal={Boolean(participant.isLocal)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  const columns =
    allParticipants.length === 1
      ? 'grid-cols-1'
      : allParticipants.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : allParticipants.length <= 4
          ? 'grid-cols-1 sm:grid-cols-2'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'

  return (
    <div className={`grid h-full min-h-0 w-full ${columns} auto-rows-fr gap-3 overflow-hidden`}>
      {allParticipants.map(participant => (
        <div
          key={participant.userId}
          className="min-h-0 min-w-0 overflow-hidden rounded-2xl"
        >
          <VideoTile
            stream={participant.stream}
            streamVersion={participant.streamVersion || participant.stream?.id || 0}
            name={participant.name}
            muted={Boolean(participant.isLocal)}
            audioEnabled={participant.audioEnabled}
            videoEnabled={participant.videoEnabled}
            isScreenSharing={participant.isScreenSharing}
            isLocal={Boolean(participant.isLocal)}
          />
        </div>
      ))}
    </div>
  )
}

export default VideoGrid
