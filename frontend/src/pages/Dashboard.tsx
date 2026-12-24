import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import Navbar from '../components/Navbar'

interface SessionMessage {
  id: string
  senderId: string
  senderName: string
  senderRole: 'MENTOR' | 'LEARNER'
  category: string
  text: string
  createdAt: string
}

interface Session {
  id: string
  skill: string
  scheduledAt: string
  creditsUsed: number
  isSwap?: boolean
  mentorConfirmed?: boolean
  learnerConfirmed?: boolean
  ratedByMe?: boolean
  status: string
  notes?: string | null
  meetingLink?: string | null
  mentorId?: string
  learnerId?: string
  mentor?: { id: string; name: string }
  learner?: { id: string; name: string }
  escrow?: { status: string; amount: number } | null
  messages?: SessionMessage[]
}

const MESSAGE_CATEGORIES = [
  'General Query',
  'Reschedule Request',
  'Meet Link / Tech Issue',
  'Running Late',
  'Session Concern / Dispute',
]

interface Stats {
  walletBalance: number
  sessionsCompleted: number
  sessionsUpcoming: number
}

export default function Dashboard() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [currentUserId, setCurrentUserId] = useState<string>(user.id || '')
  const [sessions, setSessions] = useState<Session[]>([])
  const [stats, setStats] = useState<Stats>({ walletBalance: 50, sessionsCompleted: 0, sessionsUpcoming: 0 })
  const [loading, setLoading] = useState(true)

  const [meetInputs, setMeetInputs] = useState<Record<string, string>>({})
  const [actionBusy, setActionBusy] = useState<Record<string, boolean>>({})
  const [sessionMsg, setSessionMsg] = useState<Record<string, { type: 'ok' | 'err'; text: string }>>({})

  // Post-session rating state
  const [ratingOpenId, setRatingOpenId] = useState<string | null>(null)
  const [ratingForm, setRatingForm] = useState({ accuracy: 5, clarity: 5, punctuality: 5, comment: '' })

  // Session issue/message box state
  const [chatOpenId, setChatOpenId] = useState<string | null>(null)
  const [chatCategory, setChatCategory] = useState<Record<string, string>>({})
  const [chatInput, setChatInput] = useState<Record<string, string>>({})

  const loadDashboard = async () => {
    try {
      const [sessRes, walletRes] = await Promise.all([
        api.get('/sessions'),
        api.get('/wallet'),
      ])
      const list: Session[] = sessRes.data.sessions || []
      setSessions(list)
      if (sessRes.data.currentUserId) setCurrentUserId(sessRes.data.currentUserId)

      const initialLinks: Record<string, string> = {}
      list.forEach((s) => {
        if (s.meetingLink) initialLinks[s.id] = s.meetingLink
      })
      setMeetInputs((prev) => ({ ...initialLinks, ...prev }))

      const completed = list.filter((s) => s.status === 'COMPLETED').length
      const upcoming = list.filter((s) => s.status === 'PENDING' || s.status === 'CONFIRMED').length
      setStats({
        walletBalance: walletRes.data.wallet?.balance ?? 50,
        sessionsCompleted: completed,
        sessionsUpcoming: upcoming,
      })
    } catch {
      // Keep defaults
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const handleShareMeetLink = async (sessionId: string) => {
    const link = (meetInputs[sessionId] || '').trim()
    if (!/^https?:\/\/.+/i.test(link)) {
      setSessionMsg((prev) => ({
        ...prev,
        [sessionId]: { type: 'err', text: 'Enter a valid Meet/Zoom URL starting with https://' },
      }))
      return
    }

    setActionBusy((prev) => ({ ...prev, [sessionId]: true }))
    try {
      await api.patch(`/sessions/${sessionId}/meeting-link`, { meetingLink: link })
      setSessionMsg((prev) => ({
        ...prev,
        [sessionId]: { type: 'ok', text: 'Meeting link shared! Session confirmed.' },
      }))
      await loadDashboard()
    } catch (err: any) {
      setSessionMsg((prev) => ({
        ...prev,
        [sessionId]: { type: 'err', text: err.response?.data?.error || 'Failed to save link' },
      }))
    } finally {
      setActionBusy((prev) => ({ ...prev, [sessionId]: false }))
    }
  }

  const handleCompleteSession = async (sessionId: string) => {
    setActionBusy((prev) => ({ ...prev, [sessionId]: true }))
    try {
      const res = await api.patch(`/sessions/${sessionId}/complete`)
      setSessionMsg((prev) => ({
        ...prev,
        [sessionId]: { type: 'ok', text: res.data.message || 'Completion confirmed!' },
      }))
      await loadDashboard()
    } catch (err: any) {
      setSessionMsg((prev) => ({
        ...prev,
        [sessionId]: { type: 'err', text: err.response?.data?.error || 'Failed to confirm completion' },
      }))
    } finally {
      setActionBusy((prev) => ({ ...prev, [sessionId]: false }))
    }
  }

  const handleCancelSession = async (sessionId: string) => {
    setActionBusy((prev) => ({ ...prev, [sessionId]: true }))
    try {
      const res = await api.patch(`/sessions/${sessionId}/cancel`)
      setSessionMsg((prev) => ({
        ...prev,
        [sessionId]: { type: 'ok', text: res.data.message || 'Session cancelled.' },
      }))
      await loadDashboard()
    } catch (err: any) {
      setSessionMsg((prev) => ({
        ...prev,
        [sessionId]: { type: 'err', text: err.response?.data?.error || 'Failed to cancel session' },
      }))
    } finally {
      setActionBusy((prev) => ({ ...prev, [sessionId]: false }))
    }
  }

  const handleSubmitRating = async (sessionId: string) => {
    setActionBusy((prev) => ({ ...prev, [sessionId]: true }))
    try {
      const res = await api.post(`/sessions/${sessionId}/rate`, ratingForm)
      setSessionMsg((prev) => ({
        ...prev,
        [sessionId]: { type: 'ok', text: res.data.message || 'Rating submitted!' },
      }))
      setRatingOpenId(null)
      setRatingForm({ accuracy: 5, clarity: 5, punctuality: 5, comment: '' })
      await loadDashboard()
    } catch (err: any) {
      setSessionMsg((prev) => ({
        ...prev,
        [sessionId]: { type: 'err', text: err.response?.data?.error || 'Failed to submit rating' },
      }))
    } finally {
      setActionBusy((prev) => ({ ...prev, [sessionId]: false }))
    }
  }

  const handleSendSessionMessage = async (sessionId: string) => {
    const text = (chatInput[sessionId] || '').trim()
    const category = chatCategory[sessionId] || 'General Query'
    if (!text) {
      setSessionMsg((prev) => ({
        ...prev,
        [sessionId]: { type: 'err', text: 'Please describe your question, reschedule note, or issue first' },
      }))
      return
    }
    setActionBusy((prev) => ({ ...prev, [sessionId]: true }))
    try {
      const res = await api.post(`/sessions/${sessionId}/messages`, { category, text })
      setChatInput((prev) => ({ ...prev, [sessionId]: '' }))
      setSessionMsg((prev) => ({
        ...prev,
        [sessionId]: { type: 'ok', text: res.data.message || 'Message sent to your partner!' },
      }))
      await loadDashboard()
    } catch (err: any) {
      setSessionMsg((prev) => ({
        ...prev,
        [sessionId]: { type: 'err', text: err.response?.data?.error || 'Failed to send message' },
      }))
    } finally {
      setActionBusy((prev) => ({ ...prev, [sessionId]: false }))
    }
  }

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: "url('/images/auth-bg.jpg')" }}
    >
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Welcome Banner */}
        <div className="card mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1e2670]">
              Welcome back, {user.name?.split(' ')[0] || 'User'}! 👋
            </h1>
            <p className="text-gray-500 text-sm mt-1">Here's your SkillBarter learning &amp; teaching overview</p>
          </div>
          <div className="flex gap-3">
            <Link to="/users" className="btn-primary text-sm">🔍 Explore Mentors</Link>
            <Link to="/profile" className="btn-secondary text-sm">👤 My Profile</Link>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="card border-l-4 border-l-[#1e2670]">
            <p className="text-sm text-gray-500 font-medium">Wallet Balance</p>
            <p className="text-3xl font-bold text-[#1e2670] mt-1">{stats.walletBalance}</p>
            <p className="text-xs text-gray-400 mt-1">SkillCoins available</p>
          </div>
          <div className="card border-l-4 border-l-emerald-500">
            <p className="text-sm text-gray-500 font-medium">Sessions Completed</p>
            <p className="text-3xl font-bold text-emerald-600 mt-1">{stats.sessionsCompleted}</p>
            <p className="text-xs text-gray-400 mt-1">Total sessions done</p>
          </div>
          <div className="card border-l-4 border-l-purple-500">
            <p className="text-sm text-gray-500 font-medium">Upcoming Sessions</p>
            <p className="text-3xl font-bold text-purple-600 mt-1">{stats.sessionsUpcoming}</p>
            <p className="text-xs text-gray-400 mt-1">Scheduled sessions</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: '🔍 Find Users', to: '/users', color: 'bg-white/95 hover:bg-blue-50 text-[#1e2670] border-blue-100' },
            { label: '🤝 Proposals', to: '/proposals', color: 'bg-white/95 hover:bg-purple-50 text-purple-700 border-purple-100' },
            { label: '💰 Wallet', to: '/wallet', color: 'bg-white/95 hover:bg-emerald-50 text-emerald-700 border-emerald-100' },
            { label: '✏️ Edit Skills', to: '/skill-profile', color: 'bg-white/95 hover:bg-orange-50 text-orange-700 border-orange-100' },
          ].map(item => (
            <Link
              key={item.to}
              to={item.to}
              className={`${item.color} backdrop-blur-sm border shadow-md rounded-2xl p-4 text-center font-semibold text-sm transition-all hover:-translate-y-0.5`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* My Sessions */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-[#1e2670] text-lg">My Sessions &amp; Online Meetings</h2>
            <Link to="/users" className="text-xs font-semibold text-[#1e2670] hover:underline">
              + Book New Session
            </Link>
          </div>
          {loading ? (
            <div className="text-center py-8 text-gray-400">Loading sessions...</div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-gray-400 mb-4">No sessions yet</p>
              <Link to="/users" className="btn-primary text-sm inline-block">Browse Users &amp; Book a Session</Link>
            </div>
          ) : (
            <div className="space-y-4">
              {sessions.map(s => {
                const isMentor = s.mentorId === currentUserId || s.mentor?.id === currentUserId
                const isLearner = s.learnerId === currentUserId || s.learner?.id === currentUserId
                const iConfirmed = isMentor ? Boolean(s.mentorConfirmed) : Boolean(s.learnerConfirmed)
                const confirmCount = (s.mentorConfirmed ? 1 : 0) + (s.learnerConfirmed ? 1 : 0)
                const canRate = Boolean(s.isSwap || isLearner)
                const msg = sessionMsg[s.id]

                return (
                  <div key={s.id} className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-gray-900">{s.skill}</p>
                          <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                            isMentor ? 'bg-blue-100 text-[#1e2670]' : 'bg-purple-100 text-purple-700'
                          }`}>
                            {isMentor ? `Teaching ${s.learner?.name || 'Learner'}` : `Learning from ${s.mentor?.name || 'Mentor'}`}
                          </span>
                          {s.isSwap && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-emerald-100 text-emerald-700">
                              🔄 Free Swap
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">{new Date(s.scheduledAt).toLocaleString()}</p>
                        {s.notes && <p className="text-xs text-gray-600 mt-1 italic">"{s.notes}"</p>}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {!s.isSwap && (
                          <span className="text-xs font-semibold text-gray-600 bg-white px-2.5 py-1 rounded-full border border-indigo-100">
                            🪙 {s.creditsUsed} SC ({s.escrow?.status || 'HELD'})
                          </span>
                        )}
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          s.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                          s.status === 'CANCELLED' ? 'bg-red-100 text-red-700' :
                          s.status === 'CONFIRMED' ? 'bg-blue-100 text-blue-700' :
                          'bg-yellow-100 text-yellow-700'
                        }`}>{s.status}</span>
                      </div>
                    </div>

                    {/* Active Meet Link Display */}
                    {s.meetingLink && s.status !== 'CANCELLED' && (
                      <div className="bg-white border border-indigo-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="text-xs text-gray-600 truncate">
                          <span className="font-semibold text-[#1e2670]">Online Meet Link: </span>
                          <a href={s.meetingLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                            {s.meetingLink}
                          </a>
                        </div>
                        <a
                          href={s.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-primary text-xs py-1.5 px-4 text-center whitespace-nowrap"
                        >
                          🎥 Join Meet
                        </a>
                      </div>
                    )}

                    {/* Mentor (or either Peer Swapper): Paste & Share Google Meet / Zoom Link */}
                    {(isMentor || s.isSwap) && (s.status === 'PENDING' || s.status === 'CONFIRMED') && (
                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <input
                          type="url"
                          value={meetInputs[s.id] || ''}
                          onChange={(e) => setMeetInputs((prev) => ({ ...prev, [s.id]: e.target.value }))}
                          placeholder="Paste Google Meet or Zoom link (https://meet.google.com/...)"
                          className="input-field text-xs py-2 flex-1"
                        />
                        <button
                          type="button"
                          disabled={actionBusy[s.id]}
                          onClick={() => handleShareMeetLink(s.id)}
                          className="btn-primary text-xs py-2 px-4 whitespace-nowrap disabled:opacity-60"
                        >
                          {actionBusy[s.id] ? 'Saving...' : s.meetingLink ? '🔄 Update Meet Link' : '🔗 Share Meet Link'}
                        </button>
                      </div>
                    )}

                    {isLearner && !s.isSwap && !s.meetingLink && s.status === 'PENDING' && (
                      <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                        ⏳ Waiting for {s.mentor?.name || 'the mentor'} to share the online meeting link.
                      </p>
                    )}

                    {/* Mutual Completion Handshake + Cancel & Refund Actions */}
                    {(s.status === 'PENDING' || s.status === 'CONFIRMED') && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-xs text-gray-500">
                          Completion Handshake: <strong>{confirmCount}/2 confirmed</strong>
                          {iConfirmed && ' (You confirmed ✓)'}
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={actionBusy[s.id]}
                            onClick={() => handleCancelSession(s.id)}
                            className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-semibold px-3.5 py-1.5 rounded-full transition-colors disabled:opacity-60"
                          >
                            {s.isSwap ? 'Cancel Swap' : '↩️ Cancel & Refund'}
                          </button>
                          {!iConfirmed && (
                            <button
                              type="button"
                              disabled={actionBusy[s.id]}
                              onClick={() => handleCompleteSession(s.id)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-1.5 rounded-full transition-colors disabled:opacity-60"
                            >
                              {actionBusy[s.id] ? 'Processing...' : '✅ Confirm Complete'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Post-Session Rating for Completed Sessions (Learner only on mentor sessions; both on Peer Swaps) */}
                    {s.status === 'COMPLETED' && canRate && !s.ratedByMe && (
                      <div className="pt-1">
                        {ratingOpenId === s.id ? (
                          <div className="bg-white border border-indigo-200 rounded-xl p-4 space-y-3">
                            <p className="font-bold text-xs text-[#1e2670]">
                              Rate {isMentor ? s.learner?.name : s.mentor?.name}
                            </p>
                            <div className="grid grid-cols-3 gap-2 text-xs">
                              {(['accuracy', 'clarity', 'punctuality'] as const).map((field) => (
                                <div key={field}>
                                  <label className="block font-semibold text-gray-600 capitalize mb-1">{field}</label>
                                  <select
                                    value={ratingForm[field]}
                                    onChange={(e) => setRatingForm({ ...ratingForm, [field]: Number(e.target.value) })}
                                    className="input-field text-xs py-1.5"
                                  >
                                    {[5, 4, 3, 2, 1].map((n) => (
                                      <option key={n} value={n}>{n} ★</option>
                                    ))}
                                  </select>
                                </div>
                              ))}
                            </div>
                            <input
                              type="text"
                              value={ratingForm.comment}
                              onChange={(e) => setRatingForm({ ...ratingForm, comment: e.target.value })}
                              placeholder="Optional feedback comment..."
                              className="input-field text-xs py-1.5"
                            />
                            <div className="flex gap-2 justify-end">
                              <button
                                type="button"
                                onClick={() => setRatingOpenId(null)}
                                className="btn-secondary text-xs py-1.5 px-4"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={actionBusy[s.id]}
                                onClick={() => handleSubmitRating(s.id)}
                                className="btn-primary text-xs py-1.5 px-4"
                              >
                                Submit Rating
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setRatingOpenId(s.id)}
                            className="bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-semibold px-4 py-1.5 rounded-full transition-colors"
                          >
                            {s.isSwap ? '⭐ Rate Swap Partner' : '⭐ Rate Mentor'}
                          </button>
                        )}
                      </div>
                    )}

                    {s.status === 'COMPLETED' && canRate && s.ratedByMe && (
                      <p className="text-xs text-emerald-700 font-medium">⭐ Thank you! You rated this session.</p>
                    )}

                    {/* Session Issues / Reschedule / Message Box */}
                    <div className="pt-2 border-t border-indigo-100">
                      <button
                        type="button"
                        onClick={() => setChatOpenId(chatOpenId === s.id ? null : s.id)}
                        className="text-xs font-semibold text-[#1e2670] hover:underline flex items-center gap-1.5"
                      >
                        <span>💬 {chatOpenId === s.id ? 'Hide' : 'Discuss / Report Issue'}</span>
                        <span className="bg-white border border-indigo-200 text-[#1e2670] px-2 py-0.5 rounded-full text-[11px]">
                          {(s.messages || []).length}
                        </span>
                      </button>

                      {chatOpenId === s.id && (
                        <div className="mt-3 bg-white border border-indigo-200 rounded-xl p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <p className="font-bold text-xs text-[#1e2670]">
                              Session Issue &amp; Coordination Box
                            </p>
                            <span className="text-[11px] text-gray-400">
                              Partner is notified via bell &amp; email
                            </span>
                          </div>

                          {(s.messages || []).length === 0 ? (
                            <p className="text-xs text-gray-400 italic py-2">
                              No messages yet. Use this box if you need to reschedule, report a tech/Meet issue, or share a concern.
                            </p>
                          ) : (
                            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                              {(s.messages || []).map((m, idx) => {
                                const isMine = m.senderId === currentUserId
                                return (
                                  <div
                                    key={m.id || idx}
                                    className={`p-2.5 rounded-xl border text-xs ${
                                      isMine
                                        ? 'bg-indigo-50/80 border-indigo-200 ml-4'
                                        : 'bg-gray-50 border-gray-200 mr-4'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                                      <span className="font-bold text-gray-800">
                                        {m.senderName}{' '}
                                        <span className="text-[10px] font-semibold text-[#1e2670]">
                                          ({m.senderRole})
                                        </span>
                                      </span>
                                      <span className="bg-white border border-indigo-200 text-[#1e2670] px-2 py-0.5 rounded-full text-[10px] font-semibold">
                                        {m.category}
                                      </span>
                                    </div>
                                    <p className="text-gray-700">{m.text}</p>
                                    <p className="text-[10px] text-gray-400 mt-1">
                                      {new Date(m.createdAt).toLocaleString()}
                                    </p>
                                  </div>
                                )
                              })}
                            </div>
                          )}

                          <div className="space-y-2 pt-2 border-t border-gray-100">
                            <div className="flex flex-col sm:flex-row gap-2">
                              <select
                                aria-label="Issue Category"
                                value={chatCategory[s.id] || 'General Query'}
                                onChange={(e) => setChatCategory((prev) => ({ ...prev, [s.id]: e.target.value }))}
                                className="input-field text-xs py-1.5 sm:w-52"
                              >
                                {MESSAGE_CATEGORIES.map((cat) => (
                                  <option key={cat} value={cat}>{cat}</option>
                                ))}
                              </select>
                              <input
                                type="text"
                                maxLength={500}
                                value={chatInput[s.id] || ''}
                                onChange={(e) => setChatInput((prev) => ({ ...prev, [s.id]: e.target.value }))}
                                placeholder="Explain your question, reschedule timing, or issue with this session..."
                                className="input-field text-xs py-1.5 flex-1"
                              />
                              <button
                                type="button"
                                disabled={actionBusy[s.id]}
                                onClick={() => handleSendSessionMessage(s.id)}
                                className="btn-primary text-xs py-1.5 px-4 whitespace-nowrap disabled:opacity-60"
                              >
                                Send
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {msg && (
                      <p className={`text-xs font-medium ${msg.type === 'ok' ? 'text-emerald-700' : 'text-red-500'}`}>
                        {msg.type === 'ok' ? '✅ ' : '▲ '}{msg.text}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
