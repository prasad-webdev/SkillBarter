import express from 'express'
import { authenticate, AuthRequest } from '../middleware/auth'
import User from '../models/User'

const router = express.Router()

// POST /api/skills/profile — save skills + availability + mentor session rate
router.post('/profile', authenticate, async (req: AuthRequest, res) => {
  try {
    const { skillsOffered, skillsWanted, availability, bio, creditsPerSession } = req.body
    const update: Record<string, any> = {}

    if (bio !== undefined) update.bio = bio
    if (creditsPerSession !== undefined) {
      const rate = Number(creditsPerSession)
      if (!Number.isFinite(rate) || rate < 5 || rate > 50) {
        return res.status(400).json({ error: 'Credits per session must be between 5 and 50' })
      }
      update.creditsPerSession = Math.round(rate)
    }
    if (Array.isArray(skillsOffered)) {
      update.skillsOffered = skillsOffered.map((s: any) => ({
        skillName: s.skillName,
        proficiency: s.proficiency || 'Intermediate',
      }))
    }
    if (Array.isArray(skillsWanted)) {
      update.skillsWanted = skillsWanted.map((s: any) => ({
        skillName: s.skillName,
      }))
    }
    if (Array.isArray(availability)) {
      update.availability = availability.map((a: any) => ({
        day: a.day,
        timeFrom: a.timeFrom,
        timeTo: a.timeTo,
      }))
    }

    await User.findByIdAndUpdate(req.userId!, { $set: update })
    res.json({ message: 'Skill profile updated successfully' })
  } catch (err) {
    console.error('Skills profile error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/skills/profile — get my skill profile
router.get('/profile', authenticate, async (req: AuthRequest, res) => {
  try {
    const user = await User.findById(req.userId!).select('bio creditsPerSession skillsOffered skillsWanted availability')
    if (!user) return res.status(404).json({ error: 'User not found' })
    res.json({
      bio: user.bio,
      creditsPerSession: user.creditsPerSession ?? 10,
      skillsOffered: user.skillsOffered,
      skillsWanted: user.skillsWanted,
      availability: user.availability,
    })
  } catch (err) {
    console.error('Get skill profile error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
