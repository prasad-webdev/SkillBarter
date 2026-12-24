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
const CUSTOM_SKILLS_STORAGE_KEY = 'skillbarter_custom_skills'
const OTHER_SKILL_VALUE = '__OTHER__'
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DAY_FULL: Record<string, string> = {
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday',
  Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday'
}
const PROFICIENCY = ['Beginner', 'Intermediate', 'Advanced', 'Expert']

function mergeUniqueSkills(lists: string[][]): string[] {
  const seen = new Set<string>()
  const merged: string[] = []
  for (const list of lists) {
    for (const raw of list) {
      const name = String(raw || '').trim()
      if (!name) continue
      const key = name.toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        merged.push(name)
      }
    }
  }
  return merged
}

interface SkillPickerProps {
  title: string
  helper?: string
  options: string[]
  selected: string[]
  chipClassName: string
  chipBtnClassName: string
  error?: string
  getProficiency?: (skillName: string) => string
  onChangeProficiency?: (skillName: string, level: string) => void
  getCredits?: (skillName: string) => number
  onChangeCredits?: (skillName: string, credits: number) => void
  onAddSkill: (skillName: string) => void
  onRemoveSkill: (skillName: string) => void
}

function SkillPicker({
  title,
  helper,
  options,
  selected,
  chipClassName,
  chipBtnClassName,
  error,
  getProficiency,
  onChangeProficiency,
  getCredits,
  onChangeCredits,
  onAddSkill,
  onRemoveSkill,
}: SkillPickerProps) {
  const [selectVal, setSelectVal] = useState('')
  const [isOther, setIsOther] = useState(false)
  const [customVal, setCustomVal] = useState('')

  const handleDropdownChange = (val: string) => {
    if (val === OTHER_SKILL_VALUE) {
      setSelectVal(OTHER_SKILL_VALUE)
      setIsOther(true)
      return
    }
    setIsOther(false)
    if (val) {
      onAddSkill(val)
    }
    setSelectVal('')
  }

  const handleAddCustom = () => {
    const clean = customVal.trim()
    if (!clean) return
    onAddSkill(clean)
    setCustomVal('')
    setIsOther(false)
    setSelectVal('')
  }

  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <h2 className="text-xs font-bold text-[#1e2670]">{title}</h2>
        {helper && <span className="text-[10px] text-gray-500">{helper}</span>}
      </div>
      <label className="block text-[11px] font-medium text-gray-600 mb-1">Select a Skill</label>
      <select
        value={selectVal}
        onChange={e => handleDropdownChange(e.target.value)}
        className="input-field text-xs py-2"
      >
        <option value="">-- Choose a skill from the list --</option>
        {options.map(skill => (
          <option key={skill} value={skill}>
            {skill}
          </option>
        ))}
        <option value={OTHER_SKILL_VALUE}>+ Other (Add custom skill)...</option>
      </select>

      {isOther && (
        <div className="flex gap-2 mt-2">
          <input
            type="text"
            value={customVal}
            onChange={e => setCustomVal(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddCustom()
              }
            }}
            placeholder="Enter new skill (automatically saved to list)"
            className="input-field text-xs py-2 flex-1"
            autoFocus
          />
          <button
            type="button"
            onClick={handleAddCustom}
            className="bg-[#1e2670] hover:bg-[#161c54] text-white px-3 rounded-lg text-xs font-medium"
          >
            + Add
          </button>
        </div>
      )}

      {error && <p className="text-red-500 text-xs mt-1">▲ {error}</p>}
      <div className="flex flex-wrap gap-1.5 mt-2">
        {selected.map(skill => (
          <span key={skill} className={chipClassName}>
            <span>{skill}</span>
            {getProficiency && onChangeProficiency && (
              <select
                aria-label={`Proficiency level for ${skill}`}
                value={getProficiency(skill)}
                onChange={e => onChangeProficiency(skill, e.target.value)}
                className="bg-white/95 border border-blue-200 rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#1e2670] focus:outline-none cursor-pointer"
              >
                {PROFICIENCY.map(p => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            )}
            {getCredits && onChangeCredits && (
              <span className="inline-flex items-center gap-0.5 bg-white/95 border border-blue-200 rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#1e2670]">
                <span>🪙</span>
                <input
                  type="number"
                  min={5}
                  max={50}
                  aria-label={`Session fee for ${skill}`}
                  value={getCredits(skill)}
                  onChange={e => onChangeCredits(skill, Number(e.target.value))}
                  className="w-9 bg-transparent text-center font-bold focus:outline-none"
                />
                <span className="text-[10px] text-gray-500">SC</span>
              </span>
            )}
            <button type="button" onClick={() => onRemoveSkill(skill)} className={chipBtnClassName}>
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  )
}

export default function SkillProfile() {
  const navigate = useNavigate()
  const [skillOptions, setSkillOptions] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CUSTOM_SKILLS_STORAGE_KEY) || '[]')
      return mergeUniqueSkills([SKILLS_SUGGESTIONS, Array.isArray(saved) ? saved : []])
    } catch {
      return SKILLS_SUGGESTIONS
    }
  })
  const [offered, setOffered] = useState<{ skillName: string; proficiency: string; creditsPerSession: number }[]>([])
  const [wanted, setWanted] = useState<string[]>([])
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
        const [profileRes, catalogRes] = await Promise.all([
          api.get('/skills/profile'),
          api.get('/skills/catalog').catch(() => ({ data: { skills: [] } })),
        ])
        const data = profileRes.data
        const offeredNames = data.skillsOffered?.map((s: any) => s.skillName) || []
        const wantedNames = data.skillsWanted?.map((s: any) => s.skillName) || []
        const catalogSkills = Array.isArray(catalogRes.data?.skills) ? catalogRes.data.skills : []

        setSkillOptions(prev => mergeUniqueSkills([prev, catalogSkills, offeredNames, wantedNames]))

        if (data.bio) setBio(data.bio)
        if (data.creditsPerSession) setCreditsPerSession(String(data.creditsPerSession))
        if (data.skillsOffered?.length) {
          const fallbackRate = Number(data.creditsPerSession) || 10
          setOffered(
            data.skillsOffered.map((s: any) => ({
              skillName: s.skillName,
              proficiency: PROFICIENCY.includes(s.proficiency) ? s.proficiency : 'Intermediate',
              creditsPerSession:
                s.creditsPerSession !== undefined && Number(s.creditsPerSession) >= 5 && Number(s.creditsPerSession) <= 50
                  ? Number(s.creditsPerSession)
                  : fallbackRate,
            }))
          )
        }
        if (data.skillsWanted?.length) {
          setWanted(wantedNames)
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

  const saveCustomOption = (clean: string) => {
    setSkillOptions(prev => {
      const updated = mergeUniqueSkills([prev, [clean]])
      try {
        const customOnly = updated.filter(
          s => !SKILLS_SUGGESTIONS.some(def => def.toLowerCase() === s.toLowerCase())
        )
        localStorage.setItem(CUSTOM_SKILLS_STORAGE_KEY, JSON.stringify(customOnly))
      } catch {}
      return updated
    })
  }

  const addOfferedSkill = (rawVal: string) => {
    const clean = rawVal.trim()
    if (!clean) return
    const defaultSkillRate = Math.min(50, Math.max(5, parseInt(creditsPerSession) || 10))
    if (!offered.some(s => s.skillName.toLowerCase() === clean.toLowerCase())) {
      setOffered([...offered, { skillName: clean, proficiency: 'Intermediate', creditsPerSession: defaultSkillRate }])
    }
    saveCustomOption(clean)
  }

  const updateOfferedProficiency = (skillName: string, level: string) => {
    setOffered(prev =>
      prev.map(s => (s.skillName === skillName ? { ...s, proficiency: level } : s))
    )
  }

  const updateOfferedCredits = (skillName: string, fee: number) => {
    setOffered(prev =>
      prev.map(s => (s.skillName === skillName ? { ...s, creditsPerSession: Number.isFinite(fee) ? fee : 10 } : s))
    )
  }

  const removeOfferedSkill = (skillName: string) => {
    setOffered(offered.filter(s => s.skillName !== skillName))
  }

  const addWantedSkill = (rawVal: string) => {
    const clean = rawVal.trim()
    if (!clean) return
    if (!wanted.some(s => s.toLowerCase() === clean.toLowerCase())) {
      setWanted([...wanted, clean])
    }
    saveCustomOption(clean)
  }

  const removeWantedSkill = (val: string) => {
    setWanted(wanted.filter(s => s !== val))
  }

  const toggleDay = (day: string) => {
    setDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setServerError('')
    const err: Record<string, string> = {}
    if (offered.length === 0) err.offered = 'Please add at least 1 skill you can teach'
    else {
      const badFee = offered.find(s => !Number.isFinite(s.creditsPerSession) || s.creditsPerSession < 5 || s.creditsPerSession > 50)
      if (badFee) err.offered = `Session fee for "${badFee.skillName}" must be between 5 and 50 SkillCoins`
    }
    if (wanted.length === 0) err.wanted = 'Please add at least 1 skill you want to learn'
    if (days.length === 0) err.days = 'Please select at least 1 available day'
    const rate = parseInt(creditsPerSession)
    if (isNaN(rate) || rate < 5 || rate > 50) err.creditsPerSession = 'Session fee must be between 5 and 50 SkillCoins'
    setFieldErrors(err)
    if (Object.keys(err).length > 0) return

    setLoading(true)
    try {
      await api.post('/skills/profile', {
        skillsOffered: offered,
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

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Top Banner (matches Dashboard) */}
        <div className="card mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1e2670]">Set Up Your Skill Profile</h1>
            <p className="text-gray-500 text-sm mt-1">
              Choose skills you can teach with individual proficiency &amp; session fees, what you want to learn, and your weekly availability.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="btn-secondary text-sm self-start md:self-auto"
          >
            👤 View Profile
          </button>
        </div>

        {serverError && (
          <div className="bg-red-50 border border-red-300 text-red-600 rounded-xl p-3 mb-6 text-sm text-center font-medium">
            ▲ {serverError}
          </div>
        )}
        {success && (
          <div className="bg-green-50 border border-green-300 text-green-700 rounded-xl p-3 mb-6 text-sm text-center font-medium">
            ✅ Skill Profile saved! Redirecting to your profile...
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Skills Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <SkillPicker
                title="💡 Skills I Can Teach"
                helper="Set level & fee (5–50 SC) per skill"
                options={skillOptions}
                selected={offered.map(s => s.skillName)}
                chipClassName="inline-flex flex-wrap items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-2xl text-xs font-medium"
                chipBtnClassName="text-blue-400 hover:text-blue-700 ml-0.5 font-bold"
                error={fieldErrors.offered}
                getProficiency={name => offered.find(s => s.skillName === name)?.proficiency || 'Intermediate'}
                onChangeProficiency={updateOfferedProficiency}
                getCredits={name => offered.find(s => s.skillName === name)?.creditsPerSession ?? 10}
                onChangeCredits={updateOfferedCredits}
                onAddSkill={addOfferedSkill}
                onRemoveSkill={removeOfferedSkill}
              />
            </div>

            <div className="card">
              <SkillPicker
                title="🎯 Skills I Want to Learn"
                options={skillOptions}
                selected={wanted}
                chipClassName="inline-flex items-center gap-1 bg-orange-50 text-orange-700 border border-orange-200 px-3 py-1 rounded-full text-xs font-medium"
                chipBtnClassName="text-orange-400 hover:text-orange-700 ml-0.5 font-bold"
                error={fieldErrors.wanted}
                onAddSkill={addWantedSkill}
                onRemoveSkill={removeWantedSkill}
              />
            </div>
          </div>

          {/* Availability & Bio/Default Fee Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h2 className="text-sm font-bold text-[#1e2670] mb-2">📅 My Availability</h2>
              <label className="block text-xs font-medium text-gray-600 mb-2">Available Days</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {DAYS.map(day => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      days.includes(day)
                        ? 'bg-[#1e2670] text-white border-[#1e2670]'
                        : 'bg-white text-gray-600 border-gray-300 hover:border-[#1e2670]'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
              {fieldErrors.days && <p className="text-red-500 text-xs mb-3">▲ {fieldErrors.days}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Start Time (AM / PM)</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <select
                      aria-label="Start Hour"
                      value={timeFrom.hour}
                      onChange={e => setTimeFrom({ ...timeFrom, hour: e.target.value })}
                      className="input-field text-xs py-2 px-2"
                    >
                      {HOURS_12.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                    <select
                      aria-label="Start Minute"
                      value={timeFrom.minute}
                      onChange={e => setTimeFrom({ ...timeFrom, minute: e.target.value })}
                      className="input-field text-xs py-2 px-2"
                    >
                      {MINUTES_12.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <select
                      aria-label="Start AM or PM"
                      value={timeFrom.period}
                      onChange={e => setTimeFrom({ ...timeFrom, period: e.target.value as 'AM' | 'PM' })}
                      className="input-field text-xs py-2 px-2 font-semibold text-[#1e2670]"
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">End Time (AM / PM)</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <select
                      aria-label="End Hour"
                      value={timeTo.hour}
                      onChange={e => setTimeTo({ ...timeTo, hour: e.target.value })}
                      className="input-field text-xs py-2 px-2"
                    >
                      {HOURS_12.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                    <select
                      aria-label="End Minute"
                      value={timeTo.minute}
                      onChange={e => setTimeTo({ ...timeTo, minute: e.target.value })}
                      className="input-field text-xs py-2 px-2"
                    >
                      {MINUTES_12.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <select
                      aria-label="End AM or PM"
                      value={timeTo.period}
                      onChange={e => setTimeTo({ ...timeTo, period: e.target.value as 'AM' | 'PM' })}
                      className="input-field text-xs py-2 px-2 font-semibold text-[#1e2670]"
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="card space-y-4">
              <div>
                <h2 className="text-sm font-bold text-[#1e2670] mb-1">🪙 Default Session Fee</h2>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Default Credits per Session (5–50 SC; you can override per skill above)
                </label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={creditsPerSession}
                  onChange={e => setCreditsPerSession(e.target.value)}
                  className="input-field text-sm py-2"
                />
                {fieldErrors.creditsPerSession && <p className="text-red-500 text-xs mt-1">▲ {fieldErrors.creditsPerSession}</p>}
              </div>

              <div>
                <label className="block text-sm font-bold text-[#1e2670] mb-1">About You (optional)</label>
                <textarea
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  placeholder="Brief introduction about yourself..."
                  rows={3}
                  className="input-field text-sm resize-none"
                />
              </div>
            </div>
          </div>

          <div className="card flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-gray-500">
              All custom skills, per-skill proficiency levels, and session fees are saved directly to your SkillBarter profile.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto bg-[#1e2670] hover:bg-[#161c54] text-white font-semibold px-8 py-2.5 rounded-full transition-colors text-sm shadow-md disabled:opacity-60 whitespace-nowrap"
            >
              {loading ? 'Saving Profile...' : 'Save Profile & Continue →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
