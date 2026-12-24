import express from 'express'
import mongoose from 'mongoose'
import { authenticate, AuthRequest } from '../middleware/auth'
import Session from '../models/Session'
import Escrow from '../models/Escrow'
import Wallet from '../models/Wallet'
import Transaction from '../models/Transaction'
import Notification from '../models/Notification'
import Proposal from '../models/Proposal'
import Rating from '../models/Rating'
import User from '../models/User'
import { sendEmail, escapeHtml } from '../utils/mailer'

const router = express.Router()

// POST /api/sessions — book a credit session (escrow) OR schedule a 0-credit accepted swap
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { mentorId, skill, scheduledAt, notes, proposalId } = req.body
    const learnerId = req.userId!

    if (!mentorId || !skill || !scheduledAt) {
      return res.status(400).json({ error: 'Missing required fields' })
    }
    if (!mongoose.Types.ObjectId.isValid(mentorId)) {
      return res.status(400).json({ error: 'Invalid mentor ID' })
    }
    if (learnerId === mentorId) {
      return res.status(400).json({ error: 'You cannot book a session with yourself' })
    }

    const [mentor, learner] = await Promise.all([
      User.findById(mentorId).select('name email creditsPerSession skillsOffered'),
      User.findById(learnerId).select('name email'),
    ])
    if (!mentor) {
      return res.status(404).json({ error: 'Mentor not found' })
    }

    let isSwap = false
    if (proposalId) {
      if (!mongoose.Types.ObjectId.isValid(proposalId)) {
        return res.status(400).json({ error: 'Invalid proposal ID' })
      }
      const proposal = await Proposal.findById(proposalId)
      if (!proposal || proposal.status !== 'ACCEPTED') {
        return res.status(400).json({ error: 'Only accepted swap proposals can schedule a free swap session' })
      }
      const participants = [proposal.senderId.toString(), proposal.receiverId.toString()]
      if (!participants.includes(learnerId) || !participants.includes(mentorId)) {
        return res.status(403).json({ error: 'You are not part of this swap proposal' })
      }
      isSwap = true
    }

    const matchedSkill = (mentor.skillsOffered || []).find(
      (s) => s.skillName.trim().toLowerCase() === String(skill).trim().toLowerCase()
    )
    const credits = isSwap ? 0 : (matchedSkill?.creditsPerSession ?? mentor.creditsPerSession ?? 10)
    let updatedWallet: any = null

    if (!isSwap) {
      updatedWallet = await Wallet.findOneAndUpdate(
        { userId: learnerId, balance: { $gte: credits } },
        { $inc: { balance: -credits } },
        { new: true }
      )

      if (!updatedWallet) {
        const currentWallet = await Wallet.findOne({ userId: learnerId })
        return res.status(400).json({
          error: `Insufficient credits. You have ${currentWallet?.balance || 0} credits`,
        })
      }
    }

    try {
      const session = await Session.create({
        skill,
        scheduledAt: new Date(scheduledAt),
        creditsUsed: credits,
        isSwap,
        proposalId: isSwap ? proposalId : null,
        notes: notes || null,
        mentorId,
        learnerId,
        status: 'PENDING',
      })

      if (!isSwap) {
        await Escrow.create({
          amount: credits,
          sessionId: session._id,
          status: 'HELD',
        })

        await Transaction.create({
          type: 'DEBIT',
          amount: credits,
          description: `Session booked: ${skill} (held in escrow)`,
          walletId: updatedWallet._id,
        })
      }

      const learnerName = learner?.name || 'A learner'
      await Notification.create({
        userId: mentorId,
        message: isSwap
          ? `${learnerName} scheduled your free Skill Swap session for "${skill}"!`
          : `${learnerName} booked a session for "${skill}" (${credits} SC in escrow).`,
        type: 'SESSION',
      })

      if (mentor.email) {
        void sendEmail({
          to: mentor.email,
          subject: `New ${isSwap ? 'Skill Swap ' : ''}Session Booked: ${skill} — SkillBarter`,
          text: `Hi ${mentor.name},\n\n${learnerName} scheduled a session with you for "${skill}" on ${new Date(scheduledAt).toLocaleString()}.\nOpen SkillBarter Dashboard to share your Meet link.\n`,
          html: `<p>Hi <strong>${escapeHtml(mentor.name)}</strong>,</p><p><strong>${escapeHtml(learnerName)}</strong> booked a ${isSwap ? 'free Skill Swap ' : ''}session for <strong>${escapeHtml(skill)}</strong> (${isSwap ? '0 SC Swap' : `${credits} SC held in escrow`}).</p><p>Open <strong>SkillBarter → Dashboard</strong> to paste your Meet link.</p>`,
        })
      }

      res.status(201).json({
        session,
        message: isSwap
          ? 'Free Skill Swap session scheduled!'
          : 'Session booked! Credits held in escrow.',
      })
    } catch (innerErr) {
      if (!isSwap && credits > 0) {
        await Wallet.findOneAndUpdate({ userId: learnerId }, { $inc: { balance: credits } })
      }
      throw innerErr
    }
  } catch (err) {
    console.error('Book session error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/sessions — get my sessions
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!
    const rawSessions = await Session.find({
      $or: [{ mentorId: userId }, { learnerId: userId }],
    })
      .populate('mentorId', 'name')
      .populate('learnerId', 'name')
      .sort({ scheduledAt: -1 })

    const sessionIds = rawSessions.map((s) => s._id)
    const [escrows, myRatings] = await Promise.all([
      Escrow.find({ sessionId: { $in: sessionIds } }),
      Rating.find({ sessionId: { $in: sessionIds }, raterId: userId }).select('sessionId'),
    ])

    const escrowBySessionId = new Map(escrows.map((e) => [e.sessionId.toString(), e.toJSON()]))
    const ratedSessionIds = new Set(myRatings.map((r) => r.sessionId.toString()))

    const sessions = rawSessions.map((s) => {
      const mentorDoc = s.mentorId as any
      const learnerDoc = s.learnerId as any
      return {
        id: s.id,
        skill: s.skill,
        scheduledAt: s.scheduledAt,
        creditsUsed: s.creditsUsed,
        isSwap: Boolean(s.isSwap),
        mentorConfirmed: Boolean(s.mentorConfirmed),
        learnerConfirmed: Boolean(s.learnerConfirmed),
        status: s.status,
        notes: s.notes,
        meetingLink: s.meetingLink,
        mentorId: mentorDoc?._id?.toString() || mentorDoc?.id,
        learnerId: learnerDoc?._id?.toString() || learnerDoc?.id,
        mentor: mentorDoc ? { id: mentorDoc._id?.toString() || mentorDoc.id, name: mentorDoc.name } : undefined,
        learner: learnerDoc ? { id: learnerDoc._id?.toString() || learnerDoc.id, name: learnerDoc.name } : undefined,
        escrow: escrowBySessionId.get(s.id) || null,
        ratedByMe: ratedSessionIds.has(s.id),
        messages: (s.messages || []).map((m: any) => ({
          id: m._id?.toString(),
          senderId: m.senderId?.toString(),
          senderName: m.senderName,
          senderRole: m.senderRole,
          category: m.category,
          text: m.text,
          createdAt: m.createdAt,
        })),
        createdAt: s.createdAt,
      }
    })

    res.json({ sessions, currentUserId: userId })
  } catch (err) {
    console.error('Get sessions error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PATCH /api/sessions/:id/meeting-link — mentor (or either peer swapper) adds meeting link
router.patch('/:id/meeting-link', authenticate, async (req: AuthRequest, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Session not found' })
    }
    const { meetingLink } = req.body
    if (!meetingLink || typeof meetingLink !== 'string' || !/^https?:\/\/.+/i.test(meetingLink.trim())) {
      return res.status(400).json({ error: 'Please enter a valid meeting URL starting with https:// or http://' })
    }
    const session = await Session.findById(req.params.id)
    if (!session) return res.status(404).json({ error: 'Session not found' })

    const userId = req.userId!
    const isMentor = session.mentorId.toString() === userId
    const isLearner = session.learnerId.toString() === userId

    if (session.isSwap) {
      if (!isMentor && !isLearner) {
        return res.status(403).json({ error: 'Only swap participants can add the meeting link' })
      }
    } else if (!isMentor) {
      return res.status(403).json({ error: 'Only mentor can add meeting link' })
    }

    if (session.status === 'COMPLETED' || session.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Cannot update a finished or cancelled session' })
    }

    const cleanLink = meetingLink.trim()
    session.meetingLink = cleanLink
    session.status = 'CONFIRMED'
    await session.save()

    const recipientId = isMentor ? session.learnerId : session.mentorId
    const [senderUser, recipientUser] = await Promise.all([
      User.findById(userId).select('name'),
      User.findById(recipientId).select('name email'),
    ])
    const senderName = senderUser?.name || (isMentor ? 'Your mentor' : 'Your swap partner')

    await Notification.create({
      userId: recipientId,
      message: `${senderName} shared the online meeting link for "${session.skill}": ${cleanLink}`,
      type: 'SESSION',
    })

    if (recipientUser?.email) {
      void sendEmail({
        to: recipientUser.email,
        subject: `🎥 Meeting Link Shared for "${session.skill}" — SkillBarter`,
        text: `Hi ${recipientUser.name},\n\n${senderName} shared the online meeting link for "${session.skill}":\n${cleanLink}\n\nYou can also click "Join Meet" anytime on your SkillBarter Dashboard.\n`,
        html: `<p>Hi <strong>${escapeHtml(recipientUser.name)}</strong>,</p><p><strong>${escapeHtml(senderName)}</strong> shared the online meeting link for <strong>${escapeHtml(session.skill)}</strong>:</p><p><a href="${escapeHtml(cleanLink)}" style="color:#1e2670;font-weight:bold;">${escapeHtml(cleanLink)}</a></p><p>You can also click <strong>🎥 Join Meet</strong> inside <strong>SkillBarter → Dashboard</strong>.</p>`,
      })
    }

    res.json({ session, message: 'Meeting link shared!' })
  } catch (err) {
    console.error('Meeting link error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PATCH /api/sessions/:id/complete — mutual post-session confirmation & escrow release
router.patch('/:id/complete', authenticate, async (req: AuthRequest, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Session not found' })
    }
    const existing = await Session.findById(req.params.id)
    if (!existing) return res.status(404).json({ error: 'Session not found' })

    const userId = req.userId!
    const isMentor = existing.mentorId.toString() === userId
    const isLearner = existing.learnerId.toString() === userId
    if (!isMentor && !isLearner) {
      return res.status(403).json({ error: 'Only session participants can confirm completion' })
    }
    if (existing.status === 'COMPLETED') {
      return res.status(400).json({ error: 'Session already completed' })
    }
    if (existing.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Cannot complete a cancelled session' })
    }

    const confirmField = isMentor ? { mentorConfirmed: true } : { learnerConfirmed: true }
    const updated = await Session.findOneAndUpdate(
      { _id: req.params.id, status: { $in: ['PENDING', 'CONFIRMED'] } },
      { $set: { ...confirmField, status: 'CONFIRMED' } },
      { new: true }
    )

    if (!updated) {
      return res.status(400).json({ error: 'Session already finalized' })
    }

    const bothConfirmed = updated.mentorConfirmed && updated.learnerConfirmed

    if (!bothConfirmed) {
      const otherUserId = isMentor ? updated.learnerId : updated.mentorId
      const roleLabel = isMentor ? 'Mentor' : 'Learner'
      await Notification.create({
        userId: otherUserId,
        message: `${roleLabel} confirmed completion for "${updated.skill}". Click Confirm Complete on your Dashboard to finish!`,
        type: 'SESSION',
      })
      return res.json({
        session: updated,
        message: 'Confirmed by you! Waiting for your partner to also confirm completion to release escrow.',
      })
    }

    // Both confirmed — atomically finalize and release escrow
    const finalized = await Session.findOneAndUpdate(
      { _id: req.params.id, status: { $ne: 'COMPLETED' } },
      { $set: { status: 'COMPLETED' } },
      { new: true }
    )
    if (!finalized) {
      return res.status(400).json({ error: 'Session already completed' })
    }

    if (!finalized.isSwap && finalized.creditsUsed > 0) {
      await Escrow.findOneAndUpdate(
        { sessionId: finalized._id, status: 'HELD' },
        { $set: { status: 'RELEASED' } }
      )

      const mentorWallet = await Wallet.findOneAndUpdate(
        { userId: finalized.mentorId },
        { $inc: { balance: finalized.creditsUsed } },
        { new: true }
      )

      if (mentorWallet) {
        await Transaction.create({
          type: 'CREDIT',
          amount: finalized.creditsUsed,
          description: `Payment for session: ${finalized.skill}`,
          walletId: mentorWallet._id,
        })
      }

      const mentorUser = await User.findById(finalized.mentorId).select('name email')
      await Notification.create({
        userId: finalized.mentorId,
        message: `Session "${finalized.skill}" completed! ${finalized.creditsUsed} credits released to your wallet.`,
        type: 'PAYMENT',
      })
      if (mentorUser?.email) {
        void sendEmail({
          to: mentorUser.email,
          subject: `🎉 +${finalized.creditsUsed} SkillCoins Released — SkillBarter`,
          text: `Hi ${mentorUser.name},\n\nBoth parties confirmed completion of "${finalized.skill}". ${finalized.creditsUsed} SkillCoins have been released from escrow into your wallet!\n`,
          html: `<p>Hi <strong>${escapeHtml(mentorUser.name)}</strong>,</p><p>Session <strong>${escapeHtml(finalized.skill)}</strong> is complete! <strong>${finalized.creditsUsed} SkillCoins</strong> have been released from escrow to your wallet.</p>`,
        })
      }
    } else {
      await Notification.create({
        userId: finalized.mentorId,
        message: `Skill Swap session "${finalized.skill}" completed! Don't forget to rate each other.`,
        type: 'SESSION',
      })
    }

    await Notification.create({
      userId: finalized.learnerId,
      message: `Session "${finalized.skill}" completed! You can now leave a rating on your Dashboard.`,
      type: 'SESSION',
    })

    res.json({
      session: finalized,
      message: finalized.isSwap
        ? 'Both confirmed! Skill Swap session completed.'
        : 'Both confirmed! Session completed & credits released to mentor.',
    })
  } catch (err) {
    console.error('Complete session error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PATCH /api/sessions/:id/cancel — cancel session & refund held escrow to learner
router.patch('/:id/cancel', authenticate, async (req: AuthRequest, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Session not found' })
    }
    const existing = await Session.findById(req.params.id)
    if (!existing) return res.status(404).json({ error: 'Session not found' })

    const userId = req.userId!
    const isMentor = existing.mentorId.toString() === userId
    const isLearner = existing.learnerId.toString() === userId
    if (!isMentor && !isLearner) {
      return res.status(403).json({ error: 'Only session participants can cancel' })
    }

    const cancelled = await Session.findOneAndUpdate(
      { _id: req.params.id, status: { $in: ['PENDING', 'CONFIRMED'] } },
      { $set: { status: 'CANCELLED' } },
      { new: true }
    )
    if (!cancelled) {
      return res.status(400).json({ error: 'Only pending or confirmed sessions can be cancelled' })
    }

    if (!cancelled.isSwap && cancelled.creditsUsed > 0) {
      const refundedEscrow = await Escrow.findOneAndUpdate(
        { sessionId: cancelled._id, status: 'HELD' },
        { $set: { status: 'REFUNDED' } },
        { new: true }
      )
      if (refundedEscrow) {
        const learnerWallet = await Wallet.findOneAndUpdate(
          { userId: cancelled.learnerId },
          { $inc: { balance: cancelled.creditsUsed } },
          { new: true }
        )
        if (learnerWallet) {
          await Transaction.create({
            type: 'CREDIT',
            amount: cancelled.creditsUsed,
            description: `Escrow refunded for cancelled session: ${cancelled.skill}`,
            walletId: learnerWallet._id,
          })
        }
      }
    }

    const otherUserId = isMentor ? cancelled.learnerId : cancelled.mentorId
    const [otherUser, actorUser] = await Promise.all([
      User.findById(otherUserId).select('name email'),
      User.findById(userId).select('name'),
    ])

    await Notification.create({
      userId: otherUserId,
      message: `${actorUser?.name || 'Partner'} cancelled the session "${cancelled.skill}".${!cancelled.isSwap && cancelled.creditsUsed > 0 ? ' Escrow credits were refunded to the learner.' : ''}`,
      type: 'PAYMENT',
    })

    if (otherUser?.email) {
      void sendEmail({
        to: otherUser.email,
        subject: `Session Cancelled: ${cancelled.skill} — SkillBarter`,
        text: `Hi ${otherUser.name},\n\n${actorUser?.name || 'Your partner'} cancelled the session "${cancelled.skill}".${!cancelled.isSwap && cancelled.creditsUsed > 0 ? ` ${cancelled.creditsUsed} SkillCoins were refunded from escrow.` : ''}\n`,
        html: `<p>Hi <strong>${escapeHtml(otherUser.name)}</strong>,</p><p><strong>${escapeHtml(actorUser?.name || 'Your partner')}</strong> cancelled the session <strong>${escapeHtml(cancelled.skill)}</strong>.${!cancelled.isSwap && cancelled.creditsUsed > 0 ? ` ${cancelled.creditsUsed} SkillCoins were refunded from escrow.` : ''}</p>`,
      })
    }

    res.json({
      session: cancelled,
      message: cancelled.isSwap
        ? 'Swap session cancelled.'
        : 'Session cancelled and escrow credits refunded to learner!',
    })
  } catch (err) {
    console.error('Cancel session error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/sessions/:id/rate — post-session reputation rating (accuracy, clarity, punctuality)
router.post('/:id/rate', authenticate, async (req: AuthRequest, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Session not found' })
    }
    const { accuracy, clarity, punctuality, comment } = req.body
    const nums = [Number(accuracy), Number(clarity), Number(punctuality)]
    if (nums.some((n) => !Number.isFinite(n) || n < 1 || n > 5)) {
      return res.status(400).json({ error: 'Accuracy, clarity, and punctuality must be rated 1 to 5' })
    }

    const session = await Session.findById(req.params.id)
    if (!session) return res.status(404).json({ error: 'Session not found' })
    if (session.status !== 'COMPLETED') {
      return res.status(400).json({ error: 'You can only rate completed sessions' })
    }

    const raterId = req.userId!
    const isMentor = session.mentorId.toString() === raterId
    const isLearner = session.learnerId.toString() === raterId
    if (!isMentor && !isLearner) {
      return res.status(403).json({ error: 'Only session participants can submit a rating' })
    }
    if (!session.isSwap && !isLearner) {
      return res.status(403).json({ error: 'Only the learner can rate a mentor session' })
    }

    const rateeId = isMentor ? session.learnerId : session.mentorId
    const existing = await Rating.findOne({ sessionId: session._id, raterId })
    if (existing) {
      return res.status(409).json({ error: 'You have already rated this session' })
    }

    const overall = Number(((nums[0] + nums[1] + nums[2]) / 3).toFixed(2))
    const rating = await Rating.create({
      sessionId: session._id,
      raterId,
      rateeId,
      accuracy: nums[0],
      clarity: nums[1],
      punctuality: nums[2],
      overall,
      comment: typeof comment === 'string' ? comment.trim() : '',
    })

    await Notification.create({
      userId: rateeId,
      message: `You received a ${overall}/5 rating for "${session.skill}"!`,
      type: 'GENERAL',
    })

    res.status(201).json({ rating, message: 'Rating submitted! Thank you for your feedback.' })
  } catch (err) {
    console.error('Rate session error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/sessions/:id/messages — mentor or learner sends issue/question about scheduled session
router.post('/:id/messages', authenticate, async (req: AuthRequest, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Session not found' })
    }
    const { category, text } = req.body
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Please write a message describing your question or issue' })
    }
    if (text.trim().length > 500) {
      return res.status(400).json({ error: 'Message must be 500 characters or fewer' })
    }

    const session = await Session.findById(req.params.id)
    if (!session) return res.status(404).json({ error: 'Session not found' })

    const userId = req.userId!
    const isMentor = session.mentorId.toString() === userId
    const isLearner = session.learnerId.toString() === userId
    if (!isMentor && !isLearner) {
      return res.status(403).json({ error: 'Only participants of this session can send messages' })
    }

    const otherUserId = isMentor ? session.learnerId : session.mentorId
    const [senderUser, otherUser] = await Promise.all([
      User.findById(userId).select('name'),
      User.findById(otherUserId).select('name email'),
    ])

    const senderName = senderUser?.name || (isMentor ? 'Mentor' : 'Learner')
    const cleanCategory = typeof category === 'string' && category.trim() ? category.trim() : 'General Query'
    const cleanText = text.trim()

    session.messages.push({
      senderId: new mongoose.Types.ObjectId(userId),
      senderName,
      senderRole: isMentor ? 'MENTOR' : 'LEARNER',
      category: cleanCategory,
      text: cleanText,
      createdAt: new Date(),
    })
    await session.save()

    await Notification.create({
      userId: otherUserId,
      message: `${senderName} [${cleanCategory}] on "${session.skill}": ${cleanText.slice(0, 90)}`,
      type: 'SESSION',
    })

    if (otherUser?.email) {
      void sendEmail({
        to: otherUser.email,
        subject: `[${cleanCategory}] Session Message for "${session.skill}" — SkillBarter`,
        text: `Hi ${otherUser.name},\n\n${senderName} (${isMentor ? 'Mentor' : 'Learner'}) sent a message about your session "${session.skill}":\n\nTopic: ${cleanCategory}\nMessage: "${cleanText}"\n\nOpen SkillBarter Dashboard to reply.\n`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; border: 1px solid #e0e7ff; border-radius: 12px; padding: 24px;">
            <h2 style="color: #1e2670; margin-top: 0;">💬 Session Message: ${escapeHtml(cleanCategory)}</h2>
            <p>Hi <strong>${escapeHtml(otherUser.name)}</strong>,</p>
            <p><strong>${escapeHtml(senderName)}</strong> sent a message regarding your session <strong>${escapeHtml(session.skill)}</strong>:</p>
            <div style="background: #eef2ff; padding: 14px; border-radius: 8px; margin: 16px 0;">
              <p style="margin: 0; font-style: italic;">"${escapeHtml(cleanText)}"</p>
            </div>
            <p>Open <strong>SkillBarter → Dashboard</strong> to respond.</p>
          </div>
        `,
      })
    }

    res.status(201).json({
      message: 'Message sent to your session partner!',
      messages: session.messages,
    })
  } catch (err) {
    console.error('Session message error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
