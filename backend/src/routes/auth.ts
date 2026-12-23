import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { authenticate, AuthRequest } from '../middleware/auth'
import User from '../models/User'
import Wallet from '../models/Wallet'
import { sendEmail, escapeHtml } from '../utils/mailer'

const router = express.Router()

function validatePasswordStrength(password: string): string | null {
  if (!password || password.length < 8) return 'Password must be at least 8 characters'
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter'
  if (!/[0-9]/.test(password)) return 'Password must contain at least one number'
  return null
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' })
    }
    const pwError = validatePasswordStrength(password)
    if (pwError) {
      return res.status(400).json({ error: pwError })
    }

    const normalizedEmail = email.trim().toLowerCase()
    const existing = await User.findOne({ email: normalizedEmail })
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' })
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: role || 'LEARNER',
    })

    await Wallet.create({ userId: user._id, balance: 50 })

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET || 'skillbarter_secret_2026',
      { expiresIn: '7d' }
    )

    res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    })
  } catch (err) {
    console.error('Register error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET || 'skillbarter_secret_2026',
      { expiresIn: '7d' }
    )

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    })
  } catch (err) {
    console.error('Login error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/auth/forgot-password — generate 6-digit reset OTP
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' })
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
    if (!user) {
      return res.status(404).json({ error: 'No account found with this email address' })
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    user.resetOtp = otp
    user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
    await user.save()

    const emailSent = await sendEmail({
      to: user.email,
      subject: 'Your SkillBarter Password Reset Code',
      text: `Hi ${user.name},\n\nYour SkillBarter verification code is: ${otp}\nThis code expires in 10 minutes.\n`,
      html: `<p>Hi <strong>${escapeHtml(user.name)}</strong>,</p><p>Your SkillBarter password reset verification code is:</p><h2 style="color:#1e2670;letter-spacing:4px;">${otp}</h2><p>This code expires in 10 minutes.</p>`,
    })

    if (!emailSent && process.env.NODE_ENV === 'production') {
      user.resetOtp = null
      user.resetOtpExpires = null
      await user.save()
      return res.status(503).json({
        error: 'Unable to send verification email right now. Please try again shortly.',
      })
    }

    res.json({
      message: 'Verification code sent to your email (valid for 10 minutes).',
      emailSent,
      ...(process.env.NODE_ENV !== 'production' ? { demoOtp: otp } : {}),
    })
  } catch (err) {
    console.error('Forgot password error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/auth/reset-password — verify OTP and set new password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email, verification code, and new password are required' })
    }
    const pwError = validatePasswordStrength(newPassword)
    if (pwError) {
      return res.status(400).json({ error: pwError })
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
    if (!user || !user.resetOtp || !user.resetOtpExpires) {
      return res.status(400).json({ error: 'Invalid or expired reset code' })
    }
    if (user.resetOtp !== otp.trim() || user.resetOtpExpires < new Date()) {
      return res.status(400).json({ error: 'Invalid or expired reset code' })
    }

    user.password = await bcrypt.hash(newPassword, 10)
    user.resetOtp = null
    user.resetOtpExpires = null
    await user.save()

    res.json({ message: 'Password reset successfully! You can now login.' })
  } catch (err) {
    console.error('Reset password error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/auth/me — get current authenticated user's full profile
router.get('/me', authenticate, async (req: AuthRequest, res) => {
  try {
    const user = await User.findById(req.userId!).select('-password -resetOtp -resetOtpExpires')
    if (!user) return res.status(404).json({ error: 'User not found' })
    res.json({ user })
  } catch (err) {
    console.error('Get me error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PATCH /api/auth/profile — update name, role, bio, creditsPerSession
router.patch('/profile', authenticate, async (req: AuthRequest, res) => {
  try {
    const { name, role, bio, creditsPerSession } = req.body
    const update: Record<string, any> = {}

    if (name !== undefined) {
      if (!name.trim() || name.trim().length < 2) {
        return res.status(400).json({ error: 'Name must be at least 2 characters' })
      }
      update.name = name.trim()
    }
    if (role !== undefined) {
      if (!['LEARNER', 'MENTOR', 'BOTH'].includes(role)) {
        return res.status(400).json({ error: 'Invalid role' })
      }
      update.role = role
    }
    if (bio !== undefined) {
      update.bio = bio.trim()
    }
    if (creditsPerSession !== undefined) {
      const rate = Number(creditsPerSession)
      if (!Number.isFinite(rate) || rate < 5 || rate > 50) {
        return res.status(400).json({ error: 'Credits per session must be between 5 and 50' })
      }
      update.creditsPerSession = Math.round(rate)
    }

    const user = await User.findByIdAndUpdate(
      req.userId!,
      { $set: update },
      { new: true }
    ).select('-password -resetOtp -resetOtpExpires')

    if (!user) return res.status(404).json({ error: 'User not found' })
    res.json({ user, message: 'Profile updated successfully' })
  } catch (err) {
    console.error('Update profile error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PATCH /api/auth/change-password — change password when logged in
router.patch('/change-password', authenticate, async (req: AuthRequest, res) => {
  try {
    const { currentPassword, newPassword } = req.body
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password are required' })
    }
    const pwError = validatePasswordStrength(newPassword)
    if (pwError) {
      return res.status(400).json({ error: pwError })
    }

    const user = await User.findById(req.userId!)
    if (!user) return res.status(404).json({ error: 'User not found' })

    const valid = await bcrypt.compare(currentPassword, user.password)
    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect' })
    }

    user.password = await bcrypt.hash(newPassword, 10)
    await user.save()
    res.json({ message: 'Password updated successfully!' })
  } catch (err) {
    console.error('Change password error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
