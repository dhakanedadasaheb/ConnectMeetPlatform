import { useCallback, useEffect, useRef, useState } from 'react'

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws'

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
}

const AUDIO_CONSTRAINTS = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
  sampleRate: { ideal: 48000 },
  channelCount: { ideal: 1 }
}

const VIDEO_CONSTRAINTS = {
  width: { ideal: 1280 },
  height: { ideal: 720 },
  frameRate: { ideal: 30 }
}

const useWebRTC = (roomId, user, getToken, onMeetingEnded, enabled = true, isHost = false) => {
  const [localStream, setLocalStream] = useState(null)
  const [screenStream, setScreenStream] = useState(null)
  const [remoteUsers, setRemoteUsers] = useState([])
  const [audioEnabled, setAudioEnabled] = useState(true)
  const [videoEnabled, setVideoEnabled] = useState(true)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [canScreenShare, setCanScreenShare] = useState(Boolean(isHost))
  const [screenSharePermissions, setScreenSharePermissions] = useState({})
  const [mediaError, setMediaError] = useState('')

  const socketRef = useRef(null)
  const localStreamRef = useRef(null)
  const screenStreamRef = useRef(null)
  const peersRef = useRef(new Map())
  const remoteStreamsRef = useRef(new Map())
  const pendingCandidatesRef = useRef(new Map())
  const onMeetingEndedRef = useRef(onMeetingEnded)
  const userIdRef = useRef(user?.id)
  const audioEnabledRef = useRef(true)
  const videoEnabledRef = useRef(true)
  const screenSharingRef = useRef(false)
  const screenStartRef = useRef(false)
  const cameraStartRef = useRef(false)
  const canScreenShareRef = useRef(Boolean(isHost))
  const isHostRef = useRef(Boolean(isHost))
  const stopScreenShareRef = useRef(null)
  const mediaRequestRef = useRef(null)
  const mediaStreamRef = useRef(null)
  const mediaUsersRef = useRef(0)

  const acquireLocalMedia = useCallback(async () => {
    if (
      mediaStreamRef.current &&
      mediaStreamRef.current.getTracks().some(track => track.readyState === 'live')
    ) {
      return mediaStreamRef.current
    }

    if (!mediaRequestRef.current) {
      const request = (async () => {
        try {
          return await navigator.mediaDevices.getUserMedia({
            audio: AUDIO_CONSTRAINTS,
            video: VIDEO_CONSTRAINTS
          })
        } catch (error) {
          console.warn('Camera unavailable, starting with microphone:', error)
          return navigator.mediaDevices.getUserMedia({
            audio: AUDIO_CONSTRAINTS,
            video: false
          })
        }
      })()

      mediaRequestRef.current = request

      request.then(stream => {
        if (mediaRequestRef.current === request) {
          mediaRequestRef.current = null
          mediaStreamRef.current = stream

          if (mediaUsersRef.current === 0) {
            stream.getTracks().forEach(track => track.stop())
            mediaStreamRef.current = null
          }
        }
      }).catch(() => {
        if (mediaRequestRef.current === request) {
          mediaRequestRef.current = null
        }
      })
    }

    return mediaRequestRef.current
  }, [])

  useEffect(() => {
    onMeetingEndedRef.current = onMeetingEnded
  }, [onMeetingEnded])

  useEffect(() => {
    userIdRef.current = user?.id
  }, [user?.id])

  useEffect(() => {
    isHostRef.current = Boolean(isHost)

    if (isHost) {
      canScreenShareRef.current = true
      setCanScreenShare(true)
    }
  }, [isHost])

  const sendSignal = useCallback(data => {
    const socket = socketRef.current
    if (!socket || socket.readyState !== WebSocket.OPEN) return false

    try {
      socket.send(JSON.stringify({ ...data, meetingId: roomId }))
      return true
    } catch (error) {
      console.error('Signaling send error:', error)
      return false
    }
  }, [roomId])

  const updateRemote = useCallback((userId, changes) => {
    if (!userId || String(userId) === String(userIdRef.current)) return

    const id = String(userId)

    setRemoteUsers(previous => {
      const index = previous.findIndex(
        participant => String(participant.userId) === id
      )

      if (index === -1) {
        return [...previous, {
          userId: id,
          name: 'Participant',
          stream: remoteStreamsRef.current.get(id) || null,
          streamVersion: 0,
          audioEnabled: true,
          videoEnabled: true,
          isScreenSharing: false,
          ...changes
        }]
      }

      return previous.map(participant =>
        String(participant.userId) === id
          ? { ...participant, ...changes }
          : participant
      )
    })
  }, [])

  const removePeer = useCallback(userId => {
    const id = String(userId)
    const peer = peersRef.current.get(id)

    if (peer) {
      peer.ontrack = null
      peer.onicecandidate = null
      peer.onconnectionstatechange = null
      peer.close()
      peersRef.current.delete(id)
    }

    pendingCandidatesRef.current.delete(id)
    remoteStreamsRef.current.delete(id)
    setRemoteUsers(previous =>
      previous.filter(participant => String(participant.userId) !== id)
    )
  }, [])

  const getVideoSender = useCallback(peer => {
    return peer.getSenders().find(
      sender => sender.track?.kind === 'video'
    ) || peer.getTransceivers().find(
      transceiver => transceiver.receiver?.track?.kind === 'video'
    )?.sender || null
  }, [])

  const addPendingCandidates = useCallback(async (userId, peer) => {
    const id = String(userId)
    const candidates = pendingCandidatesRef.current.get(id) || []
    pendingCandidatesRef.current.delete(id)

    for (const candidate of candidates) {
      try {
        await peer.addIceCandidate(new RTCIceCandidate(candidate))
      } catch (error) {
        console.error('Pending ICE error:', error)
      }
    }
  }, [])

  const createPeer = useCallback((userId, name) => {
    if (!userId || String(userId) === String(userIdRef.current)) return null

    const id = String(userId)
    const existingPeer = peersRef.current.get(id)

    if (existingPeer && existingPeer.connectionState !== 'closed') {
      return existingPeer
    }

    const peer = new RTCPeerConnection(ICE_SERVERS)
    peersRef.current.set(id, peer)

    const stream = localStreamRef.current
    const screenTrack = screenStreamRef.current?.getVideoTracks()[0]

    if (stream) {
      stream.getAudioTracks().forEach(track => peer.addTrack(track, stream))

      if (screenTrack) {
        peer.addTrack(screenTrack, screenStreamRef.current)
      } else {
        stream.getVideoTracks().forEach(track => peer.addTrack(track, stream))
      }
    }

    if (!getVideoSender(peer)) {
      peer.addTransceiver('video', { direction: 'sendrecv' })
    }

    peer.onicecandidate = event => {
      if (event.candidate) {
        sendSignal({
          type: 'ice-candidate',
          targetId: id,
          candidate: event.candidate
        })
      }
    }

    peer.ontrack = event => {
      let remoteStream = remoteStreamsRef.current.get(id)

      if (!remoteStream) {
        remoteStream = new MediaStream()
        remoteStreamsRef.current.set(id, remoteStream)
      }

      const incomingTrack = event.track

      if (incomingTrack.kind === 'video') {
        remoteStream.getVideoTracks().forEach(track => {
          if (track.id !== incomingTrack.id) {
            remoteStream.removeTrack(track)
          }
        })
      }

      if (!remoteStream.getTracks().some(track => track.id === incomingTrack.id)) {
        remoteStream.addTrack(incomingTrack)
      }

      updateRemote(id, {
        name: name || 'Participant',
        stream: remoteStream,
        streamVersion: Date.now()
      })

      incomingTrack.onunmute = () => {
        updateRemote(id, { stream: remoteStream, streamVersion: Date.now() })
      }

      incomingTrack.onended = () => {
        updateRemote(id, { stream: remoteStream, streamVersion: Date.now() })
      }
    }

    peer.onconnectionstatechange = () => {
      if (
        peer.connectionState === 'failed' ||
        peer.connectionState === 'closed'
      ) {
        removePeer(id)
      }
    }

    peer.oniceconnectionstatechange = () => {
      console.log('ICE connection:', id, peer.iceConnectionState)
    }

    updateRemote(id, { name: name || 'Participant' })
    return peer
  }, [sendSignal, updateRemote, removePeer, getVideoSender])

  const createOffer = useCallback(async (userId, name) => {
    const peer = createPeer(userId, name)
    if (!peer || peer.signalingState !== 'stable') return

    try {
      const offer = await peer.createOffer()
      await peer.setLocalDescription(offer)

      sendSignal({
        type: 'offer',
        targetId: String(userId),
        offer: peer.localDescription
      })
    } catch (error) {
      console.error('Create offer error:', error)
    }
  }, [createPeer, sendSignal])

  const handleSignal = useCallback(async message => {
    const senderId = message.senderId
    const senderKey = senderId ? String(senderId) : null

    if (message.type === 'meeting-ended') {
      onMeetingEndedRef.current?.()
      return
    }

    if (message.type === 'screen-share-permission') {
      if (
        message.targetId &&
        String(message.targetId) !== String(userIdRef.current)
      ) {
        if (isHostRef.current && message.granted !== undefined) {
          setScreenSharePermissions(previous => ({
            ...previous,
            [String(message.targetId)]: Boolean(message.granted)
          }))
        }
        return
      }

      const granted = Boolean(message.granted)
      canScreenShareRef.current = isHostRef.current || granted
      setCanScreenShare(canScreenShareRef.current)

      if (!granted && !isHostRef.current) {
        stopScreenShareRef.current?.()
      }
      return
    }

    if (message.type === 'screen-share-revoked') {
      if (
        message.targetId &&
        String(message.targetId) !== String(userIdRef.current)
      ) return

      if (!isHostRef.current) {
        canScreenShareRef.current = false
        setCanScreenShare(false)
        stopScreenShareRef.current?.()
      }
      return
    }

    if (message.type === 'participants' || message.type === 'participant-list') {
      for (const participant of message.participants || []) {
        const id = participant.userId || participant.id
        if (!id || String(id) === String(userIdRef.current)) continue

        updateRemote(id, { name: participant.name || 'Participant' })

        if (String(userIdRef.current).localeCompare(String(id)) < 0) {
          await createOffer(id, participant.name)
        } else {
          createPeer(id, participant.name)
        }
      }
      return
    }

    if (!senderKey || senderKey === String(userIdRef.current)) return

    if (message.type === 'participant-joined') {
      updateRemote(senderKey, { name: message.name || 'Participant' })

      if (String(userIdRef.current).localeCompare(senderKey) < 0) {
        await createOffer(senderKey, message.name)
      } else {
        createPeer(senderKey, message.name)
      }
      return
    }

    if (message.type === 'participant-left') {
      removePeer(senderKey)
      return
    }

    if (
      message.targetId &&
      String(message.targetId) !== String(userIdRef.current)
    ) return

    if (message.type === 'offer') {
      const peer = createPeer(senderKey, message.name)
      if (!peer || !message.offer) return

      try {
        if (peer.signalingState !== 'stable') {
          await peer.setLocalDescription({ type: 'rollback' })
        }

        await peer.setRemoteDescription(new RTCSessionDescription(message.offer))
        await addPendingCandidates(senderKey, peer)

        const answer = await peer.createAnswer()
        await peer.setLocalDescription(answer)

        sendSignal({
          type: 'answer',
          targetId: senderKey,
          answer: peer.localDescription
        })
      } catch (error) {
        console.error('Handle offer error:', error)
      }
      return
    }

    if (message.type === 'answer') {
      const peer = peersRef.current.get(senderKey)
      if (!peer || !message.answer) return

      try {
        await peer.setRemoteDescription(new RTCSessionDescription(message.answer))
        await addPendingCandidates(senderKey, peer)
      } catch (error) {
        console.error('Handle answer error:', error)
      }
      return
    }

    if (message.type === 'ice-candidate') {
      if (!message.candidate) return

      const peer = peersRef.current.get(senderKey)

      if (!peer || !peer.remoteDescription) {
        const pending = pendingCandidatesRef.current.get(senderKey) || []
        pending.push(message.candidate)
        pendingCandidatesRef.current.set(senderKey, pending)
        return
      }

      try {
        await peer.addIceCandidate(new RTCIceCandidate(message.candidate))
      } catch (error) {
        console.error('Add ICE candidate error:', error)
      }
      return
    }

    if (message.type === 'screen-share-state') {
      updateRemote(senderKey, {
        isScreenSharing: Boolean(message.isScreenSharing)
      })
      return
    }

    if (message.type === 'participant-media') {
      updateRemote(senderKey, {
        audioEnabled: message.audioEnabled ?? true,
        videoEnabled: message.videoEnabled ?? true
      })
    }
  }, [
    createPeer,
    createOffer,
    removePeer,
    sendSignal,
    updateRemote,
    addPendingCandidates
  ])

  useEffect(() => {
    if (!enabled || !roomId || !user?.id || !getToken) return

    let cancelled = false
    let socket = null
    mediaUsersRef.current += 1

    const startMeeting = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera and microphone are not supported')
        }

        const stream = await acquireLocalMedia()
        if (cancelled) return

        localStreamRef.current = stream
        setLocalStream(stream)

        const hasAudio = stream.getAudioTracks().length > 0
        const hasVideo = stream.getVideoTracks().length > 0

        audioEnabledRef.current = hasAudio
        videoEnabledRef.current = hasVideo
        setAudioEnabled(hasAudio)
        setVideoEnabled(hasVideo)
        setMediaError(hasVideo ? '' : 'Camera unavailable. You can try turning it on again.')

        const token = await getToken()
        if (!token) throw new Error('Authentication token unavailable')
        if (cancelled) return

        socket = new WebSocket(`${WS_URL}?token=${encodeURIComponent(token)}`)
        socketRef.current = socket

        socket.onopen = () => {
          if (cancelled) {
            socket.close()
            return
          }

          socket.send(JSON.stringify({
            type: 'join',
            meetingId: roomId,
            name: user.fullName || user.firstName || 'Participant'
          }))
        }

        socket.onmessage = event => {
          if (cancelled) return

          try {
            const message = JSON.parse(event.data)

            if (message.type === 'error') {
              console.error('WebSocket error:', message.message)
              return
            }

            handleSignal(message)
          } catch (error) {
            console.error('Signaling message error:', error)
          }
        }

        socket.onerror = error => console.error('WebSocket error:', error)

        socket.onclose = event => {
          if (!cancelled) {
            console.error('WebSocket disconnected:', event.code, event.reason)
          }
        }
      } catch (error) {
        console.error('Meeting startup error:', error)
        if (!cancelled) setMediaError(error.message || 'Unable to start meeting')
      }
    }

    startMeeting()

    return () => {
      cancelled = true
      mediaUsersRef.current = Math.max(0, mediaUsersRef.current - 1)

      if (mediaUsersRef.current === 0) {
        const mediaStream = mediaStreamRef.current

        if (mediaStream) {
          mediaStream.getTracks().forEach(track => track.stop())
          mediaStreamRef.current = null
        }

        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach(track => track.stop())
          localStreamRef.current = null
        }
      }

      const activeSocket = socketRef.current

      if (activeSocket) {
        activeSocket.onopen = null
        activeSocket.onmessage = null
        activeSocket.onerror = null
        activeSocket.onclose = null

        if (activeSocket.readyState === WebSocket.OPEN) {
          activeSocket.send(JSON.stringify({ type: 'leave', meetingId: roomId }))
        }

        if (
          activeSocket.readyState === WebSocket.OPEN ||
          activeSocket.readyState === WebSocket.CONNECTING
        ) {
          activeSocket.close()
        }

        socketRef.current = null
      }

      peersRef.current.forEach(peer => peer.close())
      peersRef.current.clear()
      remoteStreamsRef.current.clear()
      pendingCandidatesRef.current.clear()

      screenStreamRef.current?.getTracks().forEach(track => track.stop())
      screenStreamRef.current = null
      screenSharingRef.current = false
      screenStartRef.current = false
      cameraStartRef.current = false
      canScreenShareRef.current = Boolean(isHostRef.current)

      setLocalStream(null)
      setScreenStream(null)
      setRemoteUsers([])
      setIsScreenSharing(false)
      setCanScreenShare(Boolean(isHostRef.current))
      setScreenSharePermissions({})
    }
  }, [
    enabled,
    roomId,
    user?.id,
    user?.fullName,
    user?.firstName,
    getToken,
    handleSignal,
    acquireLocalMedia
  ])

  const toggleAudio = useCallback(() => {
    const tracks = localStreamRef.current?.getAudioTracks() || []

    if (!tracks.length) {
      setMediaError('Microphone is not available')
      return
    }

    const next = !audioEnabledRef.current
    tracks.forEach(track => { track.enabled = next })
    audioEnabledRef.current = next
    setAudioEnabled(next)
    setMediaError('')

    sendSignal({
      type: 'participant-media',
      audioEnabled: next,
      videoEnabled: videoEnabledRef.current,
      isScreenSharing: screenSharingRef.current
    })
  }, [sendSignal])

  const toggleVideo = useCallback(async () => {
    if (cameraStartRef.current) return

    const currentTracks = localStreamRef.current?.getVideoTracks() || []
    const activeTrack = currentTracks.find(track => track.readyState === 'live')

    if (activeTrack && videoEnabledRef.current) {
      currentTracks.forEach(track => { track.enabled = false })
      videoEnabledRef.current = false
      setVideoEnabled(false)
      setMediaError('')

      sendSignal({
        type: 'participant-media',
        audioEnabled: audioEnabledRef.current,
        videoEnabled: false,
        isScreenSharing: screenSharingRef.current
      })
      return
    }

    cameraStartRef.current = true

    try {
      setMediaError('')
      let cameraTrack = activeTrack

      if (!cameraTrack) {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera is not supported by this browser')
        }

        const cameraStream = await navigator.mediaDevices.getUserMedia({
          video: VIDEO_CONSTRAINTS,
          audio: false
        })

        cameraTrack = cameraStream.getVideoTracks()[0]

        if (!cameraTrack) {
          cameraStream.getTracks().forEach(track => track.stop())
          throw new Error('Camera could not be started')
        }

        const oldStream = localStreamRef.current
        const combinedStream = new MediaStream([
          ...(oldStream?.getTracks() || []).filter(track => track.kind !== 'video'),
          cameraTrack
        ])

        localStreamRef.current = combinedStream
        mediaStreamRef.current = combinedStream
        setLocalStream(combinedStream)
        oldStream?.getVideoTracks().forEach(track => track.stop())
      }

      cameraTrack.enabled = true

      const replacements = []
      peersRef.current.forEach(peer => {
        if (peer.connectionState === 'closed') return

        const sender = getVideoSender(peer)
        if (sender) replacements.push(sender.replaceTrack(cameraTrack))
      })

      await Promise.all(replacements)
      videoEnabledRef.current = true
      setVideoEnabled(true)

      sendSignal({
        type: 'participant-media',
        audioEnabled: audioEnabledRef.current,
        videoEnabled: true,
        isScreenSharing: screenSharingRef.current
      })
    } catch (error) {
      console.error('Camera start error:', error)

      let message = error.message || 'Unable to start camera'

      if (error.name === 'NotReadableError') {
        message = 'Camera is being used by another app. Close other apps using the camera and try again.'
      } else if (error.name === 'NotAllowedError') {
        message = 'Camera permission is blocked. Allow camera access in your browser settings.'
      } else if (error.name === 'NotFoundError') {
        message = 'No camera was found on this device.'
      }

      setMediaError(message)
      videoEnabledRef.current = false
      setVideoEnabled(false)
    } finally {
      cameraStartRef.current = false
    }
  }, [sendSignal, getVideoSender])

  const stopScreenShare = useCallback(async () => {
    const displayStream = screenStreamRef.current
    if (!screenSharingRef.current && !displayStream) return

    const cameraTrack = localStreamRef.current?.getVideoTracks().find(
      track => track.readyState === 'live'
    ) || null

    const restoreTasks = []

    peersRef.current.forEach(peer => {
      const sender = getVideoSender(peer)

      if (sender) {
        restoreTasks.push(
          sender.replaceTrack(cameraTrack).catch(error => {
            console.error('Camera restore error:', error)
          })
        )
      }
    })

    await Promise.all(restoreTasks)

    if (cameraTrack) cameraTrack.enabled = videoEnabledRef.current

    displayStream?.getTracks().forEach(track => {
      track.onended = null
      track.stop()
    })

    screenStreamRef.current = null
    screenSharingRef.current = false
    setScreenStream(null)
    setIsScreenSharing(false)

    sendSignal({ type: 'screen-share-state', isScreenSharing: false })
    sendSignal({
      type: 'participant-media',
      audioEnabled: audioEnabledRef.current,
      videoEnabled: videoEnabledRef.current
    })
  }, [sendSignal, getVideoSender])

  useEffect(() => {
    stopScreenShareRef.current = stopScreenShare
  }, [stopScreenShare])

  const grantScreenShare = useCallback((targetId, granted = true) => {
    if (!isHostRef.current || !targetId) return false

    const id = String(targetId)
    const success = sendSignal({
      type: 'screen-share-permission',
      targetId: id,
      granted: Boolean(granted)
    })

    if (success) {
      setScreenSharePermissions(previous => ({
        ...previous,
        [id]: Boolean(granted)
      }))
    }

    return success
  }, [sendSignal])

  const startScreenShare = useCallback(async () => {
    if (screenStartRef.current || screenSharingRef.current) return false

    if (!isHostRef.current && !canScreenShareRef.current) {
      setMediaError('Ask the host to allow screen sharing first')
      return false
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setMediaError('Screen sharing is not supported by this browser')
      return false
    }

    screenStartRef.current = true
    let displayStream = null

    try {
      setMediaError('')

      displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: { ideal: 20, max: 30 },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      })

      const screenTrack = displayStream.getVideoTracks()[0]
      if (!screenTrack) throw new Error('Screen video track unavailable')

      screenStreamRef.current = displayStream
      setScreenStream(displayStream)

      const replacements = []

      for (const [peerId, peer] of peersRef.current.entries()) {
        if (peer.connectionState === 'closed') continue

        let sender = getVideoSender(peer)

        if (!sender) {
          sender = peer.addTransceiver('video', { direction: 'sendrecv' }).sender
        }

        replacements.push(
          sender.replaceTrack(screenTrack).catch(error => {
            console.error('Screen replacement failed:', peerId, error)
            throw error
          })
        )
      }

      await Promise.all(replacements)

      screenSharingRef.current = true
      setIsScreenSharing(true)

      sendSignal({ type: 'screen-share-state', isScreenSharing: true })
      sendSignal({
        type: 'participant-media',
        audioEnabled: audioEnabledRef.current,
        videoEnabled: videoEnabledRef.current
      })

      screenTrack.onended = () => stopScreenShare()
      return true
    } catch (error) {
      console.error('Screen sharing error:', error)
      displayStream?.getTracks().forEach(track => track.stop())
      screenStreamRef.current = null
      screenSharingRef.current = false
      setScreenStream(null)
      setIsScreenSharing(false)

      if (error.name === 'NotAllowedError') {
        setMediaError('Screen sharing cancelled. Select a screen and click Share.')
      } else {
        setMediaError(error.message || 'Unable to start screen sharing')
      }

      return false
    } finally {
      screenStartRef.current = false
    }
  }, [sendSignal, stopScreenShare, getVideoSender])

  return {
    localStream,
    screenStream,
    remoteUsers,
    audioEnabled,
    videoEnabled,
    isScreenSharing,
    canScreenShare,
    screenSharePermissions,
    grantScreenShare,
    mediaError,
    startScreenShare,
    stopScreenShare,
    toggleAudio,
    toggleVideo
  }
}

export default useWebRTC