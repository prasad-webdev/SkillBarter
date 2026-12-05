import express from 'express'
import mongoose from 'mongoose'
import { authenticate, AuthRequest } from '../middleware/auth'
import Notification from '../models/Notification'

const router = express.Router()

// GET /api/notifications
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: req.userId! }).sort({ createdAt: -1 }).limit(20),
      Notification.countDocuments({ userId: req.userId!, isRead: false }),
    ])
    res.json({ notifications, unreadCount })
  } catch (err) {
    console.error('Get notifications error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PATCH /api/notifications/read-all
router.patch('/read-all', authenticate, async (req: AuthRequest, res) => {
  try {
    await Notification.updateMany(
      { userId: req.userId!, isRead: false },
      { $set: { isRead: true } }
    )
    res.json({ message: 'All notifications marked as read' })
  } catch (err) {
    console.error('Read all notifications error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PATCH /api/notifications/:id/read
router.patch('/:id/read', authenticate, async (req: AuthRequest, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Notification not found' })
    }
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId! },
      { $set: { isRead: true } },
      { new: true }
    )
    if (!notification) return res.status(404).json({ error: 'Notification not found' })
    res.json({ notification })
  } catch (err) {
    console.error('Read notification error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
