import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import PasswordInput from '../components/PasswordInput'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = 'Full name is required'
    else if (form.name.trim().length < 3) e.name = 'Name must be at least 3 characters'

    if (!form.email.trim()) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address'

    if (!form.password) e.password = 'Password is required'
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters'
    else if (!/[A-Z]/.test(form.password)) e.password = 'Password must contain at least one uppercase letter'
    else if (!/[0-9]/.test(form.password)) e.password = 'Password must contain at least one number'

    if (!form.confirmPassword) e.confirmPassword = 'Please confirm your password'
    else if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match'

    if (!form.role) e.role = 'Please select a role'

    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setServerError('')
    if (!validate()) return
    setLoading(true)
    try {
      const res = await api.post('/auth/register', {
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
      })
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify(res.data.user))
      navigate('/skill-profile')
    } catch (err: any) {
      setServerError(err.response?.data?.error || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat flex items-center justify-center p-4"
      style={{ backgroundImage: "url('/images/auth-bg.jpg')" }}
    >
      <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl border border-white/70 w-full max-w-md p-8">
        <div className="text-center mb-6">
          <Link to="/" className="inline-block">
            <img
              src="/images/logo-wordmark.jpg"
              alt="SkillBarter"
              className="h-9 mx-auto object-contain mb-2"
            />
          </Link>
          <h1 className="text-xl font-bold text-[#1e2670]">Create Your Account</h1>
        </div>

        {serverError && (
          <div className="bg-red-50 border border-red-300 text-red-600 rounded-lg p-3 mb-4 text-sm text-center">
            ▲ {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="Enter your full name"
              className={`input-field text-sm ${errors.name ? 'border-red-400 focus:ring-red-400' : ''}`}
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">▲ {errors.name}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Email Address</label>
            <input
              type="email"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              placeholder="Enter your email address"
              className={`input-field text-sm ${errors.email ? 'border-red-400 focus:ring-red-400' : ''}`}
            />
            {errors.email && <p className="text-red-500 text-xs mt-1">▲ {errors.email}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Password</label>
            <PasswordInput
              value={form.password}
              onChange={val => setForm({ ...form, password: val })}
              placeholder="Enter password (min 8 characters)"
              hasError={!!errors.password}
              className="text-sm"
            />
            {errors.password && <p className="text-red-500 text-xs mt-1">▲ {errors.password}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Confirm Password</label>
            <PasswordInput
              value={form.confirmPassword}
              onChange={val => setForm({ ...form, confirmPassword: val })}
              placeholder="Re-enter your password"
              hasError={!!errors.confirmPassword}
              className="text-sm"
              ariaLabel="Confirm Password"
            />
            {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">▲ {errors.confirmPassword}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Role</label>
            <select
              value={form.role}
              onChange={e => setForm({ ...form, role: e.target.value })}
              className={`input-field text-sm ${errors.role ? 'border-red-400 focus:ring-red-400' : ''}`}
            >
              <option value="">Select Role</option>
              <option value="LEARNER">Learner</option>
              <option value="MENTOR">Mentor</option>
              <option value="BOTH">Both (Learner & Mentor)</option>
            </select>
            {errors.role && <p className="text-red-500 text-xs mt-1">▲ {errors.role}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1e2670] hover:bg-[#161c54] text-white font-semibold py-2.5 rounded-full transition-colors text-sm shadow-md disabled:opacity-60 disabled:cursor-not-allowed mt-2"
          >
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-600 mt-5">
          Already have an account?{' '}
          <Link to="/login" className="text-[#1e2670] hover:underline font-semibold">
            Login here
          </Link>
        </p>
      </div>
    </div>
  )
}
