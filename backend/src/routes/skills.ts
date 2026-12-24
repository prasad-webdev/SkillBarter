import express from 'express'
import { authenticate, AuthRequest } from '../middleware/auth'
import User from '../models/User'

const router = express.Router()

const DEFAULT_SKILLS = [
  'Python', 'JavaScript', 'React', 'Node.js', 'TypeScript', 'Java', 'C++', 'SQL',
  'Machine Learning', 'Data Analysis', 'UI/UX Design', 'Figma', 'Photoshop',
  'Excel', 'Video Editing', 'Communication', 'Public Speaking', 'Digital Marketing',
]

// GET /api/skills/catalog — default + community-added skills for dropdowns
router.get('/catalog', authenticate, async (_req: AuthRequest, res) => {
  try {
    const [offeredNames, wantedNames] = await Promise.all([
      User.distinct('skillsOffered.skillName'),
      User.distinct('skillsWanted.skillName'),
    ])

    const seen = new Set<string>()
    const skills: string[] = []
    for (const raw of [...DEFAULT_SKILLS, ...offeredNames, ...wantedNames]) {
      const name = String(raw || '').trim()
      if (!name) continue
      const key = name.toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        skills.push(name)
      }
    }

    res.json({ skills })
  } catch (err) {
    console.error('Skill catalog error:', err)
    res.json({ skills: DEFAULT_SKILLS })
  }
})

// POST /api/skills/profile — save skills + availability + mentor session rate
router.post('/profile', authenticate, async (req: AuthRequest, res) => {
  try {
    const { skillsOffered, skillsWanted, availability, bio, creditsPerSession } = req.body
    const update: Record<string, any> = {}

    if (bio !== undefined) update.bio = bio
    let defaultRate = 10
    if (creditsPerSession !== undefined) {
      const rate = Number(creditsPerSession)
      if (!Number.isFinite(rate) || rate < 5 || rate > 50) {
        return res.status(400).json({ error: 'Credits per session must be between 5 and 50' })
      }
      defaultRate = Math.round(rate)
      update.creditsPerSession = defaultRate
    }
    if (Array.isArray(skillsOffered)) {
      const parsedOffered = []
      for (const s of skillsOffered) {
        const rawRate = s.creditsPerSession !== undefined ? Number(s.creditsPerSession) : defaultRate
        if (!Number.isFinite(rawRate) || rawRate < 5 || rawRate > 50) {
          return res.status(400).json({
            error: `Session fee for "${s.skillName}" must be between 5 and 50 SkillCoins`,
          })
        }
        parsedOffered.push({
          skillName: s.skillName,
          proficiency: s.proficiency || 'Intermediate',
          creditsPerSession: Math.round(rawRate),
        })
      }
      update.skillsOffered = parsedOffered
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
