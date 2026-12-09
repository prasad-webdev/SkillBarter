import express from 'express'
import mongoose from 'mongoose'
import { authenticate, AuthRequest } from '../middleware/auth'
import Proposal from '../models/Proposal'
import Notification from '../models/Notification'
import User from '../models/User'
import { sendEmail, escapeHtml } from '../utils/mailer'

const router = express.Router()

// POST /api/proposals — send a swap proposal (notifies receiver via bell + email)
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { receiverId, skillOffered, skillRequested, message } = req.body
    const senderId = req.userId!

    if (!receiverId || !skillOffered || !skillRequested) {
      return res.status(400).json({ error: 'receiverId, skillOffered, and skillRequested are required' })
    }
    if (!mongoose.Types.ObjectId.isValid(receiverId)) {
      return res.status(400).json({ error: 'Invalid recipient user ID' })
    }
    if (senderId === receiverId) {
      return res.status(400).json({ error: 'Cannot send proposal to yourself' })
    }

    const [sender, receiver] = await Promise.all([
      User.findById(senderId).select('name email'),
      User.findById(receiverId).select('name email'),
    ])
    if (!receiver) {
      return res.status(404).json({ error: 'Recipient user not found' })
    }

    const proposal = await Proposal.create({
      senderId,
      receiverId,
      skillOffered,
      skillRequested,
      message: message || null,
    })

    const senderName = sender?.name || 'A user'
    await Notification.create({
      userId: receiverId,
      message: `${senderName} sent you a skill swap proposal: offers ${skillOffered} for ${skillRequested}.`,
      type: 'PROPOSAL',
    })

    // Send email notification (non-blocking if SMTP fails/not configured)
    await sendEmail({
      to: receiver.email,
      subject: `New Skill Swap Proposal from ${senderName} — SkillBarter`,
      text: `Hi ${receiver.name},\n\n${senderName} sent you a skill swap proposal on SkillBarter!\n\nThey Offer: ${skillOffered}\nThey Want to Learn: ${skillRequested}${message ? `\nMessage: "${message}"` : ''}\n\nOpen SkillBarter (http://localhost:3000/proposals) to Accept or Reject.\n`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; border: 1px solid #e0e7ff; border-radius: 12px; padding: 24px;">
          <h2 style="color: #1e2670; margin-top: 0;">🤝 New Skill Swap Proposal</h2>
          <p>Hi <strong>${escapeHtml(receiver.name)}</strong>,</p>
          <p><strong>${escapeHtml(senderName)}</strong> sent you a skill swap proposal on <strong>SkillBarter</strong>:</p>
          <div style="background: #eef2ff; padding: 14px; border-radius: 8px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>They Offer:</strong> ${escapeHtml(skillOffered)}</p>
            <p style="margin: 4px 0;"><strong>They Want:</strong> ${escapeHtml(skillRequested)}</p>
            ${message ? `<p style="margin: 8px 0 0; font-style: italic;">"${escapeHtml(message)}"</p>` : ''}
          </div>
          <p>Open <strong>SkillBarter → Proposals → Inbox</strong> to accept or reject this request.</p>
        </div>
      `,
    })

    res.status(201).json({ proposal })
  } catch (err) {
    console.error('Send proposal error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/proposals — get all proposals (sent + received)
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!
    const rawProposals = await Proposal.find({
      $or: [{ senderId: userId }, { receiverId: userId }],
    })
      .populate('senderId', 'name')
      .populate('receiverId', 'name')
      .sort({ createdAt: -1 })

    const proposals = rawProposals.map((p) => {
      const senderDoc = p.senderId as any
      const receiverDoc = p.receiverId as any
      const senderIdStr = senderDoc?._id?.toString() || senderDoc?.id
      const receiverIdStr = receiverDoc?._id?.toString() || receiverDoc?.id
      return {
        id: p.id,
        skillOffered: p.skillOffered,
        skillRequested: p.skillRequested,
        message: p.message,
        status: p.status,
        sender: senderDoc ? { id: senderIdStr, name: senderDoc.name } : undefined,
        receiver: receiverDoc ? { id: receiverIdStr, name: receiverDoc.name } : undefined,
        direction: receiverIdStr === userId ? 'received' : 'sent',
        createdAt: p.createdAt,
      }
    })

    const received = proposals.filter((p) => p.direction === 'received')
    const sent = proposals.filter((p) => p.direction === 'sent')

    res.json({ proposals, received, sent, currentUserId: userId })
  } catch (err) {
    console.error('Get proposals error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PATCH /api/proposals/:id — accept or reject (notifies sender via bell + email)
router.patch('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Proposal not found' })
    }
    const { action } = req.body
    if (!['accept', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Action must be accept or reject' })
    }

    const proposal = await Proposal.findById(req.params.id)
    if (!proposal) return res.status(404).json({ error: 'Proposal not found' })
    if (proposal.receiverId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Only the receiver can respond to this proposal' })
    }
    if (proposal.status !== 'PENDING') {
      return res.status(400).json({ error: 'Proposal already responded to' })
    }

    proposal.status = action === 'accept' ? 'ACCEPTED' : 'REJECTED'
    await proposal.save()

    const [sender, receiver] = await Promise.all([
      User.findById(proposal.senderId).select('name email'),
      User.findById(proposal.receiverId).select('name email'),
    ])

    const receiverName = receiver?.name || 'The recipient'
    const outcomeText = action === 'accept' ? 'accepted' : 'rejected'

    await Notification.create({
      userId: proposal.senderId,
      message: `${receiverName} ${outcomeText} your skill swap proposal (${proposal.skillOffered} ↔ ${proposal.skillRequested})!`,
      type: 'PROPOSAL',
    })

    if (sender?.email) {
      await sendEmail({
        to: sender.email,
        subject:
          action === 'accept'
            ? `🎉 ${receiverName} Accepted Your Skill Swap Proposal! — SkillBarter`
            : `Update on Your Skill Swap Proposal — SkillBarter`,
        text: `Hi ${sender.name},\n\n${receiverName} ${outcomeText} your skill swap proposal (${proposal.skillOffered} ↔ ${proposal.skillRequested}).\n\nOpen SkillBarter (http://localhost:3000/proposals) to view details.\n`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; border: 1px solid #e0e7ff; border-radius: 12px; padding: 24px;">
            <h2 style="color: ${action === 'accept' ? '#059669' : '#dc2626'}; margin-top: 0;">
              ${action === 'accept' ? '🎉 Proposal Accepted!' : 'Proposal Update'}
            </h2>
            <p>Hi <strong>${escapeHtml(sender.name)}</strong>,</p>
            <p><strong>${escapeHtml(receiverName)}</strong> has <strong>${outcomeText}</strong> your skill swap proposal:</p>
            <div style="background: #eef2ff; padding: 14px; border-radius: 8px; margin: 16px 0;">
              <p style="margin: 4px 0;"><strong>Your Offer:</strong> ${escapeHtml(proposal.skillOffered)}</p>
              <p style="margin: 4px 0;"><strong>Requested Skill:</strong> ${escapeHtml(proposal.skillRequested)}</p>
              <p style="margin: 4px 0;"><strong>Status:</strong> ${proposal.status}</p>
            </div>
            <p>Open <strong>SkillBarter → Proposals → Sent</strong> to view your updated status.</p>
          </div>
        `,
      })
    }

    res.json({ proposal })
  } catch (err) {
    console.error('Respond proposal error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
