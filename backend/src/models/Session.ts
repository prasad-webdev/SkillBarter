import mongoose, { Document, Schema } from 'mongoose'

export interface ISessionMessage {
  senderId: mongoose.Types.ObjectId
  senderName: string
  senderRole: 'MENTOR' | 'LEARNER'
  category: string
  text: string
  createdAt: Date
}

export interface ISession extends Document {
  skill: string
  scheduledAt: Date
  creditsUsed: number
  isSwap: boolean
  proposalId?: mongoose.Types.ObjectId | null
  mentorConfirmed: boolean
  learnerConfirmed: boolean
  status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
  notes?: string | null
  meetingLink?: string | null
  mentorId: mongoose.Types.ObjectId
  learnerId: mongoose.Types.ObjectId
  messages: ISessionMessage[]
  createdAt: Date
  updatedAt: Date
}

const SessionSchema = new Schema<ISession>(
  {
    skill: { type: String, required: true, trim: true },
    scheduledAt: { type: Date, required: true },
    creditsUsed: { type: Number, required: true, min: 0 },
    isSwap: { type: Boolean, default: false },
    proposalId: { type: Schema.Types.ObjectId, ref: 'Proposal', default: null },
    mentorConfirmed: { type: Boolean, default: false },
    learnerConfirmed: { type: Boolean, default: false },
    status: { type: String, enum: ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'], default: 'PENDING' },
    notes: { type: String, default: null },
    meetingLink: { type: String, default: null },
    mentorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    learnerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    messages: [
      {
        senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        senderName: { type: String, required: true },
        senderRole: { type: String, enum: ['MENTOR', 'LEARNER'], required: true },
        category: { type: String, default: 'General Query' },
        text: { type: String, required: true, trim: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret: any) => {
        ret.id = ret._id.toString()
        delete ret._id
        return ret
      },
    },
  }
)

export default mongoose.model<ISession>('Session', SessionSchema)
