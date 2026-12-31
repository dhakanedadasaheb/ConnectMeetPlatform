
import { Mic, MicOff, Monitor, UserIcon, VideoOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const VideoTile = ({
  stream,
  streamVersion = 0,
  name,
  muted = false,
  audioEnabled = true,
  videoEnabled = true,
  isScreenSharing = false,
  isLocal = false,
  featured = false
}) => {
  const videoRef = useRef(null)
  const [hasVideoTrack, setHasVideoTrack] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let cancelled = false
    let retryTimer

    const updateVideoState = () => {
      if (cancelled) return

      const tracks = stream?.getVideoTracks() || []
      const activeTrack = tracks.some(
        track => track.readyState === 'live' && track.enabled
      )

      setHasVideoTrack(activeTrack)
    }

    const playVideo = async () => {
      if (cancelled || !videoRef.current) return

      const element = videoRef.current

      if (element.srcObject !== (stream || null)) {
        element.srcObject = stream || null
      }

      if (!stream) return

      try {
        await element.play()
      } catch (error) {
        if (error.name === 'NotAllowedError') {
          console.warn('Video autoplay blocked:', name)
        } else if (error.name !== 'AbortError') {
          console.warn('Video playback error:', error.message)
        }
      }
    }

    setHasVideoTrack(false)

    video.srcObject = stream || null
    video.muted = Boolean(muted)
    video.autoplay = true
    video.playsInline = true

    updateVideoState()

    const tracks = stream?.getVideoTracks() || []

    stream?.addEventListener('addtrack', updateVideoState)
    stream?.addEventListener('removetrack', updateVideoState)

    tracks.forEach(track => {
      track.addEventListener('ended', updateVideoState)
      track.addEventListener('unmute', updateVideoState)
      track.addEventListener('mute', updateVideoState)
    })

    video.addEventListener('loadedmetadata', playVideo)
    video.addEventListener('loadeddata', playVideo)
    video.addEventListener('canplay', playVideo)

    playVideo()

    retryTimer = setTimeout(() => {
      if (!cancelled) {
        updateVideoState()
        playVideo()
      }
    }, 500)

    return () => {
      cancelled = true
      clearTimeout(retryTimer)

      stream?.removeEventListener('addtrack', updateVideoState)
      stream?.removeEventListener('removetrack', updateVideoState)

      tracks.forEach(track => {
        track.removeEventListener('ended', updateVideoState)
        track.removeEventListener('unmute', updateVideoState)
        track.removeEventListener('mute', updateVideoState)
      })

      video.removeEventListener('loadedmetadata', playVideo)
      video.removeEventListener('loadeddata', playVideo)
      video.removeEventListener('canplay', playVideo)

      video.pause()

      if (video.srcObject === stream) {
        video.srcObject = null
      }
    }
  }, [stream, streamVersion, muted, name])

  const showVideo =
    Boolean(stream) &&
    hasVideoTrack &&
    (Boolean(videoEnabled) || Boolean(isScreenSharing))

  const fitClass = isScreenSharing
    ? 'object-contain bg-[#090a0c]'
    : 'object-cover'

  const mirrorClass =
    isLocal && !isScreenSharing ? '-scale-x-100' : ''

  return (
    <div
      className={`group relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border bg-[#202126] shadow-[0_12px_40px_rgba(0,0,0,0.25)] transition-all duration-300 ${
        isScreenSharing
          ? 'border-emerald-400/50 ring-1 ring-emerald-400/20'
          : 'border-white/[0.08] hover:border-white/20'
      } ${featured ? 'min-h-[320px]' : 'min-h-[140px]'}`}
    >
      <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-black/10 via-transparent to-black/30" />

      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={Boolean(muted)}
        className={`h-full w-full transition-opacity duration-300 ${fitClass} ${mirrorClass} ${
          showVideo ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {!showVideo && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[radial-gradient(ellipse_at_center,_#343741_0%,_#202126_65%,_#191a1e_100%)]">
          <div className="relative flex items-center justify-center">
            <div className="absolute h-28 w-28 rounded-full bg-blue-500/10 blur-2xl" />

            <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-blue-300/20 bg-gradient-to-br from-blue-400/20 to-indigo-500/20 text-2xl font-semibold text-blue-100 shadow-xl ring-4 ring-blue-400/5 sm:h-24 sm:w-24 sm:text-3xl">
              {name ? (
                name.charAt(0).toUpperCase()
              ) : (
                <UserIcon className="h-8 w-8" />
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/25 px-3.5 py-1.5 text-xs font-medium text-slate-300 backdrop-blur-xl">
            <VideoOff className="h-3.5 w-3.5 text-rose-400" />
            {stream ? 'Camera off' : 'Connecting camera...'}
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-30 flex items-center justify-between gap-2 sm:bottom-4 sm:left-4 sm:right-4">
        <div className="flex min-w-0 max-w-[78%] items-center gap-2 rounded-xl border border-white/10 bg-[#111318]/75 px-3 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-xl">
          {isScreenSharing && (
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]" />
          )}

          <span className="truncate">
            {name || 'Participant'}
            {isLocal ? ' (You)' : ''}
            {isScreenSharing ? ' · Presenting' : ''}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-[#111318]/75 px-3 py-2 text-white shadow-lg backdrop-blur-xl">
          {isScreenSharing && (
            <Monitor className="h-4 w-4 text-emerald-400" />
          )}

          {audioEnabled ? (
            <Mic className="h-4 w-4 text-slate-200" />
          ) : (
            <MicOff className="h-4 w-4 text-rose-400" />
          )}
        </div>
      </div>
    </div>
  )
}

export default VideoTile
