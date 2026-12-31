
import {
  BarChart3,
  Hand,
  Plus,
  Send,
  Smile,
  X
} from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'

const reactions = ['👍', '❤️', '😂', '👏', '🎉', '🔥', '😮', '🙌']

const MeetingInteractions = ({
  onClose,
  onSendReaction,
  onUpdateHand,
  sharedHandRaised = false,
  sharedPoll = null,
  onUpdatePoll,
  raisedHands = [],
  recentReactions = []
}) => {
  const [handRaised, setHandRaised] = useState(sharedHandRaised)
  const [activeTab, setActiveTab] = useState('reactions')
  const [pollQuestion, setPollQuestion] = useState('')
  const [pollOptions, setPollOptions] = useState(['', ''])
  const [poll, setPoll] = useState(sharedPoll)
  const [selectedVote, setSelectedVote] = useState(null)

  useEffect(() => {
    setHandRaised(sharedHandRaised)
  }, [sharedHandRaised])

  useEffect(() => {
    setPoll(sharedPoll)
    setSelectedVote(null)
  }, [sharedPoll])

  const handleClose = () => {
    onClose?.()
  }

  const handleReaction = emoji => {
    if (typeof onSendReaction !== 'function') {
      toast.error('Reaction service is unavailable')
      return
    }

    const sent = onSendReaction(emoji)

    if (sent === false) {
      toast.error('Unable to send reaction. Check your connection.')
      return
    }

    toast.success(`You reacted ${emoji}`)
  }

  const handleRaiseHand = () => {
    const nextValue = !handRaised

    setHandRaised(nextValue)

    const sent = onUpdateHand?.(nextValue)

    if (sent === false) {
      setHandRaised(!nextValue)
      toast.error('Unable to update hand. Check your connection.')
      return
    }

    toast.success(nextValue ? 'Hand raised' : 'Hand lowered')
  }

  const addOption = () => {
    if (pollOptions.length < 5) {
      setPollOptions(previous => [...previous, ''])
    }
  }

  const updateOption = (index, value) => {
    setPollOptions(previous =>
      previous.map((option, i) => i === index ? value : option)
    )
  }

  const createPoll = () => {
    const validOptions = pollOptions
      .map(option => option.trim())
      .filter(Boolean)

    if (!pollQuestion.trim()) {
      toast.error('Enter a poll question')
      return
    }

    if (validOptions.length < 2) {
      toast.error('Enter at least two options')
      return
    }

    const newPoll = {
      id: `${Date.now()}`,
      question: pollQuestion.trim(),
      options: validOptions,
      votes: validOptions.map(() => 0),
      closed: false,
      voters: []
    }

    const sent = onUpdatePoll?.(newPoll)

    if (sent === false) {
      toast.error('Unable to share poll. Check your connection.')
      return
    }

    setPoll(newPoll)
    setSelectedVote(null)
    setPollQuestion('')
    setPollOptions(['', ''])
    toast.success('Poll created')
  }

  const votePoll = () => {
    if (selectedVote === null || !poll) {
      toast.error('Please select an option')
      return
    }

    if (poll.closed) {
      toast.error('This poll is closed')
      return
    }

    const newPoll = {
      ...poll,
      votes: poll.votes.map((count, index) =>
        index === selectedVote ? count + 1 : count
      )
    }

    const sent = onUpdatePoll?.(newPoll)

    if (sent === false) {
      toast.error('Unable to submit vote. Check your connection.')
      return
    }

    setPoll(newPoll)
    setSelectedVote(null)
    toast.success('Vote submitted')
  }

  const closePoll = () => {
    if (!poll) return

    const newPoll = { ...poll, closed: true }
    const sent = onUpdatePoll?.(newPoll)

    if (sent === false) {
      toast.error('Unable to close poll. Check your connection.')
      return
    }

    setPoll(newPoll)
    toast.success('Poll closed')
  }

  const totalVotes = poll
    ? poll.votes.reduce((total, count) => total + count, 0)
    : 0

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 hover:border-indigo-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10'

  const buttonClass =
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-3 backdrop-blur-md sm:p-5">
      <div className="flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/20 bg-white shadow-[0_25px_80px_rgba(0,0,0,0.3)] sm:rounded-3xl">
        <div className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden border-b border-indigo-500/20 bg-gradient-to-r from-[#172554] via-indigo-700 to-[#4338ca] px-4 py-5 text-white sm:px-6">
          <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
          <div className="relative flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white shadow-inner">
              <Smile size={23} />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight sm:text-xl">
                Meeting Interactions
              </h2>
              <p className="mt-1 text-xs text-indigo-100/80">
                Reactions, hand raising and polls
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 text-indigo-100 transition-all hover:border-white/30 hover:bg-white/15 hover:text-white"
            aria-label="Close interactions"
            title="Close interactions"
          >
            <X size={21} />
          </button>
        </div>

        <div className="flex shrink-0 border-b border-slate-200 bg-white px-3 sm:px-5">
          <button
            type="button"
            onClick={() => setActiveTab('reactions')}
            className={`relative flex flex-1 items-center justify-center gap-2 px-3 py-4 text-sm font-semibold transition-all ${
              activeTab === 'reactions'
                ? 'text-indigo-700'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Smile size={17} />
            Reactions
            {activeTab === 'reactions' && (
              <span className="absolute bottom-0 left-4 right-4 h-0.5 rounded-full bg-indigo-600" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('polls')}
            className={`relative flex flex-1 items-center justify-center gap-2 px-3 py-4 text-sm font-semibold transition-all ${
              activeTab === 'polls'
                ? 'text-indigo-700'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 size={17} />
            Polls
            {activeTab === 'polls' && (
              <span className="absolute bottom-0 left-4 right-4 h-0.5 rounded-full bg-indigo-600" />
            )}
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto bg-[#f6f8fc] p-4 sm:p-6">
          {activeTab === 'reactions' && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Hand size={21} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Raise Hand
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Let everyone know you want to speak
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRaiseHand}
                  className={`flex w-full items-center justify-center gap-3 rounded-xl border p-4 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 ${
                    handRaised
                      ? 'border-amber-200 bg-amber-50 text-amber-700 shadow-sm hover:bg-amber-100'
                      : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:border-indigo-300 hover:bg-indigo-100 hover:shadow-md'
                  }`}
                >
                  <Hand size={21} />
                  {handRaised ? 'Lower Hand' : 'Raise Hand'}
                </button>

                <div className="mt-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Participants with raised hands
                    </h4>
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                      {raisedHands.length}
                    </span>
                  </div>

                  {raisedHands.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center">
                      <Hand size={21} className="mx-auto text-slate-300" />
                      <p className="mt-2 text-xs text-slate-400">
                        No hands raised yet.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {raisedHands.map(participant => (
                        <div
                          key={participant.userId}
                          className="group flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50/70 p-3 transition-all hover:border-amber-200 hover:bg-amber-50"
                        >
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm">
                            <Hand size={18} />
                          </div>
                          <span className="min-w-0 truncate text-sm font-semibold text-slate-700">
                            {participant.name}
                          </span>
                          <span className="ml-auto shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-amber-700">
                            Raised hand
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Smile size={21} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Send a Reaction
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Express yourself during the meeting
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-3">
                  {reactions.map(emoji => (
                    <button
                      type="button"
                      key={emoji}
                      onClick={() => handleReaction(emoji)}
                      aria-label={`Send ${emoji} reaction`}
                      className="flex aspect-square items-center justify-center rounded-2xl border border-slate-100 bg-slate-50 text-3xl transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:bg-indigo-50 hover:shadow-[0_8px_18px_rgba(79,70,229,0.12)] active:scale-95"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <RadioIconFallback />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Recent Meeting Reactions
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Latest reactions from participants
                    </p>
                  </div>
                </div>

                {recentReactions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center">
                    <Smile size={21} className="mx-auto text-slate-300" />
                    <p className="mt-2 text-xs text-slate-400">
                      No reactions yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {recentReactions.slice(-10).reverse().map((reaction, index) => (
                      <div
                        key={reaction.id || `${reaction.userId || 'reaction'}-${index}`}
                        className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 transition-all hover:border-indigo-200 hover:bg-indigo-50/50"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-2xl shadow-sm">
                          {reaction.emoji}
                        </span>
                        <span className="min-w-0 truncate text-sm font-medium text-slate-700">
                          {reaction.name || 'Participant'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'polls' && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <BarChart3 size={21} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Create a Poll
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Ask participants a question
                    </p>
                  </div>
                </div>

                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Poll question
                </label>
                <input
                  value={pollQuestion}
                  onChange={e => setPollQuestion(e.target.value)}
                  placeholder="Enter your question"
                  className={inputClass}
                />

                <div className="mt-4 space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Answer options
                  </label>
                  {pollOptions.map((option, index) => (
                    <input
                      key={index}
                      value={option}
                      onChange={e => updateOption(index, e.target.value)}
                      placeholder={`Option ${index + 1}`}
                      className={inputClass}
                    />
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {pollOptions.length < 5 && (
                    <button
                      type="button"
                      onClick={addOption}
                      className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-xs font-bold text-indigo-700 transition-all hover:border-indigo-300 hover:bg-indigo-100"
                    >
                      <Plus size={16} />
                      Add option
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={createPoll}
                    className={`${buttonClass} ml-auto bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-indigo-600/30`}
                  >
                    <Plus size={16} />
                    Create Poll
                  </button>
                </div>
              </section>

              {poll && (
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:border-indigo-200 hover:shadow-md">
                  <div className="border-b border-slate-100 p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="mb-2 inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                          Meeting Poll
                        </span>
                        <h3 className="break-words text-base font-bold text-slate-900">
                          {poll.question}
                        </h3>
                        <p className="mt-2 text-xs font-medium text-slate-500">
                          {totalVotes} votes
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                          poll.closed
                            ? 'border-slate-200 bg-slate-100 text-slate-500'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {poll.closed ? 'Closed' : 'Active'}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5">
                    {!poll.closed && (
                      <>
                        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                          Select your answer
                        </p>
                        <div className="space-y-2">
                          {poll.options.map((option, index) => (
                            <label
                              key={index}
                              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-all ${
                                selectedVote === index
                                  ? 'border-indigo-400 bg-indigo-50 shadow-sm'
                                  : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="radio"
                                name="meeting-poll"
                                checked={selectedVote === index}
                                onChange={() => setSelectedVote(index)}
                                className="h-4 w-4 accent-indigo-600"
                              />
                              <span className="text-sm font-medium text-slate-700">
                                {option}
                              </span>
                            </label>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={votePoll}
                          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition-all hover:-translate-y-0.5 hover:bg-indigo-700"
                        >
                          <Send size={16} />
                          Submit Vote
                        </button>
                      </>
                    )}

                    <div className="mt-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Poll Results
                        </p>
                        <span className="text-[11px] font-medium text-slate-400">
                          {totalVotes} total votes
                        </span>
                      </div>

                      {poll.options.map((option, index) => {
                        const percentage = totalVotes
                          ? Math.round((poll.votes[index] / totalVotes) * 100)
                          : 0

                        return (
                          <div key={index}>
                            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                              <span className="min-w-0 break-words font-medium text-slate-700">
                                {option}
                              </span>
                              <span className="shrink-0 font-bold tabular-nums text-indigo-600">
                                {percentage}%
                              </span>
                            </div>
                            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all duration-500"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    {!poll.closed && (
                      <button
                        type="button"
                        onClick={closePoll}
                        className="mt-5 rounded-lg px-2 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 hover:text-red-700"
                      >
                        Close Poll
                      </button>
                    )}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const RadioIconFallback = () => (
  <BarChart3 size={20} />
)

export default MeetingInteractions
