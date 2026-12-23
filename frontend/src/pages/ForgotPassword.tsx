import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import PasswordInput from '../components/PasswordInput'

export default function ForgotPassword() {
  const navigate = useNavigate()
  const [step, setStep] = useState<'email' | 'reset'>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [demoOtp, setDemoOtp] = useState('')
  const [emailSent, setEmailSent] = useState(true)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setServerError('')
    const err: Record<string, string> = {}
    if (!email.trim()) err.email = 'Email address is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) err.email = 'Enter a valid email address'
    setErrors(err)
    if (Object.keys(err).length > 0) return

    setLoading(true)
    try {
      const res = await api.post('/auth/forgot-password', { email })
      setEmailSent(res.data.emailSent !== false)
      if (res.data.demoOtp) setDemoOtp(res.data.demoOtp)
      setStep('reset')
    } catch (err: any) {
      setServerError(
        err.response?.data?.error ||
          (err.response ? 'Could not process request' : 'Server is waking up or unreachable. Please wait 20 seconds and try again.')
      )
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setServerError('')
    const err: Record<string, string> = {}
    if (!otp.trim()) err.otp = 'Verification code is required'
    else if (!/^\d{6}$/.test(otp.trim())) err.otp = 'Enter the 6-digit verification code'

    if (!newPassword) err.newPassword = 'New password is required'
    else if (newPassword.length < 8) err.newPassword = 'Password must be at least 8 characters'
    else if (!/[A-Z]/.test(newPassword)) err.newPassword = 'Password must contain at least one uppercase letter'
    else if (!/[0-9]/.test(newPassword)) err.newPassword = 'Password must contain at least one number'

    if (!confirmPassword) err.confirmPassword = 'Please confirm your new password'
    else if (newPassword !== confirmPassword) err.confirmPassword = 'Passwords do not match'

    setErrors(err)
    if (Object.keys(err).length > 0) return

    setLoading(true)
    try {
      const res = await api.post('/auth/reset-password', {
        email,
        otp: otp.trim(),
        newPassword,
      })
      setSuccess(res.data.message || 'Password reset successfully!')
      setTimeout(() => navigate('/login'), 1800)
    } catch (err: any) {
      setServerError(err.response?.data?.error || 'Failed to reset password')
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
          <img
            src="/images/logo-wordmark.jpg"
            alt="SkillBarter"
            className="h-9 mx-auto object-contain mb-2"
          />
          <h1 className="text-xl font-bold text-[#1e2670]">Reset Your Password</h1>
          <p className="text-gray-500 text-xs mt-1">
            {step === 'email'
              ? 'Enter your registered email to receive a 6-digit verification code'
              : `Enter the verification code for ${email}`}
          </p>
        </div>

        {serverError && (
          <div className="bg-red-50 border border-red-300 text-red-600 rounded-lg p-2.5 mb-4 text-xs text-center font-medium">
            ▲ {serverError}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-300 text-green-700 rounded-lg p-2.5 mb-4 text-xs text-center font-medium">
            ✅ {success} Redirecting to login...
          </div>
        )}

        {step === 'email' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Registered Email Address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className={`input-field text-sm ${errors.email ? 'border-red-400 focus:ring-red-400' : ''}`}
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">▲ {errors.email}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1e2670] hover:bg-[#161c54] text-white font-semibold py-2.5 rounded-full transition-colors text-sm shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Sending Code...' : 'Send Reset Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            {demoOtp && (
              <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-lg p-3 text-xs text-center">
                {emailSent ? 'Verification Code (Dev Mode):' : 'Verification Code (use this code to reset):'}{' '}
                <span className="font-bold tracking-widest text-sm">{demoOtp}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">6-Digit Verification Code</label>
              <input
                type="text"
                maxLength={6}
                value={otp}
                onChange={e => setOtp(e.target.value)}
                placeholder="Enter 6-digit code"
                className={`input-field text-sm ${errors.otp ? 'border-red-400 focus:ring-red-400' : ''}`}
              />
              {errors.otp && <p className="text-red-500 text-xs mt-1">▲ {errors.otp}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">New Password</label>
              <PasswordInput
                value={newPassword}
                onChange={setNewPassword}
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                hasError={!!errors.newPassword}
                className="text-sm"
                ariaLabel="New Password"
              />
              {errors.newPassword && <p className="text-red-500 text-xs mt-1">▲ {errors.newPassword}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Confirm New Password</label>
              <PasswordInput
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="Re-enter new password"
                hasError={!!errors.confirmPassword}
                className="text-sm"
                ariaLabel="Confirm New Password"
              />
              {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">▲ {errors.confirmPassword}</p>}
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => { setStep('email'); setErrors({}); setServerError('') }}
                className="flex-1 btn-secondary rounded-full py-2.5 text-sm"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || !!success}
                className="flex-1 bg-[#1e2670] hover:bg-[#161c54] text-white font-semibold py-2.5 rounded-full transition-colors text-sm shadow-md disabled:opacity-60"
              >
                {loading ? 'Resetting...' : 'Reset Password'}
              </button>
            </div>
          </form>
        )}

        <p className="text-center text-xs text-gray-600 mt-5">
          Remembered your password?{' '}
          <Link to="/login" className="text-[#1e2670] hover:underline font-semibold">
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  )
}
