import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import Navbar from '../components/Navbar'

interface User {
  id: string
  name: string
  email: string
  role: string
  bio?: string
  creditsPerSession?: number
  compatibilityScore?: number
  isDirectSwap?: boolean
  averageRating?: number
  reviewCount?: number
  skillsOffered: { skillName: string; proficiency: string; creditsPerSession?: number }[]
  skillsWanted: { skillName: string }[]
}

export default function UserDirectory() {
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
  const [users, setUsers] = useState<User[]>([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [loading, setLoading] = useState(false)

  const fetchUsers = async (customSearch?: string, customRole?: string) => {
    setLoading(true)
    try {
      const s = customSearch !== undefined ? customSearch : search
      const r = customRole !== undefined ? customRole : roleFilter
      const params: Record<string, string> = {}
      if (s) params.search = s
      if (r) params.role = r
      const res = await api.get('/users', { params })
      setUsers((res.data.users || []).filter((u: User) => u.id !== currentUser.id))
    } catch {
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchUsers() }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    fetchUsers()
  }

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: "url('/images/auth-bg.jpg')" }}
    >
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="card mb-6">
          <h1 className="text-2xl font-bold text-[#1e2670] mb-1">User Directory &amp; Smart Matching</h1>
          <p className="text-sm text-gray-500 mb-5">
            Find mentors and direct skill-swap partners ranked by skill, availability &amp; rating compatibility
          </p>

          {/* Search & Filter */}
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, email, or skill..."
              className="input-field flex-1 text-sm"
            />
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="input-field sm:w-44 text-sm"
            >
              <option value="">All Roles</option>
              <option value="MENTOR">Mentor</option>
              <option value="LEARNER">Learner</option>
              <option value="BOTH">Both</option>
            </select>
            <button type="submit" className="btn-primary text-sm">Search</button>
            <button
              type="button"
              onClick={() => { setSearch(''); setRoleFilter(''); fetchUsers('', '') }}
              className="btn-secondary text-sm"
            >
              Clear
            </button>
          </form>
        </div>

        {/* Results */}
        {loading ? (
          <div className="card text-center py-16 text-gray-400">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="card text-center py-16">
            <p className="text-gray-500 text-lg font-medium">No users found</p>
            <p className="text-gray-400 text-sm mt-1">Try a different search term or register a second user to test</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {users.map(user => (
              <div key={user.id} className="card hover:shadow-xl transition-all flex flex-col justify-between">
                <div>
                  {/* Compatibility & Direct Swap Banner */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="bg-indigo-50 text-[#1e2670] border border-indigo-200 px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                      🎯 {user.compatibilityScore ?? 50}% Match
                    </span>
                    {user.isDirectSwap ? (
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                        🔄 Direct Swap Match
                      </span>
                    ) : (
                      <span className="text-[11px] text-amber-600 font-semibold">
                        ⭐ {user.reviewCount ? `${user.averageRating}/5 (${user.reviewCount})` : 'New'}
                      </span>
                    )}
                  </div>

                  {/* User Header */}
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#00b4ff] via-[#1e2670] to-[#8b2cf5] flex items-center justify-center text-white font-bold text-lg shadow-sm">
                        {user.name[0]?.toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">{user.name}</h3>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                          user.role === 'MENTOR' ? 'bg-blue-100 text-[#1e2670]' :
                          user.role === 'LEARNER' ? 'bg-emerald-100 text-emerald-700' :
                          'bg-purple-100 text-purple-700'
                        }`}>{user.role}</span>
                      </div>
                    </div>
                    <span className="bg-indigo-50 text-[#1e2670] border border-indigo-200 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap">
                      🪙 {(() => {
                        const fees = (user.skillsOffered || []).map(s => s.creditsPerSession ?? user.creditsPerSession ?? 10)
                        if (fees.length === 0) return `${user.creditsPerSession ?? 10} SC`
                        const minF = Math.min(...fees), maxF = Math.max(...fees)
                        return minF === maxF ? `${minF} SC` : `${minF}–${maxF} SC`
                      })()}
                    </span>
                  </div>

                  {user.bio && (
                    <p className="text-sm text-gray-500 mb-4 line-clamp-2">{user.bio}</p>
                  )}

                  {/* Skills Offered */}
                  {user.skillsOffered.length > 0 && (
                    <div className="mb-3">
                      <p className="text-[11px] font-bold text-[#1e2670] mb-1.5 uppercase tracking-wide">Can Teach</p>
                      <div className="flex flex-wrap gap-1.5">
                        {user.skillsOffered.slice(0, 3).map(s => (
                          <span key={s.skillName} className="bg-blue-50 text-blue-700 text-xs px-2.5 py-0.5 rounded-full border border-blue-200 font-medium">
                            {s.skillName} · {s.creditsPerSession ?? user.creditsPerSession ?? 10} SC
                          </span>
                        ))}
                        {user.skillsOffered.length > 3 && (
                          <span className="text-xs text-gray-400">+{user.skillsOffered.length - 3} more</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Skills Wanted */}
                  {user.skillsWanted.length > 0 && (
                    <div className="mb-4">
                      <p className="text-[11px] font-bold text-orange-600 mb-1.5 uppercase tracking-wide">Wants to Learn</p>
                      <div className="flex flex-wrap gap-1.5">
                        {user.skillsWanted.slice(0, 3).map(s => (
                          <span key={s.skillName} className="bg-orange-50 text-orange-700 text-xs px-2.5 py-0.5 rounded-full border border-orange-200 font-medium">
                            {s.skillName}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="space-y-2 pt-3 border-t border-indigo-100 mt-2">
                  <Link
                    to={`/users/${user.id}`}
                    className="block w-full text-center text-xs py-2 rounded-full border border-indigo-200 text-[#1e2670] hover:bg-indigo-50 font-semibold transition-colors"
                  >
                    👤 View Profile
                  </Link>
                  <div className="flex gap-2">
                    <Link
                      to={`/book-session/${user.id}`}
                      className="flex-1 bg-[#1e2670] hover:bg-[#161c54] text-white text-center text-xs font-semibold py-2 rounded-full transition-colors"
                    >
                      📅 Book
                    </Link>
                    <Link
                      to={`/proposals?to=${user.id}&toName=${encodeURIComponent(user.name)}`}
                      className="flex-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-center text-xs font-semibold py-2 rounded-full transition-colors"
                    >
                      🤝 Swap
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
