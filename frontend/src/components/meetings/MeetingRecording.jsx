
import {
  CheckCircle,
  Circle,
  Download,
  Loader2,
  Pause,
  Play,
  Square,
  Video,
  X
} from 'lucide-react'
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from 'react'
import toast from 'react-hot-toast'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const MeetingRecording = forwardRef(({
  stream,
  remoteUsers = [],
  screenStream = null,
  isScreenSharing = false,
  meetingId,
  getToken,
  isHost,
  onClose,
  isOpen = true,
  autoStart = true
}, ref) => {
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const frameRef = useRef(null)
  const audioSyncRef = useRef(null)
  const canvasRef = useRef(null)
  const canvasStreamRef = useRef(null)
  const audioContextRef = useRef(null)
  const audioDestinationRef = useRef(null)
  const audioSourcesRef = useRef(new Map())
  const videoElementsRef = useRef(new Map())
  const durationRef = useRef(0)
  const startTimeRef = useRef(0)
  const pausedDurationRef = useRef(0)
  const pauseStartedRef = useRef(0)
  const stopPromiseRef = useRef(null)
  const resolveStopRef = useRef(null)
  const uploadPromiseRef = useRef(null)
  const autoStartedRef = useRef(false)
  const mountedRef = useRef(true)
  const onCloseRef = useRef(onClose)
  const inputsRef = useRef({})

  const [status, setStatus] = useState('idle')
  const [duration, setDuration] = useState(0)
  const [recordedBlob, setRecordedBlob] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploaded, setUploaded] = useState(false)
  const [uploadError, setUploadError] = useState('')

  inputsRef.current = { stream, remoteUsers, screenStream, isScreenSharing }

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  const safeState = useCallback((setter, value) => {
    if (mountedRef.current) setter(value)
  }, [])

  const formatTime = seconds =>
    `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const updateDuration = useCallback(() => {
    if (!startTimeRef.current) return

    const currentPause = pauseStartedRef.current
      ? Date.now() - pauseStartedRef.current
      : 0

    durationRef.current = Math.max(
      0,
      Math.floor(
        (Date.now() - startTimeRef.current -
          pausedDurationRef.current -
          currentPause) / 1000
      )
    )

    safeState(setDuration, durationRef.current)
  }, [safeState])

  const startTimer = useCallback(() => {
    clearTimer()
    timerRef.current = setInterval(updateDuration, 1000)
  }, [clearTimer, updateDuration])

  const getParticipants = useCallback(() => {
    const current = inputsRef.current
    const participants = []

    if (current.stream) {
      participants.push({
        id: 'local',
        name: 'You',
        stream: current.stream
      })
    }

    current.remoteUsers.forEach((participant, index) => {
      if (!participant.stream) return

      participants.push({
        id: String(participant.userId || participant.id || `remote-${index}`),
        name: participant.name || 'Participant',
        stream: participant.stream
      })
    })

    return participants
  }, [])

  const getScreenSource = useCallback(() => {
    const current = inputsRef.current

    if (current.screenStream?.getVideoTracks?.().some(
      track => track.readyState === 'live'
    )) {
      return {
        id: 'local-screen',
        name: 'Your screen',
        stream: current.screenStream
      }
    }

    const presenter = current.remoteUsers.find(participant => {
      if (!participant.isScreenSharing) return false

      const candidates = [
        participant.screenStream,
        participant.displayStream,
        participant.stream
      ].filter(Boolean)

      return candidates.some(mediaStream =>
        mediaStream.getVideoTracks?.().some(
          track => track.readyState === 'live'
        )
      )
    })

    if (!presenter) return null

    const candidates = [
      presenter.screenStream,
      presenter.displayStream,
      presenter.stream
    ].filter(Boolean)

    const activeStream = candidates.find(mediaStream =>
      mediaStream.getVideoTracks?.().some(
        track => track.readyState === 'live'
      )
    )

    return activeStream
      ? {
          id: `screen-${presenter.userId || presenter.id || 'remote'}`,
          name: `${presenter.name || 'Participant'} screen`,
          stream: activeStream
        }
      : null
  }, [])

  const hasRecordingSource = useCallback(() => {
    const participants = getParticipants()
    const screen = getScreenSource()

    return participants.some(participant =>
      participant.stream?.getVideoTracks?.().some(
        track => track.readyState === 'live'
      )
    ) || Boolean(screen)
  }, [getParticipants, getScreenSource])

  const getVideoElement = useCallback((id, mediaStream) => {
    let video = videoElementsRef.current.get(id)

    if (!video) {
      video = document.createElement('video')
      video.autoplay = true
      video.muted = true
      video.playsInline = true
      video.setAttribute('playsinline', '')
      video.setAttribute('autoplay', '')
      videoElementsRef.current.set(id, video)
    }

    if (video.srcObject !== mediaStream) {
      video.srcObject = mediaStream
    }

    if (video.paused) {
      video.play().catch(error => {
        console.warn('Recording video playback:', error)
      })
    }

    return video
  }, [])

  const waitForFirstVideoFrame = useCallback(async () => {
    const participants = getParticipants()
    const screen = getScreenSource()

    const sources = [
      ...participants.map(participant => ({
        id: participant.id,
        stream: participant.stream
      })),
      ...(screen ? [screen] : [])
    ]

    if (!sources.length) return false

    const videos = sources.map(source =>
      getVideoElement(source.id, source.stream)
    )

    const frameReceived = new Map()

    videos.forEach(video => {
      if (typeof video.requestVideoFrameCallback === 'function') {
        video.requestVideoFrameCallback(() => {
          frameReceived.set(video, true)
        })
      }
    })

    const start = Date.now()

    while (Date.now() - start < 12000) {
      const ready = videos.some(video => {
        if (video.videoWidth <= 0 || video.videoHeight <= 0) return false
        if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return false

        if (typeof video.requestVideoFrameCallback === 'function') {
          return frameReceived.get(video) === true
        }

        return true
      })

      if (ready) return true

      await new Promise(resolve => setTimeout(resolve, 100))
    }

    return false
  }, [getParticipants, getScreenSource, getVideoElement])

  const drawVideo = useCallback((ctx, video, x, y, width, height, label) => {
    ctx.save()
    ctx.fillStyle = '#202124'
    ctx.fillRect(x, y, width, height)

    if (
      video &&
      video.readyState >= 2 &&
      video.videoWidth > 0 &&
      video.videoHeight > 0
    ) {
      try {
        const scale = Math.max(
          width / video.videoWidth,
          height / video.videoHeight
        )

        const drawWidth = video.videoWidth * scale
        const drawHeight = video.videoHeight * scale

        ctx.beginPath()
        ctx.rect(x, y, width, height)
        ctx.clip()

        ctx.drawImage(
          video,
          x + (width - drawWidth) / 2,
          y + (height - drawHeight) / 2,
          drawWidth,
          drawHeight
        )
      } catch (error) {
        console.warn('Recording frame draw failed:', error)
      }
    } else {
      ctx.fillStyle = '#bdc1c6'
      ctx.font = '24px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(label || 'Camera off', x + width / 2, y + height / 2)
    }

    ctx.fillStyle = 'rgba(0,0,0,0.65)'
    ctx.fillRect(x, y + height - 34, width, 34)
    ctx.fillStyle = '#ffffff'
    ctx.font = '15px Arial'
    ctx.textAlign = 'left'
    ctx.fillText(label || 'Participant', x + 12, y + height - 12)
    ctx.restore()
  }, [])

  const drawMeetingFrame = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')

    if (!ctx) return

    const width = canvas.width
    const height = canvas.height
    const participants = getParticipants()
    const screen = getScreenSource()

    ctx.fillStyle = '#131314'
    ctx.fillRect(0, 0, width, height)

    if (screen) {
      const screenVideo = getVideoElement(screen.id, screen.stream)
      const stripHeight = 170
      const mainHeight = height - stripHeight - 24

      drawVideo(
        ctx,
        screenVideo,
        12,
        12,
        width - 24,
        mainHeight,
        screen.name
      )

      const visibleParticipants = participants.slice(0, 5)
      const gap = 10
      const count = visibleParticipants.length
      const tileWidth = count
        ? (width - 24 - gap * (count - 1)) / count
        : 0

      visibleParticipants.forEach((participant, index) => {
        const video = getVideoElement(participant.id, participant.stream)

        drawVideo(
          ctx,
          video,
          12 + index * (tileWidth + gap),
          mainHeight + 24,
          tileWidth,
          stripHeight,
          participant.name
        )
      })
    } else if (participants.length) {
      const count = participants.length
      const columns = count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 2 : 3
      const rows = Math.ceil(count / columns)
      const gap = 12
      const tileWidth = (width - 24 - gap * (columns - 1)) / columns
      const tileHeight = (height - 24 - gap * (rows - 1)) / rows

      participants.forEach((participant, index) => {
        const video = getVideoElement(participant.id, participant.stream)
        const x = 12 + (index % columns) * (tileWidth + gap)
        const y = 12 + Math.floor(index / columns) * (tileHeight + gap)

        drawVideo(
          ctx,
          video,
          x,
          y,
          tileWidth,
          tileHeight,
          participant.name
        )
      })
    } else {
      ctx.fillStyle = '#ffffff'
      ctx.font = '28px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('ConnectMeet', width / 2, height / 2)
    }

    frameRef.current = requestAnimationFrame(drawMeetingFrame)
  }, [getParticipants, getScreenSource, getVideoElement, drawVideo])

  const syncAudioTracks = useCallback(() => {
    const context = audioContextRef.current
    const destination = audioDestinationRef.current

    if (!context || !destination || context.state === 'closed') return

    const current = inputsRef.current

    const streams = [
      current.stream,
      ...current.remoteUsers.map(participant => participant.stream),
      current.screenStream,
      ...current.remoteUsers.map(participant => participant.screenStream),
      ...current.remoteUsers.map(participant => participant.displayStream)
    ].filter(Boolean)

    const activeTrackIds = new Set()

    streams.forEach(mediaStream => {
      mediaStream.getAudioTracks?.().forEach(track => {
        if (track.readyState !== 'live') return

        activeTrackIds.add(track.id)

        if (!audioSourcesRef.current.has(track.id)) {
          try {
            const source = context.createMediaStreamSource(
              new MediaStream([track])
            )

            source.connect(destination)
            audioSourcesRef.current.set(track.id, source)
          } catch (error) {
            console.error('Audio track connection error:', error)
          }
        }
      })
    })

    audioSourcesRef.current.forEach((source, id) => {
      if (!activeTrackIds.has(id)) {
        try {
          source.disconnect()
        } catch {}

        audioSourcesRef.current.delete(id)
      }
    })
  }, [])

  const cleanupRecordingMedia = useCallback(() => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }

    if (audioSyncRef.current) {
      clearInterval(audioSyncRef.current)
      audioSyncRef.current = null
    }

    canvasStreamRef.current?.getTracks().forEach(track => {
      try {
        track.stop()
      } catch {}
    })

    canvasStreamRef.current = null

    audioSourcesRef.current.forEach(source => {
      try {
        source.disconnect()
      } catch {}
    })

    audioSourcesRef.current.clear()

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }

    audioDestinationRef.current = null

    videoElementsRef.current.forEach(video => {
      try {
        video.pause()
        video.srcObject = null
      } catch {}
    })

    videoElementsRef.current.clear()
    canvasRef.current = null
  }, [])

  const uploadRecording = useCallback(async blob => {
    if (!isHost) return

    if (!meetingId || !getToken) {
      throw new Error('Meeting information or authentication is missing')
    }

    const token = await getToken()

    if (!token) {
      throw new Error('Authentication token not available')
    }

    const extension = blob.type.includes('mp4') ? 'mp4' : 'webm'

    const file = new File(
      [blob],
      `ConnectMeet-${meetingId}-${Date.now()}.${extension}`,
      { type: blob.type || 'video/webm' }
    )

    const formData = new FormData()
    formData.append('file', file)
    formData.append('meetingId', meetingId)
    formData.append('title', `ConnectMeet Meeting - ${meetingId}`)
    formData.append('durationSeconds', String(durationRef.current))

    const response = await fetch(`${API_URL}/recordings/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(
        data.message ||
        data.error ||
        `Upload failed (${response.status})`
      )
    }

    safeState(setUploaded, true)
    safeState(setUploadError, '')
    toast.success('Recording uploaded to Cloudinary')
  }, [isHost, meetingId, getToken, safeState])

  const startRecording = useCallback(async () => {
    if (!isHost) {
      toast.error('Only the host can start recording')
      return false
    }

    if (
      !window.MediaRecorder ||
      !HTMLCanvasElement.prototype.captureStream
    ) {
      toast.error('Meeting recording is not supported in this browser')
      return false
    }

    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      return true
    }

    if (!hasRecordingSource()) return false

    try {
      clearTimer()
      cleanupRecordingMedia()

      chunksRef.current = []
      durationRef.current = 0
      pausedDurationRef.current = 0
      pauseStartedRef.current = 0
      startTimeRef.current = 0
      stopPromiseRef.current = null
      resolveStopRef.current = null
      uploadPromiseRef.current = null

      safeState(setDuration, 0)
      safeState(setRecordedBlob, null)
      safeState(setUploaded, false)
      safeState(setUploadError, '')
      safeState(setUploading, false)

      const videoReady = await waitForFirstVideoFrame()

      if (!videoReady) {
        cleanupRecordingMedia()
        safeState(setStatus, 'idle')
        safeState(
          setUploadError,
          'No decoded camera or screen video frame was received. Check your camera and try again.'
        )
        toast.error('Video frame is not ready. Check your camera and try again.')
        return false
      }

      const canvas = document.createElement('canvas')
      canvas.width = 1280
      canvas.height = 720
      canvasRef.current = canvas

      drawMeetingFrame()

      const canvasStream = canvas.captureStream(30)
      canvasStreamRef.current = canvasStream

      if (!canvasStream.getVideoTracks().length) {
        throw new Error('Unable to create recording video stream')
      }

      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext

      if (AudioContextClass) {
        try {
          const audioContext = new AudioContextClass()
          const destination = audioContext.createMediaStreamDestination()

          audioContextRef.current = audioContext
          audioDestinationRef.current = destination

          if (audioContext.state === 'suspended') {
            await audioContext.resume()
          }

          syncAudioTracks()
          audioSyncRef.current = setInterval(syncAudioTracks, 500)

          destination.stream.getAudioTracks().forEach(track => {
            canvasStream.addTrack(track)
          })
        } catch (audioError) {
          console.error('Recording audio setup error:', audioError)

          if (audioContextRef.current) {
            audioContextRef.current.close().catch(() => {})
            audioContextRef.current = null
          }

          audioDestinationRef.current = null
          audioSourcesRef.current.clear()
        }
      }

      const types = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm'
      ]

      const mimeType = types.find(type => {
        try {
          return MediaRecorder.isTypeSupported(type)
        } catch {
          return false
        }
      })

      let recorder

      try {
        recorder = new MediaRecorder(
          canvasStream,
          mimeType ? { mimeType } : undefined
        )
      } catch {
        recorder = new MediaRecorder(canvasStream)
      }

      recorderRef.current = recorder

      recorder.ondataavailable = event => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onerror = event => {
        console.error('MediaRecorder error:', event.error)
        clearTimer()

        safeState(
          setUploadError,
          event.error?.message || 'Recording encountered an error'
        )

        toast.error('Recording failed')

        if (recorder.state !== 'inactive') {
          try {
            recorder.stop()
          } catch {}
        }
      }

      recorder.onstop = () => {
        clearTimer()
        updateDuration()

        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'video/webm'
        })

        cleanupRecordingMedia()

        if (!blob.size) {
          safeState(setStatus, 'idle')
          safeState(setUploadError, 'No recording data was captured')
          toast.error('No recording data was captured')

          recorderRef.current = null
          resolveStopRef.current?.()
          resolveStopRef.current = null
          stopPromiseRef.current = null
          return
        }

        safeState(setRecordedBlob, blob)
        safeState(setStatus, 'stopped')

        recorderRef.current = null

        if (isHost) {
          safeState(setUploading, true)

          const uploadTask = uploadRecording(blob)
            .catch(error => {
              console.error('Recording upload error:', error)
              safeState(
                setUploadError,
                error.message || 'Recording upload failed'
              )
              toast.error(error.message || 'Recording upload failed')
            })
            .finally(() => {
              safeState(setUploading, false)
              uploadPromiseRef.current = null
            })

          uploadPromiseRef.current = uploadTask
        }

        resolveStopRef.current?.()
        resolveStopRef.current = null
        stopPromiseRef.current = null
      }

      recorder.start(1000)

      startTimeRef.current = Date.now()
      safeState(setStatus, 'recording')
      startTimer()

      toast.success('Meeting recording started')
      return true
    } catch (error) {
      console.error('Recording start error:', error)

      cleanupRecordingMedia()
      clearTimer()
      startTimeRef.current = 0
      recorderRef.current = null

      safeState(setStatus, 'idle')
      safeState(
        setUploadError,
        error.message || 'Unable to start recording'
      )

      toast.error(error.message || 'Unable to start recording')
      return false
    }
  }, [
    isHost,
    hasRecordingSource,
    clearTimer,
    cleanupRecordingMedia,
    syncAudioTracks,
    drawMeetingFrame,
    startTimer,
    uploadRecording,
    updateDuration,
    safeState,
    waitForFirstVideoFrame
  ])

  const stopAndUpload = useCallback(() => {
    if (stopPromiseRef.current) {
      return stopPromiseRef.current
    }

    const recorder = recorderRef.current

    if (!recorder || recorder.state === 'inactive') {
      return Promise.resolve()
    }

    clearTimer()

    stopPromiseRef.current = new Promise((resolve, reject) => {
      resolveStopRef.current = resolve

      try {
        if (recorder.state === 'paused' && pauseStartedRef.current) {
          pausedDurationRef.current +=
            Date.now() - pauseStartedRef.current

          pauseStartedRef.current = 0
        }

        safeState(setStatus, 'stopping')
        recorder.stop()
      } catch (error) {
        resolveStopRef.current = null
        stopPromiseRef.current = null
        reject(error)
      }
    })

    return stopPromiseRef.current
  }, [clearTimer, safeState])

  const waitForUpload = useCallback(async () => {
    if (uploadPromiseRef.current) {
      await uploadPromiseRef.current
    }
  }, [])

  useImperativeHandle(ref, () => ({
    stopAndUpload,
    waitForUpload
  }), [stopAndUpload, waitForUpload])

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
      clearTimer()

      const recorder = recorderRef.current

      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop()
        } catch {}
      }

      cleanupRecordingMedia()
    }
  }, [clearTimer, cleanupRecordingMedia])

  useEffect(() => {
    if (!autoStart || !isHost || autoStartedRef.current) return

    let cancelled = false
    let checking = false

    const attemptStart = async () => {
      if (cancelled || checking || autoStartedRef.current) return
      if (!hasRecordingSource()) return

      checking = true

      try {
        const started = await startRecording()

        if (started && !cancelled) {
          autoStartedRef.current = true
        }
      } finally {
        checking = false
      }
    }

    attemptStart()

    const interval = setInterval(attemptStart, 1000)

    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [
    autoStart,
    isHost,
    stream,
    remoteUsers,
    screenStream,
    isScreenSharing,
    hasRecordingSource,
    startRecording
  ])

  const pauseRecording = () => {
    const recorder = recorderRef.current

    if (recorder?.state === 'recording') {
      try {
        recorder.pause()
        clearTimer()
        pauseStartedRef.current = Date.now()
        updateDuration()
        setStatus('paused')
      } catch (error) {
        console.error('Pause recording error:', error)
        toast.error('Unable to pause recording')
      }
    }
  }

  const resumeRecording = () => {
    const recorder = recorderRef.current

    if (recorder?.state === 'paused') {
      try {
        if (pauseStartedRef.current) {
          pausedDurationRef.current +=
            Date.now() - pauseStartedRef.current

          pauseStartedRef.current = 0
        }

        recorder.resume()
        startTimer()
        setStatus('recording')
      } catch (error) {
        console.error('Resume recording error:', error)
        toast.error('Unable to resume recording')
      }
    }
  }

  const closeRecording = async () => {
    try {
      await stopAndUpload()
      await waitForUpload()
      onCloseRef.current?.()
    } catch (error) {
      console.error('Unable to stop recording:', error)
      toast.error('Unable to stop recording')
    }
  }

  const downloadRecording = () => {
    if (!recordedBlob) {
      toast.error('No recording available')
      return
    }

    const url = URL.createObjectURL(recordedBlob)
    const link = document.createElement('a')

    link.href = url
    link.download = `ConnectMeet-${new Date()
      .toISOString()
      .replace(/[:.]/g, '-')}.webm`

    document.body.appendChild(link)
    link.click()
    link.remove()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast.success('Recording downloaded')
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/40 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <Video size={23} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Meeting Recording
              </h2>
              <p className="text-xs text-slate-500">
                Combined meeting recording
              </p>
            </div>
          </div>

          <button
            onClick={closeRecording}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-500"
            aria-label="Stop recording and close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <div className={`rounded-2xl border p-7 text-center ${
            status === 'recording'
              ? 'border-red-200 bg-red-50'
              : status === 'paused'
                ? 'border-amber-200 bg-amber-50'
                : 'border-slate-200 bg-slate-50'
          }`}>
            <div className="flex items-center justify-center gap-2">
              <span className={`size-2.5 rounded-full ${
                status === 'recording'
                  ? 'animate-pulse bg-red-500'
                  : 'bg-slate-400'
              }`} />
              <span className="text-xs font-bold uppercase text-slate-600">
                {status === 'idle' ? 'Ready' : status}
              </span>
            </div>

            <h1 className="mt-5 text-5xl font-bold tabular-nums text-slate-900">
              {formatTime(duration)}
            </h1>

            <p className="mt-2 text-xs text-slate-500">
              Recording duration
            </p>
          </div>

          {uploading && (
            <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-700">
              <Loader2 size={17} className="animate-spin" />
              Uploading recording to Cloudinary...
            </div>
          )}

          {uploaded && (
            <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
              <CheckCircle size={17} />
              Recording saved to Cloudinary
            </div>
          )}

          {uploadError && (
            <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">
              {uploadError}. Download your local recording.
            </div>
          )}

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {status === 'recording' && (
              <>
                <button
                  onClick={pauseRecording}
                  className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-semibold text-white"
                >
                  <Pause size={17} /> Pause
                </button>

                <button
                  onClick={stopAndUpload}
                  className="flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 text-sm font-semibold text-white"
                >
                  <Square size={16} /> Stop
                </button>
              </>
            )}

            {status === 'paused' && (
              <>
                <button
                  onClick={resumeRecording}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white"
                >
                  <Play size={17} /> Resume
                </button>

                <button
                  onClick={stopAndUpload}
                  className="flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 text-sm font-semibold text-white"
                >
                  <Square size={16} /> Stop
                </button>
              </>
            )}

            {status === 'stopping' && (
              <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-600">
                <Loader2 size={17} className="animate-spin" />
                Finalizing recording...
              </div>
            )}

            {recordedBlob && status === 'stopped' && (
              <button
                onClick={downloadRecording}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
              >
                <Download size={17} /> Download Recording
              </button>
            )}

            {status === 'idle' && (
              <button
                onClick={startRecording}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white"
              >
                <Circle size={17} /> Start Recording
              </button>
            )}
          </div>

          <p className="mt-7 border-t border-slate-100 pt-5 text-center text-[11px] text-slate-400">
            {isHost
              ? 'The host recording is uploaded to Cloudinary.'
              : 'Only the host can upload recordings.'}
          </p>
        </div>
      </div>
    </div>
  )
})

MeetingRecording.displayName = 'MeetingRecording'

export default MeetingRecording
