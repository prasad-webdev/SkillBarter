import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import mongoose, { connectDB } from './config/db'

import authRoutes from './routes/auth'
import userRoutes from './routes/users'
import skillRoutes from './routes/skills'
import sessionRoutes from './routes/sessions'
import walletRoutes from './routes/wallet'
import proposalRoutes from './routes/proposals'
import notificationRoutes from './routes/notifications'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors())
app.use(express.json())

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    database: mongoose.connection.readyState === 1 ? 'MongoDB Atlas connected' : 'disconnected',
    message: 'SkillBarter API is running!',
  })
})

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/skills', skillRoutes)
app.use('/api/sessions', sessionRoutes)
app.use('/api/wallet', walletRoutes)
app.use('/api/proposals', proposalRoutes)
app.use('/api/notifications', notificationRoutes)

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

// Start server
async function main() {
  await connectDB()
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`)
  })
}

main().catch((err) => {
  console.error('❌ Failed to start server:', err)
  process.exit(1)
})
