import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import Navbar from '../components/Navbar'

interface Proposal {
  id: string
  skillOffered: string
  skillRequested: string
  message: string
  status: string
  direction?: 'sent' | 'received'
  sender?: { name: string; id: string }
  receiver?: { name: string; id: string }
  createdAt: string
}

interface DirectoryUser {
  id: string
  name: string
  email: string
  role: string
}

export default function SwapProposal() {
  const [searchParams] = useSearchParams()
  const prefilledId = searchParams.get('to') || ''
  const prefilledName = searchParams.get('toName') || ''

  const [tab, setTab] = useState<'send' | 'inbox' | 'sent'>('send')
  const [form, setForm] = useState({ receiverId: prefilledId, receiverName: prefilledName, skillOffered: '', skillRequested: '', message: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [usersList, setUsersList] = useState<DirectoryUser[]>([])
  const [received, setReceived] = useState<Proposal[]>([])
  const [sent, setSent] = useState<Proposal[]>([])
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [success, setSuccess] = useState('')
  const [serverError, setServerError] = useState('')
  const [actionError, setActionError] = useState('')

  const fetchProposals = async () => {
    setLoading(true)
    try {
      const res = await api.get('/proposals')
      const all: Proposal[] = res.data.proposals || []
      const uid = res.data.currentUserId || JSON.parse(localStorage.getItem('user') || '{}').id
      if (Array.isArray(res.data.received) && Array.isArray(res.data.sent)) {
        setReceived(res.data.received)
        setSent(res.data.sent)
      } else {
        setReceived(all.filter(p => p.receiver?.id === uid))
        setSent(all.filter(p => p.sender?.id === uid))
      }
    } catch {}
    setLoading(false)
  }

  useEffect(() => {
    fetchProposals()
    api.get('/users')
      .then(res => {
        const currentId = JSON.parse(localStorage.getItem('user') || '{}').id
        setUsersList((res.data.users || []).filter((u: DirectoryUser) => u.id !== currentId))
      })
      .catch(() => {})
  }, [])

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.receiverId.trim()) e.receiverId = 'Please select a recipient user'
    if (!form.skillOffered.trim()) e.skillOffered = 'Enter the skill you are offering'
    if (!form.skillRequested.trim()) e.skillRequested = 'Enter the skill you want in return'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    setServerError('')
    setSuccess('')
    if (!validate()) return
    setSending(true)
    try {
      await api.post('/proposals', {
        receiverId: form.receiverId.trim(),
        skillOffered: form.skillOffered.trim(),
        skillRequested: form.skillRequested.trim(),
        message: form.message.trim(),
      })
      setSuccess('✅ Proposal sent successfully!')
      setForm({ receiverId: '', receiverName: '', skillOffered: '', skillRequested: '', message: '' })
      await fetchProposals()
    } catch (err: any) {
      setServerError(err.response?.data?.error || 'Failed to send proposal')
    } finally {
      setSending(false)
    }
  }

  const handleRespond = async (id: string, action: 'accept' | 'reject') => {
    setActionError('')
    try {
      await api.patch(`/proposals/${id}`, { action })
      await fetchProposals()
    } catch (err: any) {
      setActionError(err.response?.data?.error || 'Failed to respond to proposal')
    }
  }

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: "url('/images/auth-bg.jpg')" }}
    >
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="card mb-6">
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-2xl font-bold text-[#1e2670]">Skill Swap Proposals</h1>
            <button
              type="button"
              onClick={fetchProposals}
              className="text-xs font-semibold text-[#1e2670] hover:underline"
            >
              🔄 Refresh
            </button>
          </div>
          <p className="text-sm text-gray-500 mb-5">Propose direct 1-to-1 skill exchanges with zero credits</p>

          {/* Tabs */}
          <div className="flex border-b border-indigo-100 gap-2">
            {([
              { id: 'send', label: '📤 Send Proposal' },
              { id: 'inbox', label: `📥 Inbox (${received.length})` },
              { id: 'sent', label: `📨 Sent (${sent.length})` },
            ] as const).map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2.5 font-semibold text-sm transition-colors border-b-2 ${
                  tab === t.id
                    ? 'border-[#1e2670] text-[#1e2670]'
                    : 'border-transparent text-gray-500 hover:text-[#1e2670]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'send' && (
          <div className="card">
            <h2 className="font-bold text-[#1e2670] mb-4">New Swap Proposal</h2>
            {serverError && <div className="bg-red-50 border border-red-300 text-red-600 rounded-lg p-3 mb-4 text-xs font-medium">▲ {serverError}</div>}
            {success && <div className="bg-green-50 border border-green-300 text-green-700 rounded-lg p-3 mb-4 text-xs font-medium">{success}</div>}

            <form onSubmit={handleSend} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Recipient {form.receiverName && <span className="text-[#1e2670] font-normal">({form.receiverName})</span>}
                </label>
                {usersList.length > 0 ? (
                  <select
                    value={form.receiverId}
                    onChange={e => {
                      const selected = usersList.find(u => u.id === e.target.value)
                      setForm({ ...form, receiverId: e.target.value, receiverName: selected?.name || '' })
                    }}
                    className={`input-field text-sm ${errors.receiverId ? 'border-red-400' : ''}`}
                  >
                    <option value="">-- Select a user --</option>
                    {usersList.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email}) — {u.role}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={form.receiverId}
                    onChange={e => setForm({ ...form, receiverId: e.target.value, receiverName: '' })}
                    placeholder="Paste recipient's User ID"
                    className={`input-field text-sm ${errors.receiverId ? 'border-red-400' : ''}`}
                  />
                )}
                {errors.receiverId && <p className="error-text">▲ {errors.receiverId}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">I will teach (Skill I Offer)</label>
                <input
                  type="text"
                  value={form.skillOffered}
                  onChange={e => setForm({ ...form, skillOffered: e.target.value })}
                  placeholder="e.g. Python, React, Photoshop..."
                  className={`input-field text-sm ${errors.skillOffered ? 'border-red-400' : ''}`}
                />
                {errors.skillOffered && <p className="error-text">▲ {errors.skillOffered}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">I want to learn (Skill I Request)</label>
                <input
                  type="text"
                  value={form.skillRequested}
                  onChange={e => setForm({ ...form, skillRequested: e.target.value })}
                  placeholder="e.g. UI/UX Design, Data Analysis..."
                  className={`input-field text-sm ${errors.skillRequested ? 'border-red-400' : ''}`}
                />
                {errors.skillRequested && <p className="error-text">▲ {errors.skillRequested}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Message (optional)</label>
                <textarea
                  value={form.message}
                  onChange={e => setForm({ ...form, message: e.target.value })}
                  placeholder="Hi! I'd love to exchange skills with you..."
                  rows={3}
                  className="input-field text-sm resize-none"
                />
              </div>

              <button type="submit" disabled={sending} className="w-full btn-primary py-2.5 text-sm disabled:opacity-60">
                {sending ? 'Sending...' : '🤝 Send Proposal'}
              </button>
            </form>
          </div>
        )}

        {tab === 'inbox' && (
          <div className="space-y-4">
            {actionError && <div className="bg-red-50 border border-red-300 text-red-600 rounded-lg p-3 text-xs font-medium">▲ {actionError}</div>}
            {loading ? (
              <div className="card text-center py-8 text-gray-400">Loading proposals...</div>
            ) : received.length === 0 ? (
              <div className="card text-center py-10">
                <p className="text-gray-500 text-lg font-medium">No proposals received yet</p>
                <p className="text-gray-400 text-sm mt-1">When someone sends you a swap proposal, it appears here</p>
              </div>
            ) : (
              received.map(p => (
                <div key={p.id} className="card">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-bold text-gray-900">From: {p.sender?.name || 'User'}</p>
                      <p className="text-xs text-gray-400">{new Date(p.createdAt).toLocaleString()}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      p.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                      p.status === 'ACCEPTED' ? 'bg-green-100 text-green-700' :
                      'bg-red-100 text-red-700'
                    }`}>{p.status}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                      <p className="text-[11px] text-[#1e2670] font-bold mb-1">THEY OFFER</p>
                      <p className="text-sm font-semibold text-gray-800">{p.skillOffered}</p>
                    </div>
                    <div className="bg-orange-50 border border-orange-100 rounded-xl p-3">
                      <p className="text-[11px] text-orange-600 font-bold mb-1">THEY WANT</p>
                      <p className="text-sm font-semibold text-gray-800">{p.skillRequested}</p>
                    </div>
                  </div>
                  {p.message && <p className="text-sm text-gray-600 mb-4 italic">"{p.message}"</p>}
                  {p.status === 'PENDING' && (
                    <div className="flex gap-3">
                      <button onClick={() => handleRespond(p.id, 'accept')}
                        className="flex-1 btn-primary py-2 text-xs">✅ Accept</button>
                      <button onClick={() => handleRespond(p.id, 'reject')}
                        className="flex-1 btn-danger py-2 text-xs">❌ Reject</button>
                    </div>
                  )}
                  {p.status === 'ACCEPTED' && p.sender?.id && (
                    <Link
                      to={`/book-session/${p.sender.id}?proposalId=${p.id}&skill=${encodeURIComponent(`${p.skillOffered} ↔ ${p.skillRequested}`)}`}
                      className="block w-full text-center btn-primary py-2 text-xs"
                    >
                      📅 Schedule Free Swap Session (0 SC)
                    </Link>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'sent' && (
          <div className="space-y-4">
            {loading ? (
              <div className="card text-center py-8 text-gray-400">Loading proposals...</div>
            ) : sent.length === 0 ? (
              <div className="card text-center py-10">
                <p className="text-gray-500 text-lg font-medium">No proposals sent yet</p>
                <p className="text-gray-400 text-sm mt-1">Proposals you send to other users appear here</p>
              </div>
            ) : (
              sent.map(p => (
                <div key={p.id} className="card">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-bold text-gray-900">To: {p.receiver?.name || 'User'}</p>
                      <p className="text-xs text-gray-400">{new Date(p.createdAt).toLocaleString()}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      p.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                      p.status === 'ACCEPTED' ? 'bg-green-100 text-green-700' :
                      'bg-red-100 text-red-700'
                    }`}>{p.status}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 mb-2">
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                      <p className="text-[11px] text-[#1e2670] font-bold mb-1">YOU OFFER</p>
                      <p className="text-sm font-semibold text-gray-800">{p.skillOffered}</p>
                    </div>
                    <div className="bg-orange-50 border border-orange-100 rounded-xl p-3">
                      <p className="text-[11px] text-orange-600 font-bold mb-1">YOU REQUEST</p>
                      <p className="text-sm font-semibold text-gray-800">{p.skillRequested}</p>
                    </div>
                  </div>
                  {p.message && <p className="text-sm text-gray-600 mt-2 italic">"{p.message}"</p>}
                  {p.status === 'ACCEPTED' && p.receiver?.id && (
                    <Link
                      to={`/book-session/${p.receiver.id}?proposalId=${p.id}&skill=${encodeURIComponent(`${p.skillOffered} ↔ ${p.skillRequested}`)}`}
                      className="block w-full text-center btn-primary py-2 text-xs mt-3"
                    >
                      📅 Schedule Free Swap Session (0 SC)
                    </Link>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
