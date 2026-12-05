import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import Navbar from '../components/Navbar'
import { Time12h, parseTo12h, format12h } from '../utils/time'

const HOURS_12 = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']
const MINUTES_12 = ['00', '15', '30', '45']

const SKILLS_SUGGESTIONS = [
  'Python', 'JavaScript', 'React', 'Node.js', 'TypeScript', 'Java', 'C++', 'SQL',
  'Machine Learning', 'Data Analysis', 'UI/UX Design', 'Figma', 'Photoshop',
  'Excel', 'Video Editing', 'Communication', 'Public Speaking', 'Digital Marketing'
]
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DAY_FULL: Record<string, string> = {
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday',
  Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday'
}
const PROFICIENCY = ['Beginner', 'Intermediate', 'Advanced', 'Expert']

export default function SkillProfile() {
  const navigate = useNavigate()
  const [offered, setOffered] = useState<string[]>([])
  const [wanted, setWanted] = useState<string[]>([])
  const [offerInput, setOfferInput] = useState('')
  const [wantInput, setWantInput] = useState('')
  const [proficiency, setProficiency] = useState('')
  const [days, setDays] = useState<string[]>([])
  const [timeFrom, setTimeFrom] = useState<Time12h>({ hour: '09', minute: '00', period: 'AM' })
  const [timeTo, setTimeTo] = useState<Time12h>({ hour: '06', minute: '00', period: 'PM' })
  const [creditsPerSession, setCreditsPerSession] = useState('10')
  const [bio, setBio] = useState('')
  const [loading, setLoading] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    const loadExisting = async () => {
      try {
        const res = await api.get('/skills/profile')
        const data = res.data
        if (data.bio) setBio(data.bio)
        if (data.creditsPerSession) setCreditsPerSession(String(data.creditsPerSession))
        if (data.skillsOffered?.length) {
          setOffered(data.skillsOffered.map((s: any) => s.skillName))
          if (data.skillsOffered[0].proficiency) setProficiency(data.skillsOffered[0].proficiency)
        }
        if (data.skillsWanted?.length) {
          setWanted(data.skillsWanted.map((s: any) => s.skillName))
        }
        if (data.availability?.length) {
          setDays(data.availability.map((a: any) => a.day.slice(0, 3)))
          if (data.availability[0].timeFrom) {
            setTimeFrom(parseTo12h(data.availability[0].timeFrom, { hour: '09', minute: '00', period: 'AM' }))
          }
          if (data.availability[0].timeTo) {
            setTimeTo(parseTo12h(data.availability[0].timeTo, { hour: '06', minute: '00', period: 'PM' }))
          }
        }
      } catch {}
    }
    loadExisting()
  }, [])

  const addSkill = (list: string[], setList: (v: string[]) => void, val: string, clearFn: (v: string) => void) => {
    const v = val.trim()
    if (v && !list.includes(v)) {
      setList([...list, v])
    }
    clearFn('')
  }

  const removeSkill = (list: string[], setList: (v: string[]) => void, val: string) => {
    setList(list.filter((s) => s !== val))
  }

  const toggleDay = (day: string) => {
    setDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setServerError('')
    const err: Record<string, string> = {}
    if (offered.length === 0) err.offered = 'Please add at least 1 skill you can teach'
    if (wanted.length === 0) err.wanted = 'Please add at least 1 skill you want to learn'
    if (!proficiency) err.proficiency = 'Please select your proficiency level'
    if (days.length === 0) err.days = 'Please select at least 1 available day'
    const rate = parseInt(creditsPerSession)
    if (isNaN(rate) || rate < 5 || rate > 50) err.creditsPerSession = 'Session fee must be between 5 and 50 SkillCoins'
    setFieldErrors(err)
    if (Object.keys(err).length > 0) return

    setLoading(true)
    try {
      await api.post('/skills/profile', {
        skillsOffered: offered.map(s => ({ skillName: s, proficiency })),
        skillsWanted: wanted.map(s => ({ skillName: s })),
        availability: days.map(day => ({
          day: DAY_FULL[day] || day,
          timeFrom: format12h(timeFrom),
          timeTo: format12h(timeTo),
        })),
        creditsPerSession: rate,
        bio,
      })
      setSuccess(true)
      setTimeout(() => navigate('/profile'), 1300)
    } catch (err: any) {
      setServerError(err.response?.data?.error || 'Failed to save profile')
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

      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl border border-white/70 p-7">
          <div className="text-center mb-6">
            <img
              src="/images/logo-wordmark.jpg"
              alt="SkillBarter"
              className="h-8 mx-auto object-contain mb-1.5"
            />
            <h1 className="text-lg font-bold text-[#1e2670]">Set Up Your Skill Profile</h1>
            <p className="text-gray-500 text-xs mt-0.5">Tell us what you can teach and what you want to learn</p>
          </div>

          {serverError && (
            <div className="bg-red-50 border border-red-300 text-red-600 rounded-lg p-2.5 mb-4 text-xs text-center">
              ▲ {serverError}
            </div>
          )}
          {success && (
            <div className="bg-green-50 border border-green-300 text-green-700 rounded-lg p-2.5 mb-4 text-xs text-center font-medium">
              ✅ Skill Profile saved! Redirecting to your profile...
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Skills I Can Teach */}
            <div>
              <h2 className="text-xs font-bold text-[#1e2670] mb-1">💡 Skills I Can Teach</h2>
              <label className="block text-[11px] font-medium text-gray-600 mb-1">Add a Skill</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  list="skills-suggestions"
                  value={offerInput}
                  onChange={e => setOfferInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addSkill(offered, setOffered, offerInput, setOfferInput)
                    }
                  }}
                  placeholder="Type a skill and press Enter (e.g. Python, React)"
                  className="input-field text-xs py-2 flex-1"
                />
                <button
                  type="button"
                  onClick={() => addSkill(offered, setOffered, offerInput, setOfferInput)}
                  className="bg-[#1e2670] hover:bg-[#161c54] text-white px-3 rounded-lg text-xs font-medium"
                >
                  + Add
                </button>
              </div>
              {fieldErrors.offered && <p className="text-red-500 text-xs mt-1">▲ {fieldErrors.offered}</p>}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {offered.map(skill => (
                  <span key={skill} className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full text-xs font-medium">
                    {skill}
                    <button type="button" onClick={() => removeSkill(offered, setOffered, skill)} className="text-blue-400 hover:text-blue-700 ml-0.5">×</button>
                  </span>
                ))}
              </div>
            </div>

            {/* Skills I Want to Learn */}
            <div>
              <h2 className="text-xs font-bold text-[#1e2670] mb-1">🎯 Skills I Want to Learn</h2>
              <label className="block text-[11px] font-medium text-gray-600 mb-1">Add a Skill</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  list="skills-suggestions"
                  value={wantInput}
                  onChange={e => setWantInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addSkill(wanted, setWanted, wantInput, setWantInput)
                    }
                  }}
                  placeholder="Type a skill and press Enter (e.g. UI/UX Design)"
                  className="input-field text-xs py-2 flex-1"
                />
                <button
                  type="button"
                  onClick={() => addSkill(wanted, setWanted, wantInput, setWantInput)}
                  className="bg-[#1e2670] hover:bg-[#161c54] text-white px-3 rounded-lg text-xs font-medium"
                >
                  + Add
                </button>
              </div>
              {fieldErrors.wanted && <p className="text-red-500 text-xs mt-1">▲ {fieldErrors.wanted}</p>}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {wanted.map(skill => (
                  <span key={skill} className="inline-flex items-center gap-1 bg-orange-50 text-orange-700 border border-orange-200 px-2.5 py-0.5 rounded-full text-xs font-medium">
                    {skill}
                    <button type="button" onClick={() => removeSkill(wanted, setWanted, skill)} className="text-orange-400 hover:text-orange-700 ml-0.5">×</button>
                  </span>
                ))}
              </div>
            </div>

            <datalist id="skills-suggestions">
              {SKILLS_SUGGESTIONS.map(s => <option key={s} value={s} />)}
            </datalist>

            {/* Proficiency Level & Mentor Session Rate */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <h2 className="text-xs font-bold text-[#1e2670] mb-1">⭐ Proficiency Level</h2>
                <label className="block text-[11px] font-medium text-gray-600 mb-1">Your Teaching Level</label>
                <select
                  value={proficiency}
                  onChange={e => setProficiency(e.target.value)}
                  className="input-field text-xs py-2"
                >
                  <option value="">Select level</option>
                  {PROFICIENCY.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                {fieldErrors.proficiency && <p className="text-red-500 text-xs mt-1">▲ {fieldErrors.proficiency}</p>}
              </div>
              <div>
                <h2 className="text-xs font-bold text-[#1e2670] mb-1">🪙 Mentor Session Fee</h2>
                <label className="block text-[11px] font-medium text-gray-600 mb-1">Credits per Session (5–50)</label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={creditsPerSession}
                  onChange={e => setCreditsPerSession(e.target.value)}
                  className="input-field text-xs py-2"
                />
                {fieldErrors.creditsPerSession && <p className="text-red-500 text-xs mt-1">▲ {fieldErrors.creditsPerSession}</p>}
              </div>
            </div>

            {/* Availability */}
            <div>
              <h2 className="text-xs font-bold text-[#1e2670] mb-1">📅 My Availability</h2>
              <label className="block text-[11px] font-medium text-gray-600 mb-1.5">Available Days</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {DAYS.map(day => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-all ${
                      days.includes(day)
                        ? 'bg-[#1e2670] text-white border-[#1e2670]'
                        : 'bg-white text-gray-600 border-gray-300 hover:border-[#1e2670]'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
              {fieldErrors.days && <p className="text-red-500 text-xs mb-2">▲ {fieldErrors.days}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 mb-1">Start Time (AM / PM)</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <select
                      aria-label="Start Hour"
                      value={timeFrom.hour}
                      onChange={e => setTimeFrom({ ...timeFrom, hour: e.target.value })}
                      className="input-field text-xs py-1.5 px-2"
                    >
                      {HOURS_12.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                    <select
                      aria-label="Start Minute"
                      value={timeFrom.minute}
                      onChange={e => setTimeFrom({ ...timeFrom, minute: e.target.value })}
                      className="input-field text-xs py-1.5 px-2"
                    >
                      {MINUTES_12.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <select
                      aria-label="Start AM or PM"
                      value={timeFrom.period}
                      onChange={e => setTimeFrom({ ...timeFrom, period: e.target.value as 'AM' | 'PM' })}
                      className="input-field text-xs py-1.5 px-2 font-semibold text-[#1e2670]"
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 mb-1">End Time (AM / PM)</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <select
                      aria-label="End Hour"
                      value={timeTo.hour}
                      onChange={e => setTimeTo({ ...timeTo, hour: e.target.value })}
                      className="input-field text-xs py-1.5 px-2"
                    >
                      {HOURS_12.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                    <select
                      aria-label="End Minute"
                      value={timeTo.minute}
                      onChange={e => setTimeTo({ ...timeTo, minute: e.target.value })}
                      className="input-field text-xs py-1.5 px-2"
                    >
                      {MINUTES_12.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <select
                      aria-label="End AM or PM"
                      value={timeTo.period}
                      onChange={e => setTimeTo({ ...timeTo, period: e.target.value as 'AM' | 'PM' })}
                      className="input-field text-xs py-1.5 px-2 font-semibold text-[#1e2670]"
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* About You */}
            <div>
              <label className="block text-xs font-bold text-[#1e2670] mb-1">About You (optional)</label>
              <textarea
                value={bio}
                onChange={e => setBio(e.target.value)}
                placeholder="Brief introduction about yourself..."
                rows={2}
                className="input-field text-xs resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1e2670] hover:bg-[#161c54] text-white font-semibold py-2.5 rounded-full transition-colors text-sm shadow-md disabled:opacity-60"
            >
              {loading ? 'Saving Profile...' : 'Save Profile & Continue →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
