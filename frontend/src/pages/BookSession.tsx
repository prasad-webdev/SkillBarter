import { useState, useEffect } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import Navbar from '../components/Navbar'

interface MentorInfo {
  name: string
  creditsPerSession?: number
  skillsOffered: { skillName: string; proficiency?: string; creditsPerSession?: number }[]
}

export default function BookSession() {
  const { userId } = useParams<{ userId: string }>()
  const [searchParams] = useSearchParams()
  const proposalId = searchParams.get('proposalId') || ''
  const prefilledSkill = searchParams.get('skill') || ''
  const isSwap = Boolean(proposalId)

  const navigate = useNavigate()
  const [form, setForm] = useState({ skill: prefilledSkill, scheduledAt: '', notes: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const [mentor, setMentor] = useState<MentorInfo | null>(null)
  const [walletBalance, setWalletBalance] = useState(0)

  useEffect(() => {
    const load = async () => {
      try {
        const [userRes, walletRes] = await Promise.all([
          api.get(`/users/${userId}`),
          api.get('/wallet'),
        ])
        setMentor(userRes.data.user)
        setWalletBalance(walletRes.data.wallet?.balance || 0)
      } catch {}
    }
    if (userId) load()
  }, [userId])

  const selectedOffer = mentor?.skillsOffered?.find(
    (s) => s.skillName.trim().toLowerCase() === form.skill.trim().toLowerCase()
  )
  const mentorCredits = isSwap
    ? 0
    : (selectedOffer?.creditsPerSession ?? mentor?.creditsPerSession ?? 10)

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.skill.trim()) e.skill = 'Please select or enter the skill topic'
    if (!form.scheduledAt) e.scheduledAt = 'Please select a date and time'
    else if (new Date(form.scheduledAt) <= new Date()) e.scheduledAt = 'Please select a future date and time'
    if (!isSwap && walletBalance < mentorCredits) {
      e.credits = `Insufficient balance. Mentor charges ${mentorCredits} credits, but you have ${walletBalance} credits`
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setServerError('')
    if (!validate()) return
    setLoading(true)
    try {
      await api.post('/sessions', {
        mentorId: userId,
        skill: form.skill,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        notes: form.notes,
        ...(isSwap ? { proposalId } : {}),
      })
      setSuccess(true)
      setTimeout(() => navigate('/dashboard'), 2000)
    } catch (err: any) {
      setServerError(err.response?.data?.error || 'Failed to book session')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: "url('/images/auth-bg.jpg')" }}
    >
      <Navbar />

      <div className="max-w-xl mx-auto px-4 py-8">
        <div className="card">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#1e2670]">
              {isSwap ? 'Schedule Free Skill Swap' : 'Book a Session'}
            </h1>
            {mentor && (
              <p className="text-gray-500 text-sm mt-1">
                with <span className="font-semibold text-[#1e2670]">{mentor.name}</span>
              </p>
            )}
          </div>

          {/* Wallet & Mentor Fee Info */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-[#1e2670]">Your Wallet Balance</p>
              <p className="text-2xl font-bold text-[#1e2670] mt-1">
                {walletBalance} <span className="text-xs font-semibold">SC</span>
              </p>
            </div>
            <div className={`rounded-xl p-4 border ${isSwap ? 'bg-emerald-50 border-emerald-200' : 'bg-purple-50 border-purple-200'}`}>
              <p className={`text-xs font-semibold ${isSwap ? 'text-emerald-800' : 'text-purple-800'}`}>
                {isSwap ? 'Accepted Skill Swap' : 'Session Fee (Set by Mentor)'}
              </p>
              <p className={`text-2xl font-bold mt-1 ${isSwap ? 'text-emerald-700' : 'text-purple-700'}`}>
                {mentorCredits} <span className="text-xs font-semibold">SC</span>
              </p>
            </div>
          </div>

          {errors.credits && (
            <div className="bg-red-50 border border-red-300 text-red-600 rounded-lg p-3 mb-4 text-xs font-medium">
              ▲ {errors.credits}
            </div>
          )}

          {serverError && (
            <div className="bg-red-50 border border-red-300 text-red-600 rounded-lg p-3 mb-4 text-xs font-medium">
              ▲ {serverError}
            </div>
          )}
          {success && (
            <div className="bg-green-50 border border-green-300 text-green-700 rounded-xl p-4 mb-4">
              <p className="font-semibold text-sm">
                ✅ {isSwap ? 'Free Skill Swap scheduled!' : 'Session booked successfully!'}
              </p>
              <p className="text-xs mt-1">
                {isSwap ? 'Zero SkillCoins deducted.' : `${mentorCredits} SkillCoins held in escrow.`} Redirecting to dashboard...
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Skill */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Skill Topic</label>
              {!isSwap && mentor?.skillsOffered && mentor.skillsOffered.length > 0 ? (
                <select
                  value={form.skill}
                  onChange={e => setForm({ ...form, skill: e.target.value })}
                  className={`input-field text-sm ${errors.skill ? 'border-red-400' : ''}`}
                >
                  <option value="">-- Select a skill to learn --</option>
                  {mentor.skillsOffered.map(s => (
                    <option key={s.skillName} value={s.skillName}>
                      {s.skillName} ({s.proficiency || 'Intermediate'} · {s.creditsPerSession ?? mentor.creditsPerSession ?? 10} SC)
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={form.skill}
                  onChange={e => setForm({ ...form, skill: e.target.value })}
                  placeholder="e.g. React Hooks, Python Basics..."
                  className={`input-field text-sm ${errors.skill ? 'border-red-400' : ''}`}
                />
              )}
              {errors.skill && <p className="error-text">▲ {errors.skill}</p>}
            </div>

            {/* Date & Time */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Date & Time</label>
              <input
                type="datetime-local"
                value={form.scheduledAt}
                onChange={e => setForm({ ...form, scheduledAt: e.target.value })}
                min={new Date().toISOString().slice(0, 16)}
                className={`input-field text-sm ${errors.scheduledAt ? 'border-red-400' : ''}`}
              />
              {errors.scheduledAt && <p className="error-text">▲ {errors.scheduledAt}</p>}
            </div>

            {/* Locked Fee Notice */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 text-xs text-gray-600 flex items-center justify-between">
              <span>{isSwap ? 'Direct 1-to-1 Skill Swap (no credits needed):' : 'Credits held in escrow (decided by mentor):'}</span>
              <span className="font-bold text-[#1e2670]">{mentorCredits} SkillCoins</span>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Notes (optional)</label>
              <textarea
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                placeholder="Any specific topics or questions..."
                rows={3}
                className="input-field text-sm resize-none"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => navigate(isSwap ? '/proposals' : '/users')} className="flex-1 btn-secondary py-2.5 text-sm">
                Cancel
              </button>
              <button type="submit" disabled={loading || (!isSwap && walletBalance < mentorCredits)} className="flex-1 btn-primary py-2.5 text-sm disabled:opacity-60">
                {loading ? 'Booking...' : isSwap ? '🔄 Confirm Free Swap' : `📅 Book for ${mentorCredits} SC`}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
