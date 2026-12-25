import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/axios'
import Navbar from '../components/Navbar'
import PasswordInput from '../components/PasswordInput'
import { formatDisplayTime } from '../utils/time'

interface ReviewItem {
  id: string
  overall: number
  accuracy: number
  clarity: number
  punctuality: number
  comment?: string
  raterName: string
  createdAt: string
}

interface UserProfileData {
  id: string
  name: string
  email: string
  role: 'LEARNER' | 'MENTOR' | 'BOTH'
  bio?: string
  creditsPerSession?: number
  averageRating?: number
  reviewCount?: number
  skillsOffered: { skillName: string; proficiency: string; creditsPerSession?: number }[]
  skillsWanted: { skillName: string }[]
  availability: { day: string; timeFrom: string; timeTo: string }[]
}

export default function Profile() {
  const { userId } = useParams<{ userId?: string }>()
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}')
  const isOwnProfile = !userId || userId === storedUser.id

  const [profile, setProfile] = useState<UserProfileData | null>(null)
  const [reviews, setReviews] = useState<ReviewItem[]>([])
  const [walletBalance, setWalletBalance] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // Account edit form (own profile)
  const [editForm, setEditForm] = useState({ name: '', role: 'LEARNER', bio: '', creditsPerSession: '10' })
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileSuccess, setProfileSuccess] = useState('')
  const [profileError, setProfileError] = useState('')

  // Change password form (own profile)
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({})
  const [savingPw, setSavingPw] = useState(false)
  const [pwSuccess, setPwSuccess] = useState('')
  const [pwError, setPwError] = useState('')

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true)
      setLoadError('')
      try {
        if (isOwnProfile) {
          const [meRes, walletRes] = await Promise.all([
            api.get('/auth/me'),
            api.get('/wallet'),
          ])
          const u = meRes.data.user
          try {
            const detailRes = await api.get(`/users/${u.id}`)
            setProfile(detailRes.data.user)
            setReviews(detailRes.data.ratings || [])
          } catch {
            setProfile(u)
          }
          setEditForm({
            name: u.name || '',
            role: u.role || 'LEARNER',
            bio: u.bio || '',
            creditsPerSession: String(u.creditsPerSession ?? 10),
          })
          setWalletBalance(walletRes.data.wallet?.balance ?? 0)
        } else {
          const res = await api.get(`/users/${userId}`)
          setProfile(res.data.user)
          setReviews(res.data.ratings || [])
        }
      } catch (err: any) {
        setLoadError(err.response?.data?.error || 'Could not load profile')
      } finally {
        setLoading(false)
      }
    }
    loadProfile()
  }, [userId, isOwnProfile])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileSuccess('')
    setProfileError('')
    const err: Record<string, string> = {}
    if (!editForm.name.trim() || editForm.name.trim().length < 2) {
      err.name = 'Full name must be at least 2 characters'
    }
    const rate = parseInt(editForm.creditsPerSession)
    if (isNaN(rate) || rate < 5 || rate > 50) {
      err.creditsPerSession = 'Session fee must be between 5 and 50 credits'
    }
    setEditErrors(err)
    if (Object.keys(err).length > 0) return

    setSavingProfile(true)
    try {
      const res = await api.patch('/auth/profile', {
        name: editForm.name,
        role: editForm.role,
        bio: editForm.bio,
        creditsPerSession: rate,
      })
      const updated = res.data.user
      setProfile(updated)
      localStorage.setItem('user', JSON.stringify({
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
      }))
      setProfileSuccess('Profile details updated!')
    } catch (err: any) {
      setProfileError(err.response?.data?.error || 'Failed to update profile')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwSuccess('')
    setPwError('')
    const err: Record<string, string> = {}
    if (!pwForm.currentPassword) err.currentPassword = 'Current password is required'
    if (!pwForm.newPassword) err.newPassword = 'New password is required'
    else if (pwForm.newPassword.length < 8) err.newPassword = 'Must be at least 8 characters'
    else if (!/[A-Z]/.test(pwForm.newPassword)) err.newPassword = 'Must contain at least 1 uppercase letter'
    else if (!/[0-9]/.test(pwForm.newPassword)) err.newPassword = 'Must contain at least 1 number'

    if (!pwForm.confirmPassword) err.confirmPassword = 'Confirm your new password'
    else if (pwForm.newPassword !== pwForm.confirmPassword) err.confirmPassword = 'Passwords do not match'

    setPwErrors(err)
    if (Object.keys(err).length > 0) return

    setSavingPw(true)
    try {
      const res = await api.patch('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      })
      setPwSuccess(res.data.message || 'Password updated!')
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err: any) {
      setPwError(err.response?.data?.error || 'Failed to change password')
    } finally {
      setSavingPw(false)
    }
  }

  return (
    <div className="workspace-bg">
      <Navbar />

      <div className="max-w-4xl mx-auto px-6 py-8">
        {loading ? (
          <div className="card text-center py-12 text-gray-400">Loading profile...</div>
        ) : loadError || !profile ? (
          <div className="card text-center py-12">
            <p className="text-red-500 mb-4 font-medium">▲ {loadError || 'User not found'}</p>
            <Link to="/users" className="btn-primary text-sm inline-block">Back to User Directory</Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Profile Header Card */}
            <div className="card flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                <div className="w-16 h-16 shrink-0 rounded-full bg-gradient-to-br from-[#00b4ff] via-[#1e2670] to-[#8b2cf5] flex items-center justify-center text-white font-bold text-2xl shadow-md">
                  {profile.name[0]?.toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-bold text-[#1e2670] break-words">{profile.name}</h1>
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                      profile.role === 'MENTOR' ? 'bg-blue-100 text-[#1e2670]' :
                      profile.role === 'LEARNER' ? 'bg-emerald-100 text-emerald-700' :
                      'bg-purple-100 text-purple-700'
                    }`}>{profile.role}</span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-indigo-50 text-[#1e2670] border border-indigo-200">
                      🪙 {(() => {
                        const fees = (profile.skillsOffered || []).map(s => s.creditsPerSession ?? profile.creditsPerSession ?? 10)
                        if (fees.length === 0) return `${profile.creditsPerSession ?? 10} SC / session`
                        const minF = Math.min(...fees), maxF = Math.max(...fees)
                        return minF === maxF ? `${minF} SC / session` : `${minF}–${maxF} SC / session`
                      })()}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      ⭐ {profile.reviewCount ? `${profile.averageRating}/5 (${profile.reviewCount})` : 'New Member'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5 break-all">{profile.email}</p>
                  {profile.bio && <p className="text-sm text-gray-700 mt-2 break-words">{profile.bio}</p>}
                </div>
              </div>

              {isOwnProfile ? (
                <div className="flex items-center gap-3 shrink-0 flex-wrap">
                  {walletBalance !== null && (
                    <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2 text-center">
                      <p className="text-xs text-[#1e2670] font-semibold">Wallet</p>
                      <p className="text-lg font-bold text-[#1e2670]">{walletBalance} SC</p>
                    </div>
                  )}
                  <Link to="/skill-profile" className="btn-primary text-sm whitespace-nowrap">
                    ✏️ Edit Skills
                  </Link>
                </div>
              ) : (
                <div className="flex gap-2 shrink-0 flex-wrap">
                  <Link to={`/book-session/${profile.id}`} className="btn-primary text-sm">
                    📅 Book Session
                  </Link>
                  <Link to={`/proposals?to=${profile.id}&toName=${encodeURIComponent(profile.name)}`} className="btn-secondary text-sm">
                    🤝 Swap Skills
                  </Link>
                </div>
              )}
            </div>

            {/* Skills & Availability Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="card">
                <h2 className="font-bold text-[#1e2670] mb-3">💡 Skills Offered</h2>
                {profile.skillsOffered.length === 0 ? (
                  <p className="text-sm text-gray-400 italic">No skills offered listed yet</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {profile.skillsOffered.map((s) => (
                      <span key={s.skillName} className="bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-full text-xs font-semibold">
                        {s.skillName} <span className="text-blue-400">({s.proficiency} · {s.creditsPerSession ?? profile.creditsPerSession ?? 10} SC)</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="card">
                <h2 className="font-bold text-[#1e2670] mb-3">🎯 Skills Wanted</h2>
                {profile.skillsWanted.length === 0 ? (
                  <p className="text-sm text-gray-400 italic">No skills wanted listed yet</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {profile.skillsWanted.map((s) => (
                      <span key={s.skillName} className="bg-orange-50 text-orange-700 border border-orange-200 px-3 py-1 rounded-full text-xs font-semibold">
                        {s.skillName}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="card">
              <h2 className="font-bold text-[#1e2670] mb-3">📅 Weekly Availability</h2>
              {profile.availability.length === 0 ? (
                <p className="text-sm text-gray-400 italic">No availability set yet</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {profile.availability.map((a, i) => (
                    <span key={`${a.day}-${i}`} className="bg-indigo-50 text-[#1e2670] border border-indigo-200 px-3 py-1.5 rounded-lg text-xs font-medium">
                      <strong>{a.day}</strong>: {formatDisplayTime(a.timeFrom)} – {formatDisplayTime(a.timeTo)}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Own Profile Settings: Edit Account + Change Password */}
            {isOwnProfile && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Edit Account Details */}
                <form onSubmit={handleSaveProfile} className="card space-y-4">
                  <h2 className="font-bold text-[#1e2670]">Account Details</h2>
                  {profileError && <div className="bg-red-50 border border-red-300 text-red-600 rounded-lg p-2.5 text-xs">▲ {profileError}</div>}
                  {profileSuccess && <div className="bg-green-50 border border-green-300 text-green-700 rounded-lg p-2.5 text-xs font-medium">✅ {profileSuccess}</div>}

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                      className={`input-field text-sm ${editErrors.name ? 'border-red-400' : ''}`}
                    />
                    {editErrors.name && <p className="error-text">▲ {editErrors.name}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Role</label>
                    <select
                      value={editForm.role}
                      onChange={e => setEditForm({ ...editForm, role: e.target.value })}
                      className="input-field text-sm"
                    >
                      <option value="LEARNER">Learner</option>
                      <option value="MENTOR">Mentor</option>
                      <option value="BOTH">Both (Learner & Mentor)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Mentor Session Fee (5–50 SkillCoins)</label>
                    <input
                      type="number"
                      min={5}
                      max={50}
                      value={editForm.creditsPerSession}
                      onChange={e => setEditForm({ ...editForm, creditsPerSession: e.target.value })}
                      className={`input-field text-sm ${editErrors.creditsPerSession ? 'border-red-400' : ''}`}
                    />
                    {editErrors.creditsPerSession && <p className="error-text">▲ {editErrors.creditsPerSession}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Bio</label>
                    <textarea
                      rows={3}
                      value={editForm.bio}
                      onChange={e => setEditForm({ ...editForm, bio: e.target.value })}
                      placeholder="Write a short bio about yourself..."
                      className="input-field text-sm resize-none"
                    />
                  </div>

                  <button type="submit" disabled={savingProfile} className="w-full btn-primary py-2.5 text-sm disabled:opacity-60">
                    {savingProfile ? 'Saving...' : 'Save Account Details'}
                  </button>
                </form>

                {/* Change Password */}
                <form onSubmit={handleChangePassword} className="card space-y-4">
                  <h2 className="font-bold text-[#1e2670]">Change Password</h2>
                  {pwError && <div className="bg-red-50 border border-red-300 text-red-600 rounded-lg p-2.5 text-xs">▲ {pwError}</div>}
                  {pwSuccess && <div className="bg-green-50 border border-green-300 text-green-700 rounded-lg p-2.5 text-xs font-medium">✅ {pwSuccess}</div>}

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Current Password</label>
                    <PasswordInput
                      value={pwForm.currentPassword}
                      onChange={val => setPwForm({ ...pwForm, currentPassword: val })}
                      placeholder="Enter current password"
                      hasError={!!pwErrors.currentPassword}
                      className="text-sm"
                      ariaLabel="Current Password"
                    />
                    {pwErrors.currentPassword && <p className="error-text">▲ {pwErrors.currentPassword}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">New Password</label>
                    <PasswordInput
                      value={pwForm.newPassword}
                      onChange={val => setPwForm({ ...pwForm, newPassword: val })}
                      placeholder="Min 8 chars, 1 uppercase, 1 number"
                      hasError={!!pwErrors.newPassword}
                      className="text-sm"
                      ariaLabel="New Password"
                    />
                    {pwErrors.newPassword && <p className="error-text">▲ {pwErrors.newPassword}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Confirm New Password</label>
                    <PasswordInput
                      value={pwForm.confirmPassword}
                      onChange={val => setPwForm({ ...pwForm, confirmPassword: val })}
                      placeholder="Re-enter new password"
                      hasError={!!pwErrors.confirmPassword}
                      className="text-sm"
                      ariaLabel="Confirm New Password"
                    />
                    {pwErrors.confirmPassword && <p className="error-text">▲ {pwErrors.confirmPassword}</p>}
                  </div>

                  <button type="submit" disabled={savingPw} className="w-full btn-primary py-2.5 text-sm disabled:opacity-60">
                    {savingPw ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              </div>
            )}

            {/* Peer Reviews & Reputation */}
            <div className="card">
              <h2 className="font-bold text-[#1e2670] mb-3">
                ⭐ Reputation &amp; Reviews ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <p className="text-sm text-gray-400 italic">No session reviews yet</p>
              ) : (
                <div className="space-y-3">
                  {reviews.map(r => (
                    <div key={r.id} className="p-3.5 bg-indigo-50/50 border border-indigo-100 rounded-xl">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-sm text-gray-900">{r.raterName}</span>
                        <span className="text-xs font-bold text-amber-600">⭐ {r.overall}/5</span>
                      </div>
                      <p className="text-[11px] text-gray-500 mb-1">
                        Accuracy: {r.accuracy}/5 · Clarity: {r.clarity}/5 · Punctuality: {r.punctuality}/5
                      </p>
                      {r.comment && <p className="text-xs text-gray-700 italic">"{r.comment}"</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
