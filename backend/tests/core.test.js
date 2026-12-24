const test = require('node:test')
const assert = require('node:assert/strict')
const jwt = require('jsonwebtoken')

const { escapeHtml } = require('../dist/utils/mailer')
const { authenticate } = require('../dist/middleware/auth')
const User = require('../dist/models/User').default
const Session = require('../dist/models/Session').default
const Escrow = require('../dist/models/Escrow').default
const Proposal = require('../dist/models/Proposal').default
const Rating = require('../dist/models/Rating').default

test('escapeHtml escapes dangerous HTML characters', () => {
  const input = `<script>alert("xss")</script> & 'test'`
  const out = escapeHtml(input)
  assert.equal(out, '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;')
})

test('authenticate middleware rejects missing Bearer token with 401', () => {
  let statusCode = 0
  let body = null
  const req = { headers: {} }
  const res = {
    status(code) {
      statusCode = code
      return this
    },
    json(payload) {
      body = payload
      return this
    },
  }
  let nextCalled = false
  authenticate(req, res, () => {
    nextCalled = true
  })
  assert.equal(nextCalled, false)
  assert.equal(statusCode, 401)
  assert.deepEqual(body, { error: 'No token provided' })
})

test('authenticate middleware accepts valid JWT and sets req.userId', () => {
  const secret = process.env.JWT_SECRET || 'skillbarter_secret_2026'
  const token = jwt.sign({ userId: '507f1f77bcf86cd799439011' }, secret)
  const req = { headers: { authorization: `Bearer ${token}` } }
  const res = {
    status() {
      return this
    },
    json() {
      return this
    },
  }
  let nextCalled = false
  authenticate(req, res, () => {
    nextCalled = true
  })
  assert.equal(nextCalled, true)
  assert.equal(req.userId, '507f1f77bcf86cd799439011')
})

test('User model enforces default creditsPerSession and validates range', () => {
  const user = new User({
    name: 'Prasad Bairagi',
    email: 'prasad@example.com',
    password: 'HashedPassword123',
    role: 'BOTH',
  })
  assert.equal(user.creditsPerSession, 10)
  const err = user.validateSync()
  assert.equal(err, undefined)

  user.creditsPerSession = 100
  const invalidErr = user.validateSync()
  assert.ok(invalidErr.errors.creditsPerSession)
})

test('Session and Escrow models support both credit sessions and 0-credit swaps', () => {
  const mentorId = '507f1f77bcf86cd799439011'
  const learnerId = '507f1f77bcf86cd799439012'
  const swapSession = new Session({
    skill: 'Python <-> React',
    scheduledAt: new Date(Date.now() + 86400000),
    creditsUsed: 0,
    isSwap: true,
    mentorId,
    learnerId,
  })
  assert.equal(swapSession.validateSync(), undefined)
  assert.equal(swapSession.status, 'PENDING')

  const escrow = new Escrow({
    amount: 15,
    sessionId: swapSession._id,
  })
  assert.equal(escrow.status, 'HELD')
  assert.equal(escrow.validateSync(), undefined)
})

test('Proposal and Rating models validate required fields and score bounds', () => {
  const proposal = new Proposal({
    skillOffered: 'Python',
    skillRequested: 'UI/UX',
    senderId: '507f1f77bcf86cd799439011',
    receiverId: '507f1f77bcf86cd799439012',
  })
  assert.equal(proposal.status, 'PENDING')
  assert.equal(proposal.validateSync(), undefined)

  const rating = new Rating({
    sessionId: '507f1f77bcf86cd799439013',
    raterId: '507f1f77bcf86cd799439011',
    rateeId: '507f1f77bcf86cd799439012',
    accuracy: 5,
    clarity: 4,
    punctuality: 5,
    overall: 4.67,
  })
  assert.equal(rating.validateSync(), undefined)
})

test('User model validates per-skill proficiency and creditsPerSession bounds', () => {
  const user = new User({
    name: 'Pranav Hasnale',
    email: 'pranav@example.com',
    password: 'HashedPassword123',
    role: 'BOTH',
    skillsOffered: [
      { skillName: 'Python', proficiency: 'Expert', creditsPerSession: 5 },
      { skillName: 'SQL', proficiency: 'Intermediate', creditsPerSession: 15 },
    ],
  })
  assert.equal(user.validateSync(), undefined)
  assert.equal(user.skillsOffered[0].creditsPerSession, 5)
  assert.equal(user.skillsOffered[1].creditsPerSession, 15)

  user.skillsOffered.push({ skillName: 'React', proficiency: 'Advanced', creditsPerSession: 80 })
  const invalidErr = user.validateSync()
  assert.ok(invalidErr)
})
