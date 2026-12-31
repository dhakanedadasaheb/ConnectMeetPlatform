import { useAuth, useUser } from '@clerk/react'
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Hand,
  Info,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  MonitorOff,
  MonitorUp,
  MoreVertical,
  PhoneOff,
  Presentation,
  Radio,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  Video,
  VideoOff,
  X
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import toast from 'react-hot-toast'
import { useNavigate, useParams } from 'react-router-dom'

import { useChat } from '../hooks/useChat'
import useMeetingCollaboration from '../hooks/useMeetingCollaboration'
import useWebRTC from '../hooks/useWebRTC'

import DeveloperCollaboration from '../components/meetings/DeveloperCollaboration'
import LivePresentation from '../components/meetings/LivePresentation'
import LiveTranscription from '../components/meetings/LiveTranscription'
import MeetingAssistant from '../components/meetings/MeetingAssistant'
import MeetingInteractions from '../components/meetings/MeetingInteractions'
import MeetingNotes from '../components/meetings/MeetingNotes'
import MeetingRecording from '../components/meetings/MeetingRecording'
import MeetingSettings from '../components/meetings/MeetingSettings'
import MeetingSummary from '../components/meetings/MeetingSummary'
import VideoGrid from '../components/meetings/VideoGrid'
import Whiteboard from '../components/meetings/Whiteboard'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const LOCAL_ONLY_TOOLS = new Set([
  'assistant',
  'summary',
  'transcription',
  'interactions',
  'recording',
  'settings'
])

const HOST_SHARED_TOOLS = new Set([
  'presentation',
  'whiteboard',
  'developer'
])

const TOOL_SWITCHER_ITEMS = [
  { id: 'presentation', label: 'Slides', icon: Presentation, hostGated: true },
  { id: 'whiteboard', label: 'Whiteboard', icon: SlidersHorizontal, hostGated: true },
  { id: 'developer', label: 'Code', icon: Code2, hostGated: true },
  { id: 'notes', label: 'Notes', icon: FileText, hostGated: false },
  { id: 'assistant', label: 'AI', icon: Sparkles, hostGated: false },
  { id: 'summary', label: 'Summary', icon: FileText, hostGated: false },
  { id: 'transcription', label: 'Captions', icon: Radio, hostGated: false },
  { id: 'interactions', label: 'Polls', icon: Hand, hostGated: false },
  { id: 'recording', label: 'Record', icon: Radio, hostGated: false },
  { id: 'settings', label: 'Settings', icon: Settings, hostGated: false }
]

const formatDuration = seconds => {
  const hrs = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60

  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

const getReactionKey = (reaction, index) =>
  reaction.id ||
  reaction.eventId ||
  reaction.timestamp ||
  `${reaction.userId || reaction.name || 'reaction'}-${reaction.emoji}-${index}`

const MeetingRoom = () => {
  const { meetingId } = useParams()
  const navigate = useNavigate()
  const { user } = useUser()
  const { getToken } = useAuth()

  const [meeting, setMeeting] = useState(null)
  const [joined, setJoined] = useState(false)
  const [loading, setLoading] = useState(true)
  const [meetingEnded, setMeetingEnded] = useState(false)
  const [accessRequired, setAccessRequired] = useState(false)
  const [accessStatus, setAccessStatus] = useState('')
  const [accessMessage, setAccessMessage] = useState('')
  const [requestingAccess, setRequestingAccess] = useState(false)
  const [checkingAccess, setCheckingAccess] = useState(false)
  const [participantsOpen, setParticipantsOpen] = useState(false)
  const [showFilmstrip, setShowFilmstrip] = useState(false)
  const [inviteCardDismissed, setInviteCardDismissed] = useState(false)
  const [activePanel, setActivePanel] = useState(null)
  const [copied, setCopied] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [leaveMenuOpen, setLeaveMenuOpen] = useState(false)
  const [visibleReactions, setVisibleReactions] = useState([])

  const copiedTimerRef = useRef(null)
  const leavingRef = useRef(false)
  const joinedOnceRef = useRef(false)
  const chatBottomRef = useRef(null)
  const dismissedToolRef = useRef(null)
  const recordingRef = useRef(null)
  const activePanelRef = useRef(activePanel)
  const reactionTimersRef = useRef(new Map())
  const getTokenRef = useRef(getToken)
  const navigateRef = useRef(navigate)

  activePanelRef.current = activePanel
  getTokenRef.current = getToken
  navigateRef.current = navigate

  const userData = useMemo(
    () => ({
      id: user?.id,
      name: user?.fullName || user?.username || user?.firstName || 'Participant',
      fullName: user?.fullName,
      firstName: user?.firstName,
      image: user?.imageUrl
    }),
    [
      user?.id,
      user?.fullName,
      user?.username,
      user?.firstName,
      user?.imageUrl
    ]
  )

  const userNameRef = useRef(userData.name)
  userNameRef.current = userData.name

  const stopRecordingBeforeExit = useCallback(async () => {
    try {
      await recordingRef.current?.stopAndUpload()
    } catch (error) {
      console.error('Recording upload failed:', error)
      toast.error('Recording could not be uploaded')
    }
  }, [])

  const handleMeetingEnded = useCallback(async () => {
    if (leavingRef.current) return
    leavingRef.current = true
    await stopRecordingBeforeExit()
    setMeetingEnded(true)
    toast('The meeting has ended')
    navigateRef.current('/dashboard')
  }, [stopRecordingBeforeExit])

  const {
    messages = [],
    sendMessage,
    unreadCount = 0,
    isChatOpen,
    toggleChat
  } = useChat(meetingId, userData, getToken)

  const isHost =
    String(meeting?.hostId || '') === String(user?.id || '') ||
    String(meeting?.host?.id || '') === String(user?.id || '')

  const {
    localStream,
    screenStream,
    remoteUsers = [],
    audioEnabled,
    videoEnabled,
    isScreenSharing,
    canScreenShare,
    screenSharePermissions = {},
    grantScreenShare,
    mediaError,
    toggleAudio,
    toggleVideo,
    startScreenShare,
    stopScreenShare
  } = useWebRTC(
    meetingId,
    userData,
    getToken,
    handleMeetingEnded,
    joined && !meetingEnded,
    isHost
  )

  const hasGrantedAccess = Boolean(user?.id && screenSharePermissions[user.id])
  const canUseSharedTools = Boolean(isHost || canScreenShare || hasGrantedAccess)

  const canOpenTool = useCallback(tool => {
    if (!tool) return true
    if (LOCAL_ONLY_TOOLS.has(tool) || tool === 'notes') return true
    if (HOST_SHARED_TOOLS.has(tool)) return canUseSharedTools
    return canUseSharedTools
  }, [canUseSharedTools])

  const {
    connected: collaborationConnected,
    activeTool,
    whiteboardEvents = [],
    sharedNotes,
    sharedCode,
    sharedLanguage,
    sharedPresentation,
    selectTool,
    drawOnWhiteboard,
    clearWhiteboard,
    updateSharedNotes,
    updateSharedCode,
    updateSharedLanguage,
    startPresentation,
    updatePresentationScroll,
    addPresentationStroke,
    undoPresentationStroke,
    clearPresentationStrokes,
    closeSharedPresentation,
    raisedHands = [],
    recentReactions = [],
    sharedPoll = null,
    sendReaction,
    updateHand,
    updatePoll
  } = useMeetingCollaboration(
    meetingId,
    getToken,
    joined && !meetingEnded,
    canUseSharedTools
  )

  const joinApprovedMeeting = useCallback(async token => {
    const response = await fetch(
      `${API_URL}/meetings/${encodeURIComponent(meetingId)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    if (response.status === 403) {
      setAccessRequired(true)
      setAccessMessage('')
      return false
    }

    const meetingData = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(
        meetingData.message ||
        meetingData.error ||
        'Meeting not found or access denied'
      )
    }

    setMeeting(meetingData.meeting || meetingData)

    const joinResponse = await fetch(
      `${API_URL}/meetings/${encodeURIComponent(meetingId)}/participants/join`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name: userNameRef.current })
      }
    )

    const joinData = await joinResponse.json().catch(() => ({}))

    if (!joinResponse.ok) {
      if (joinResponse.status === 403) {
        setAccessRequired(true)
        setAccessMessage(
          joinData.message || 'Your organization membership is not approved yet.'
        )
        return false
      }

      throw new Error(joinData.message || 'Unable to join meeting')
    }

    setAccessRequired(false)
    setAccessStatus('APPROVED')
    setAccessMessage('')
    setJoined(true)
    return true
  }, [meetingId])

  useEffect(() => {
    if (!user?.id || !meetingId || joinedOnceRef.current) return

    let cancelled = false
    joinedOnceRef.current = true

    const initializeMeeting = async () => {
      try {
        const token = await getTokenRef.current()
        if (!token) throw new Error('Authentication token not available')

        const success = await joinApprovedMeeting(token)
        if (cancelled) return

        if (!success) setAccessRequired(true)
      } catch (error) {
        if (!cancelled) {
          joinedOnceRef.current = false
          toast.error(error.message || 'Unable to join meeting')
          navigateRef.current('/dashboard')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    initializeMeeting()

    return () => {
      cancelled = true
    }
  }, [meetingId, user?.id, joinApprovedMeeting])

  const requestMeetingAccess = useCallback(async () => {
    if (requestingAccess) return

    try {
      setRequestingAccess(true)
      setAccessMessage('')

      const token = await getTokenRef.current()
      if (!token) throw new Error('Authentication token not available')

      const response = await fetch(
        `${API_URL}/organization-members/meeting/${encodeURIComponent(meetingId)}/request-access`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      )

      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Unable to submit access request')
      }

      const status = String(
        data.status || data.membership?.status || ''
      ).toUpperCase()

      setAccessStatus(status)
      setAccessMessage(data.message || '')

      if (status === 'APPROVED') {
        const success = await joinApprovedMeeting(token)
        if (success) toast.success('Access approved. Joining meeting...')
        return
      }

      toast.success('Access request submitted. Wait for admin approval.')
    } catch (error) {
      setAccessMessage(error.message || 'Unable to submit access request')
      toast.error(error.message || 'Unable to submit access request')
    } finally {
      setRequestingAccess(false)
    }
  }, [meetingId, requestingAccess, joinApprovedMeeting])

  const checkMeetingAccess = useCallback(async () => {
    if (checkingAccess) return

    try {
      setCheckingAccess(true)
      setAccessMessage('Checking your organization membership...')

      const token = await getTokenRef.current()
      if (!token) throw new Error('Authentication token not available')

      const success = await joinApprovedMeeting(token)

      if (success) {
        toast.success('Access approved. Joining meeting...')
      } else {
        setAccessMessage(
          'Your request is still pending. Ask your organization admin to approve it.'
        )
      }
    } catch (error) {
      setAccessMessage(error.message || 'Unable to check access')
      toast.error(error.message || 'Unable to check access')
    } finally {
      setCheckingAccess(false)
    }
  }, [checkingAccess, joinApprovedMeeting])

  useEffect(() => {
    if (!recentReactions.length) return

    const latest = recentReactions.slice(-5)

    setVisibleReactions(previous => {
      const merged = [...previous]

      latest.forEach((reaction, index) => {
        const reactionId = getReactionKey(reaction, index)

        if (!merged.some(item => item.id === reactionId)) {
          merged.push({ ...reaction, id: reactionId })
        }
      })

      return merged.slice(-5)
    })

    latest.forEach((reaction, index) => {
      const reactionId = getReactionKey(reaction, index)
      if (reactionTimersRef.current.has(reactionId)) return

      const timer = setTimeout(() => {
        setVisibleReactions(previous =>
          previous.filter(item => item.id !== reactionId)
        )
        reactionTimersRef.current.delete(reactionId)
      }, 5000)

      reactionTimersRef.current.set(reactionId, timer)
    })
  }, [recentReactions])

  useEffect(() => {
    return () => {
      reactionTimersRef.current.forEach(timer => clearTimeout(timer))
      reactionTimersRef.current.clear()

      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!joined || meetingEnded) return undefined

    const timer = setInterval(() => {
      setElapsedSeconds(previous => previous + 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [joined, meetingEnded])

  useEffect(() => {
    if (isChatOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isChatOpen])

  useEffect(() => {
    const currentPanel = activePanelRef.current

    if (LOCAL_ONLY_TOOLS.has(currentPanel)) return

    if (!activeTool) {
      if (
        currentPanel === 'presentation' &&
        dismissedToolRef.current === 'presentation'
      ) return

      activePanelRef.current = null
      setActivePanel(null)
      dismissedToolRef.current = null
      return
    }

    if (
      dismissedToolRef.current === 'all' ||
      dismissedToolRef.current === activeTool
    ) return

    if (
      activeTool === 'presentation' &&
      dismissedToolRef.current === 'presentation'
    ) return

    if (
      !isHost &&
      HOST_SHARED_TOOLS.has(activeTool) &&
      !canUseSharedTools
    ) return

    activePanelRef.current = activeTool
    setActivePanel(activeTool)
  }, [activeTool, isHost, canUseSharedTools])

  useEffect(() => {
    if (canUseSharedTools) return

    const currentPanel = activePanelRef.current

    if (currentPanel && HOST_SHARED_TOOLS.has(currentPanel)) {
      dismissedToolRef.current = currentPanel
      activePanelRef.current = null
      setActivePanel(null)
    }
  }, [canUseSharedTools])

  const leaveMeeting = useCallback(async () => {
    if (leavingRef.current) return

    leavingRef.current = true
    setLeaveMenuOpen(false)

    try {
      if (isHost) await stopRecordingBeforeExit()

      const token = await getTokenRef.current()

      if (token && joined) {
        await fetch(
          `${API_URL}/meetings/${encodeURIComponent(meetingId)}/participants/leave`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
          }
        )
      }
    } finally {
      setJoined(false)
      navigateRef.current('/dashboard')
    }
  }, [joined, meetingId, isHost, stopRecordingBeforeExit])

  const endMeeting = useCallback(async () => {
    if (!isHost || leavingRef.current) return

    leavingRef.current = true
    setLeaveMenuOpen(false)

    try {
      await stopRecordingBeforeExit()

      const token = await getTokenRef.current()
      const response = await fetch(
        `${API_URL}/meetings/${encodeURIComponent(meetingId)}/end`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.message || 'Unable to end meeting')
      }

      setMeetingEnded(true)
      toast.success('Meeting ended')
      navigateRef.current('/dashboard')
    } catch (error) {
      leavingRef.current = false
      toast.error(error.message || 'Unable to end meeting')
    }
  }, [isHost, meetingId, stopRecordingBeforeExit])

  const copyMeetingLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      toast.success('Joining info copied to clipboard')

      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current)

      copiedTimerRef.current = setTimeout(() => setCopied(false), 2500)
    } catch {
      toast.error('Unable to copy meeting link')
    }
  }

  const handleToggleChat = useCallback(() => {
    setLeaveMenuOpen(false)

    if (!isChatOpen) setParticipantsOpen(false)
    toggleChat?.()
  }, [isChatOpen, toggleChat])

  const handleToggleParticipants = useCallback(() => {
    setLeaveMenuOpen(false)

    setParticipantsOpen(previous => {
      const next = !previous
      if (next && isChatOpen) toggleChat?.()
      return next
    })
  }, [isChatOpen, toggleChat])

  const handleToolSelect = useCallback((tool, options = {}) => {
    const currentTool = activePanelRef.current
    setLeaveMenuOpen(false)

    if (!tool || tool === currentTool) {
      if (currentTool === 'presentation' && !isHost) {
        dismissedToolRef.current = 'presentation'
        activePanelRef.current = null
        setActivePanel(null)
        return
      }

      const currentIsShared =
        Boolean(currentTool) && !LOCAL_ONLY_TOOLS.has(currentTool)

      if (isHost && currentIsShared) selectTool?.(null)

      dismissedToolRef.current = tool || currentTool || 'all'
      activePanelRef.current = null
      setActivePanel(null)
      return
    }

    if (!canOpenTool(tool)) {
      toast.error('Host-only tool. Ask the host to grant you access.')
      return
    }

    const isLocalOnly =
      options.localOnly !== undefined
        ? options.localOnly
        : LOCAL_ONLY_TOOLS.has(tool)

    if (currentTool === 'presentation' && !isHost) {
      dismissedToolRef.current = 'presentation'
    } else if (!isLocalOnly) {
      dismissedToolRef.current = null
    }

    if (isHost && !isLocalOnly) selectTool?.(tool)

    activePanelRef.current = tool
    setActivePanel(tool)
  }, [canOpenTool, isHost, selectTool])

  const dismissLocalTool = useCallback(() => {
    const currentTool = activePanelRef.current
    if (!LOCAL_ONLY_TOOLS.has(currentTool)) return

    const sharedTool =
      activeTool && !LOCAL_ONLY_TOOLS.has(activeTool)
        ? activeTool
        : null

    dismissedToolRef.current = sharedTool ? null : 'all'
    activePanelRef.current = sharedTool
    setActivePanel(sharedTool)
  }, [activeTool])

  const closeToolForAll = useCallback(() => {
    if (!isHost) {
      const currentTool = activePanelRef.current

      if (currentTool === 'presentation') {
        dismissedToolRef.current = 'presentation'
      } else if (LOCAL_ONLY_TOOLS.has(currentTool)) {
        dismissLocalTool()
        return
      } else {
        dismissedToolRef.current = currentTool || 'all'
      }

      activePanelRef.current = null
      setActivePanel(null)
      return
    }

    selectTool?.(null)
    dismissedToolRef.current = 'all'
    activePanelRef.current = null
    setActivePanel(null)
  }, [isHost, selectTool, dismissLocalTool])

  const handlePresentationClose = useCallback(() => {
    if (!isHost) {
      dismissedToolRef.current = 'presentation'
      activePanelRef.current = null
      setActivePanel(null)
      return
    }

    if (sharedPresentation) closeSharedPresentation?.()
    closeToolForAll()
  }, [isHost, sharedPresentation, closeSharedPresentation, closeToolForAll])

  const handleClearWhiteboard = useCallback(() => {
    if (!canUseSharedTools) {
      toast.error('Host-only action. Ask the host for access.')
      return
    }

    if (!clearWhiteboard?.()) toast.error('Unable to clear whiteboard')
  }, [canUseSharedTools, clearWhiteboard])

  const handleSendMessage = async event => {
    event.preventDefault()

    const input = event.currentTarget.elements.message
    const text = input?.value?.trim()

    if (!text) return

    try {
      await sendMessage(text)
      input.value = ''
    } catch {
      toast.error('Unable to send message')
    }
  }

  const handleSettingsSave = settings => {
    setMeeting(previous => ({ ...previous, settings }))
    toast.success('Meeting settings saved')
  }

  const screenSharingParticipants = useMemo(
    () => remoteUsers.filter(participant => Boolean(participant.isScreenSharing)),
    [remoteUsers]
  )

  const handleScreenSharePermission = useCallback(participantId => {
    if (!isHost || !participantId) return

    const nextPermission = !Boolean(screenSharePermissions[participantId])

    if (!grantScreenShare?.(participantId, nextPermission)) {
      toast.error('Unable to update participant permission')
      return
    }

    toast.success(
      nextPermission
        ? 'Screen sharing and host tools allowed'
        : 'Screen sharing and host tools permission revoked'
    )
  }, [isHost, screenSharePermissions, grantScreenShare])

  const handleToggleScreenShare = useCallback(() => {
    if (isScreenSharing) return stopScreenShare?.()

    if (!canUseSharedTools) {
      toast.error('Ask the host to allow screen sharing')
      return
    }

    startScreenShare?.()
  }, [isScreenSharing, canUseSharedTools, startScreenShare, stopScreenShare])

  if (loading) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center bg-[#131314] text-[#e8eaed]">
        <div className="h-11 w-11 animate-spin rounded-full border-[3px] border-[#282a2c] border-t-[#8ab4f8]" />
        <p className="mt-3 text-sm">Getting ready...</p>
      </div>
    )
  }

  if (accessRequired && !joined) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#131314] px-5 py-10 text-[#e8eaed]">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#1e1f22] p-7 text-center shadow-2xl sm:p-9">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#8ab4f8]/10 text-[#8ab4f8]">
            {accessStatus === 'PENDING' ? <Clock3Icon /> : <ShieldCheck size={31} />}
          </div>

          <h1 className="mt-5 text-2xl font-semibold">
            {accessStatus === 'PENDING' ? 'Request Pending' : 'Organization Access Required'}
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#bdc1c6]">
            {accessStatus === 'PENDING'
              ? 'Your access request has been submitted. You can join this meeting after the organization admin approves your membership.'
              : 'This meeting is restricted to approved organization members. Submit an access request to the organization admin.'}
          </p>

          {accessMessage && (
            <div className="mt-4 rounded-xl border border-white/10 bg-[#131314] px-4 py-3 text-left text-xs leading-5 text-[#bdc1c6]">
              {accessMessage}
            </div>
          )}

          {accessStatus !== 'PENDING' && (
            <button
              type="button"
              onClick={requestMeetingAccess}
              disabled={requestingAccess}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#8ab4f8] px-5 py-3 text-sm font-semibold text-[#131314] transition hover:bg-[#aecbfa] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {requestingAccess
                ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#131314]/30 border-t-[#131314]" />
                : <ShieldCheck size={17} />}
              {requestingAccess ? 'Submitting Request...' : 'Request Access'}
            </button>
          )}

          <button
            type="button"
            onClick={checkMeetingAccess}
            disabled={checkingAccess}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-medium text-[#e8eaed] transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {checkingAccess
              ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              : <Check size={17} />}
            {checkingAccess ? 'Checking Access...' : 'Check Access & Join'}
          </button>

          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="mt-5 text-sm text-[#9aa0a6] transition hover:text-white"
          >
            Return to Dashboard
          </button>

          <p className="mt-6 border-t border-white/10 pt-4 text-xs text-[#70757a]">
            Meeting ID: {meetingId}
          </p>
        </div>
      </div>
    )
  }

  if (meetingEnded) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center bg-[#131314] text-[#e8eaed]">
        <h2 className="text-xl">You left the meeting</h2>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="mt-4 rounded-full bg-[#8ab4f8] px-5 py-2 text-sm font-medium text-[#131314]"
        >
          Return to home screen
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-dvh w-full select-none flex-col overflow-hidden bg-[#131314] text-[#e8eaed]">
      <header className="flex h-11 shrink-0 items-center justify-between border-b border-white/10 px-3">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={leaveMeeting}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#9aa0a6] hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft size={17} />
          </button>

          <ShieldCheck
            size={14}
            className={collaborationConnected ? 'text-emerald-400' : 'text-amber-400'}
          />

          <h1 className="truncate text-sm font-medium">
            {meeting?.title || 'ConnectMeet Meeting'}
          </h1>

          <span className="hidden rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-[#bdc1c6] sm:inline">
            {isHost ? 'Host' : canUseSharedTools ? 'Co-host access' : 'Participant'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {activePanel && (
            <button
              type="button"
              onClick={() => setShowFilmstrip(previous => !previous)}
              className="flex items-center gap-1 rounded-full border border-white/10 bg-[#1e1f22] px-2.5 py-1 text-xs hover:bg-[#282a2c]"
            >
              {showFilmstrip ? <EyeOff size={13} /> : <Eye size={13} />}
              <span className="hidden sm:inline">
                {showFilmstrip ? 'Hide cams' : 'Show cams'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={copyMeetingLink}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#1e1f22] px-3 py-1 text-xs hover:bg-[#282a2c]"
          >
            {copied
              ? <Check size={13} className="text-emerald-400" />
              : <Copy size={13} className="text-[#8ab4f8]" />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy link'}</span>
          </button>
        </div>
      </header>

      <nav className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-white/10 bg-[#18191c] px-3 py-1.5">
        <button
          type="button"
          onClick={() => handleToolSelect(null)}
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            !activePanel
              ? 'bg-[#8ab4f8] text-[#131314]'
              : 'bg-[#282a2c] text-[#e8eaed] hover:bg-[#36393c]'
          }`}
        >
          Video Grid
        </button>

        {TOOL_SWITCHER_ITEMS.map(item => {
          const Icon = item.icon
          const isActive = activePanel === item.id
          const locked = item.hostGated && !canUseSharedTools

          return (
            <button
              key={item.id}
              type="button"
              disabled={locked}
              onClick={() => handleToolSelect(item.id, {
                localOnly: item.hostGated ? false : LOCAL_ONLY_TOOLS.has(item.id)
              })}
              title={locked ? 'Host only — ask host to grant access' : item.label}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                locked
                  ? 'cursor-not-allowed bg-[#1e1f22] text-[#70757a] opacity-60'
                  : isActive
                    ? 'bg-[#8ab4f8] text-[#131314]'
                    : 'bg-[#282a2c] text-[#e8eaed] hover:bg-[#36393c]'
              }`}
            >
              {locked ? <Lock size={12} /> : <Icon size={13} />}
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <main className="relative flex min-h-0 flex-1 gap-2 overflow-hidden p-2">
        <section className="relative flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-hidden">
          {mediaError && (
            <div className="flex shrink-0 items-center gap-2 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-1 text-xs text-amber-200">
              <Info size={14} className="shrink-0 text-amber-400" />
              <span className="truncate">{mediaError}</span>
            </div>
          )}

          {showFilmstrip && activePanel && (
            remoteUsers.length > 0 || screenSharingParticipants.length > 0
          ) && (
            <div className="h-20 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#1e1f22] p-1">
              <VideoGrid
                remoteUsers={
                  screenSharingParticipants.length
                    ? screenSharingParticipants
                    : remoteUsers
                }
                showLocal={false}
              />
            </div>
          )}

          <div className={`relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#18191c] ${
            activePanel === 'whiteboard' ? 'min-h-[78dvh]' : ''
          }`}>
            {activePanel === 'presentation' ? (
              <LivePresentation
                isHost={isHost}
                sharedPresentation={sharedPresentation}
                startPresentation={startPresentation}
                updatePresentationScroll={updatePresentationScroll}
                addPresentationStroke={addPresentationStroke}
                undoPresentationStroke={undoPresentationStroke}
                clearPresentationStrokes={clearPresentationStrokes}
                onClose={handlePresentationClose}
              />
            ) : activePanel === 'whiteboard' ? (
              <div className="flex h-full min-h-[76dvh] w-full flex-1 flex-col">
                <Whiteboard
                  meetingId={meetingId}
                  whiteboardEvents={whiteboardEvents}
                  onDraw={drawOnWhiteboard}
                  onClear={handleClearWhiteboard}
                  onClose={closeToolForAll}
                  onDismissLocal={dismissLocalTool}
                  isHost={isHost}
                />
              </div>
            ) : activePanel === 'notes' ? (
              <MeetingNotes
                meetingId={meetingId}
                onClose={closeToolForAll}
                onDismissLocal={dismissLocalTool}
                sharedNotes={sharedNotes}
                onUpdateSharedNotes={updateSharedNotes}
                isHost={isHost}
              />
            ) : activePanel === 'assistant' ? (
              <MeetingAssistant meetingId={meetingId} onClose={dismissLocalTool} messages={messages} />
            ) : activePanel === 'summary' ? (
              <MeetingSummary meetingId={meetingId} onClose={dismissLocalTool} messages={messages} />
            ) : activePanel === 'developer' ? (
              <DeveloperCollaboration
                onClose={isHost ? closeToolForAll : dismissLocalTool}
                sharedCode={sharedCode}
                onUpdateCode={updateSharedCode}
                sharedLanguage={sharedLanguage}
                onUpdateLanguage={updateSharedLanguage}
              />
            ) : activePanel === 'transcription' ? (
              <LiveTranscription onClose={dismissLocalTool} />
            ) : activePanel === 'interactions' ? (
              <MeetingInteractions
                onClose={dismissLocalTool}
                onSendReaction={sendReaction}
                onUpdateHand={updateHand}
                sharedHandRaised={raisedHands.some(hand => hand.userId === user?.id)}
                raisedHands={raisedHands}
                recentReactions={recentReactions}
                sharedPoll={sharedPoll}
                onUpdatePoll={updatePoll}
              />
            ) : activePanel === 'recording' ? (
              <div className="flex h-full items-center justify-center text-sm text-[#9aa0a6]">
                Recording controls are available in the recording panel.
              </div>
            ) : activePanel === 'settings' ? (
              <MeetingSettings onClose={dismissLocalTool} onSave={handleSettingsSave} />
            ) : (
              <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden">
                <VideoGrid
                  localStream={localStream}
                  screenStream={screenStream}
                  remoteUsers={remoteUsers}
                  user={userData}
                  audioEnabled={audioEnabled}
                  videoEnabled={videoEnabled}
                  isScreenSharing={isScreenSharing}
                />

                {remoteUsers.length === 0 && !inviteCardDismissed && (
                  <div className="absolute bottom-3 left-3 z-20 w-[min(90vw,320px)] rounded-2xl border border-white/10 bg-[#1e1f22]/95 p-3.5 shadow-xl">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-medium">Your meeting&apos;s ready</h3>
                        <p className="text-xs text-[#9aa0a6]">Share this ID to invite others</p>
                      </div>
                      <button type="button" onClick={() => setInviteCardDismissed(true)}>
                        <X size={15} />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between rounded-xl bg-[#131314] px-2.5 py-1.5 text-xs">
                      <span className="truncate font-mono">{meetingId}</span>
                      <button type="button" onClick={copyMeetingLink} className="text-[#8ab4f8]">
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {visibleReactions.length > 0 && (
              <div className="pointer-events-none absolute right-3 top-3 z-30 flex flex-col gap-1.5">
                {visibleReactions.map(reaction => (
                  <div key={reaction.id} className="flex items-center gap-2 rounded-xl bg-[#202124]/95 px-3 py-1.5 text-xs shadow-lg">
                    <span className="text-lg">{reaction.emoji}</span>
                    <span>{reaction.name || 'Participant'}</span>
                  </div>
                ))}
              </div>
            )}

            {raisedHands.length > 0 && (
              <div className="pointer-events-none absolute bottom-3 right-3 z-30 rounded-xl border border-amber-400/30 bg-[#202124]/95 px-3 py-2 text-xs text-amber-300 shadow-lg">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Hand size={14} />
                  Raised hands ({raisedHands.length})
                </div>
              </div>
            )}

            {sharedPoll && (
              <div className="pointer-events-none absolute bottom-3 left-3 z-30 max-w-[240px] rounded-xl border border-[#8ab4f8]/30 bg-[#202124]/95 px-3 py-2 text-xs shadow-lg">
                <div className="font-semibold text-[#8ab4f8]">Active poll</div>
                <p className="truncate">{sharedPoll.question || sharedPoll.title || 'Poll active'}</p>
              </div>
            )}
          </div>
        </section>

        {isChatOpen && (
          <aside className="flex h-full w-[300px] shrink-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1e1f22] max-lg:absolute max-lg:inset-y-2 max-lg:right-2 max-lg:z-40">
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/10 px-3.5">
              <span className="flex items-center gap-2 text-sm font-medium">
                <MessageSquare size={15} className="text-[#8ab4f8]" />
                In-call messages
              </span>
              <button type="button" onClick={toggleChat}><X size={16} /></button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
              {messages.length === 0 ? (
                <p className="my-auto text-center text-xs text-[#9aa0a6]">No messages yet</p>
              ) : messages.map((msg, idx) => (
                <div key={msg.id || idx} className="rounded-xl bg-[#131314] px-3 py-2 text-xs">
                  <div className="font-medium text-[#8ab4f8]">{msg.senderName || 'Participant'}</div>
                  <p className="mt-0.5 break-words">{msg.text || msg.message}</p>
                </div>
              ))}
              <div ref={chatBottomRef} />
            </div>

            <form onSubmit={handleSendMessage} className="flex shrink-0 gap-2 border-t border-white/10 p-2">
              <input
                name="message"
                placeholder="Send a message..."
                autoComplete="off"
                className="min-w-0 flex-1 rounded-full bg-[#282a2c] px-3 py-1.5 text-xs outline-none"
              />
              <button type="submit" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8ab4f8] text-[#131314]">
                <Send size={14} />
              </button>
            </form>
          </aside>
        )}

        {participantsOpen && (
          <aside className="flex h-full w-[300px] shrink-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1e1f22] max-lg:absolute max-lg:inset-y-2 max-lg:right-2 max-lg:z-40">
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/10 px-3.5">
              <span className="flex items-center gap-2 text-sm font-medium">
                <Users size={15} className="text-[#8ab4f8]" />
                People ({remoteUsers.length + 1})
              </span>
              <button type="button" onClick={() => setParticipantsOpen(false)}><X size={16} /></button>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-3 text-xs">
              <div className="rounded-xl bg-[#131314] px-3 py-2">{userData.name} (You)</div>

              {remoteUsers.map(participant => {
                const participantId = participant.userId || participant.id
                const allowed = Boolean(screenSharePermissions[participantId])

                return (
                  <div key={participantId} className="flex items-center justify-between rounded-xl bg-[#131314] px-3 py-2">
                    <span className="truncate">{participant.name || 'Participant'}</span>
                    {isHost && participantId && (
                      <button
                        type="button"
                        onClick={() => handleScreenSharePermission(participantId)}
                        className="rounded-lg bg-[#8ab4f8]/15 px-2 py-1 text-[11px] text-[#8ab4f8]"
                      >
                        {allowed ? 'Revoke' : 'Allow'}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </aside>
        )}
      </main>

      <footer className="relative z-40 mx-auto mb-2 flex w-max max-w-[96vw] shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-[#1e1f22]/95 px-3 py-1.5 shadow-2xl">
        <span className="hidden px-1.5 font-mono text-xs text-[#9aa0a6] md:inline">
          {formatDuration(elapsedSeconds)}
        </span>

        <button
          type="button"
          onClick={toggleAudio}
          className={`flex h-10 w-10 items-center justify-center rounded-full ${
            audioEnabled ? 'bg-[#282a2c]' : 'bg-rose-600 text-white'
          }`}
        >
          {audioEnabled ? <Mic size={18} /> : <MicOff size={18} />}
        </button>

        <button
          type="button"
          onClick={toggleVideo}
          className={`flex h-10 w-10 items-center justify-center rounded-full ${
            videoEnabled ? 'bg-[#282a2c]' : 'bg-rose-600 text-white'
          }`}
        >
          {videoEnabled ? <Video size={18} /> : <VideoOff size={18} />}
        </button>

        <button
          type="button"
          onClick={handleToggleScreenShare}
          disabled={!isScreenSharing && !canUseSharedTools}
          className={`flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-40 ${
            isScreenSharing ? 'bg-[#1e8e3e] text-white' : 'bg-[#282a2c]'
          }`}
        >
          {isScreenSharing ? <MonitorOff size={18} /> : <MonitorUp size={18} />}
        </button>

        <button
          type="button"
          onClick={handleToggleChat}
          className={`relative flex h-10 w-10 items-center justify-center rounded-full ${
            isChatOpen ? 'bg-[#8ab4f8] text-[#131314]' : 'bg-[#282a2c]'
          }`}
        >
          <MessageSquare size={18} />
          {unreadCount > 0 && !isChatOpen && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#8ab4f8] px-1 text-[10px] font-bold text-[#131314]">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={handleToggleParticipants}
          className={`flex h-10 w-10 items-center justify-center rounded-full ${
            participantsOpen ? 'bg-[#8ab4f8] text-[#131314]' : 'bg-[#282a2c]'
          }`}
        >
          <Users size={18} />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => isHost ? setLeaveMenuOpen(previous => !previous) : leaveMeeting()}
            className="flex h-10 items-center gap-1 rounded-full bg-rose-600 px-3.5 text-sm font-medium text-white"
          >
            <PhoneOff size={17} />
            {isHost && <MoreVertical size={14} />}
          </button>

          {isHost && leaveMenuOpen && (
            <div className="absolute bottom-full right-0 z-50 mb-2 w-52 rounded-2xl border border-white/10 bg-[#282a2c] p-1.5 shadow-2xl">
              <button
                type="button"
                onClick={leaveMeeting}
                className="w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-white/10"
              >
                Leave meeting
              </button>
              <button
                type="button"
                onClick={endMeeting}
                className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-rose-400 hover:bg-rose-500/15"
              >
                End meeting for all
              </button>
            </div>
          )}
        </div>
      </footer>

      <MeetingRecording
        ref={recordingRef}
        stream={localStream}
        remoteUsers={remoteUsers}
        screenStream={screenStream}
        isScreenSharing={isScreenSharing}
        meetingId={meetingId}
        getToken={getToken}
        isHost={isHost}
        autoStart={isHost && joined && !meetingEnded}
        isOpen={activePanel === 'recording'}
        onClose={dismissLocalTool}
      />
    </div>
  )
}

const Clock3Icon = () => (
  <svg
    width="31"
    height="31"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
)

export default MeetingRoom