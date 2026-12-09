import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import PasswordInput from '../components/PasswordInput'

export default function Login() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.email.trim()) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email'
    if (!form.password) e.password = 'Password is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setServerError('')
    if (!validate()) return
    setLoading(true)
    try {
      const res = await api.post('/auth/login', form)
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify(res.data.user))
      navigate('/dashboard')
    } catch (err: any) {
      setServerError(err.response?.data?.error || 'Invalid email or password. Please try again.')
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
          <h1 className="text-xl font-bold text-[#1e2670]">Welcome Back!</h1>
        </div>

        {serverError && (
          <div className="bg-red-50 border border-red-300 text-red-600 rounded-lg p-2.5 mb-4 text-xs text-center font-medium">
            ▲ {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
            <div className="flex items-center justify-between mt-1">
              <span>{errors.password && <span className="text-red-500 text-xs">▲ {errors.password}</span>}</span>
              <Link to="/forgot-password" className="text-xs text-[#1e2670] hover:underline font-medium">
                Forgot Password?
              </Link>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1e2670] hover:bg-[#161c54] text-white font-semibold py-2.5 rounded-full transition-colors text-sm shadow-md disabled:opacity-60 disabled:cursor-not-allowed mt-2"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-600 mt-5">
          Don't have an account?{' '}
          <Link to="/register" className="text-[#1e2670] hover:underline font-semibold">
            Register here
          </Link>
        </p>
      </div>
    </div>
  )
}
