import express from 'express'
import { authenticate, AuthRequest } from '../middleware/auth'
import Wallet from '../models/Wallet'
import Transaction from '../models/Transaction'
import Session from '../models/Session'
import Escrow from '../models/Escrow'

const router = express.Router()

// GET /api/wallet — get my wallet + held escrow total + transactions
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const wallet = await Wallet.findOne({ userId: req.userId! })
    if (!wallet) return res.status(404).json({ error: 'Wallet not found' })

    const [transactions, learnerSessions] = await Promise.all([
      Transaction.find({ walletId: wallet._id }).sort({ createdAt: -1 }).limit(20),
      Session.find({ learnerId: req.userId!, isSwap: { $ne: true }, status: { $in: ['PENDING', 'CONFIRMED'] } }).select('_id'),
    ])

    const sessionIds = learnerSessions.map((s) => s._id)
    const heldEscrows = sessionIds.length
      ? await Escrow.find({ sessionId: { $in: sessionIds }, status: 'HELD' })
      : []
    const heldInEscrow = heldEscrows.reduce((sum, e) => sum + (e.amount || 0), 0)

    res.json({ wallet, heldInEscrow, transactions })
  } catch (err) {
    console.error('Get wallet error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
