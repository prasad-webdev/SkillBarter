import express from 'express'
import mongoose from 'mongoose'
import { authenticate, AuthRequest } from '../middleware/auth'
import User from '../models/User'
import Rating from '../models/Rating'

const router = express.Router()

function localComputeMatch(currentUser: any, candidate: any) {
  const norm = (arr: any[], key = 'skillName') =>
    new Set((arr || []).map((x: any) => String(x?.[key] || '').trim().toLowerCase()).filter(Boolean))

  const myOffer = norm(currentUser?.skillsOffered)
  const myWant = norm(currentUser?.skillsWanted)
  const myDays = norm(currentUser?.availability, 'day')

  const candOffer = norm(candidate?.skillsOffered)
  const candWant = norm(candidate?.skillsWanted)
  const candDays = norm(candidate?.availability, 'day')

  const theyTeachMe = [...myWant].filter((s) => candOffer.has(s))
  const iTeachThem = [...myOffer].filter((s) => candWant.has(s))
  const isDirectSwap = theyTeachMe.length > 0 && iTeachThem.length > 0

  const skillScore = Math.min(
    (theyTeachMe.length / Math.max(myWant.size, 1)) * 0.6 +
      (iTeachThem.length / Math.max(candWant.size, 1)) * 0.4,
    1
  )
  const availOverlap =
    myDays.size && candDays.size
      ? [...myDays].filter((d) => candDays.has(d)).length / Math.max(myDays.size, 1)
      : 0.5
  const avgRating = Number(candidate?.averageRating || 0)
  const ratingScore = avgRating > 0 ? avgRating / 5 : 0.7
  const swapScore = isDirectSwap ? 1 : 0

  const total = Math.max(
    10,
    Math.min(100, Math.round((skillScore * 0.4 + availOverlap * 0.3 + ratingScore * 0.2 + swapScore * 0.1) * 100))
  )

  return {
    userId: candidate.id,
    compatibilityScore: total,
    isDirectSwap,
    matchedSkills: theyTeachMe,
    reciprocalSkills: iTeachThem,
  }
}

async function getCompatibilityMatches(currentUser: any, candidates: any[]) {
  if (!currentUser || candidates.length === 0) return new Map<string, any>()
  const flaskUrl = process.env.FLASK_MATCH_URL || 'http://127.0.0.1:5001/match'
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 1200)
    const resp = await fetch(flaskUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentUser, candidates }),
      signal: controller.signal,
    })
    clearTimeout(timer)
    if (resp.ok) {
      const data: any = await resp.json()
      const map = new Map<string, any>()
      for (const m of data.matches || []) {
        map.set(m.userId, m)
      }
      return map
    }
  } catch {
    // Fallback cleanly if Flask microservice is not running
  }

  const map = new Map<string, any>()
  for (const cand of candidates) {
    map.set(cand.id, localComputeMatch(currentUser, cand))
  }
  return map
}

// GET /api/users — search, filter & rank users with compatibility + ratings
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { search, role } = req.query
    const filter: Record<string, any> = {}

    if (role) {
      filter.role = role
    }
    if (search && typeof search === 'string' && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
      filter.$or = [
        { name: regex },
        { email: regex },
        { 'skillsOffered.skillName': regex },
      ]
    }

    const [currentUserDoc, usersDocs, ratingAgg] = await Promise.all([
      User.findById(req.userId!).select('-password -resetOtp -resetOtpExpires'),
      User.find(filter).select('-password -resetOtp -resetOtpExpires').sort({ createdAt: -1 }),
      Rating.aggregate([
        {
          $group: {
            _id: '$rateeId',
            averageRating: { $avg: '$overall' },
            reviewCount: { $sum: 1 },
          },
        },
      ]),
    ])

    const ratingMap = new Map<string, { averageRating: number; reviewCount: number }>()
    for (const r of ratingAgg) {
      ratingMap.set(r._id.toString(), {
        averageRating: Number(r.averageRating.toFixed(1)),
        reviewCount: r.reviewCount,
      })
    }

    const baseUsers = usersDocs.map((u) => {
      const json: any = u.toJSON()
      const stats = ratingMap.get(json.id) || { averageRating: 0, reviewCount: 0 }
      return { ...json, ...stats }
    })

    const matchMap = await getCompatibilityMatches(currentUserDoc?.toJSON(), baseUsers)
    const users = baseUsers
      .map((u) => {
        const match = matchMap.get(u.id) || {
          compatibilityScore: 50,
          isDirectSwap: false,
          matchedSkills: [],
        }
        return {
          ...u,
          compatibilityScore: match.compatibilityScore,
          isDirectSwap: match.isDirectSwap,
          matchedSkills: match.matchedSkills,
        }
      })
      .sort((a, b) => (b.compatibilityScore || 0) - (a.compatibilityScore || 0))

    res.json({ users })
  } catch (err) {
    console.error('Get users error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/users/:id — get single user profile + ratings
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'User not found' })
    }
    const [userDoc, ratings] = await Promise.all([
      User.findById(req.params.id).select('-password -resetOtp -resetOtpExpires'),
      Rating.find({ rateeId: req.params.id })
        .populate('raterId', 'name')
        .sort({ createdAt: -1 })
        .limit(10),
    ])
    if (!userDoc) return res.status(404).json({ error: 'User not found' })

    const reviewCount = ratings.length
    const averageRating =
      reviewCount > 0
        ? Number((ratings.reduce((sum, r) => sum + r.overall, 0) / reviewCount).toFixed(1))
        : 0

    const formattedRatings = ratings.map((r) => {
      const raterDoc = r.raterId as any
      return {
        id: r.id,
        overall: r.overall,
        accuracy: r.accuracy,
        clarity: r.clarity,
        punctuality: r.punctuality,
        comment: r.comment,
        raterName: raterDoc?.name || 'Peer',
        createdAt: r.createdAt,
      }
    })

    res.json({
      user: {
        ...userDoc.toJSON(),
        averageRating,
        reviewCount,
      },
      ratings: formattedRatings,
    })
  } catch (err) {
    console.error('Get user error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
