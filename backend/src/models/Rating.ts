import mongoose, { Document, Schema } from 'mongoose'

export interface IRating extends Document {
  sessionId: mongoose.Types.ObjectId
  raterId: mongoose.Types.ObjectId
  rateeId: mongoose.Types.ObjectId
  accuracy: number
  clarity: number
  punctuality: number
  overall: number
  comment?: string
  createdAt: Date
  updatedAt: Date
}

const RatingSchema = new Schema<IRating>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: 'Session', required: true },
    raterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rateeId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    accuracy: { type: Number, required: true, min: 1, max: 5 },
    clarity: { type: Number, required: true, min: 1, max: 5 },
    punctuality: { type: Number, required: true, min: 1, max: 5 },
    overall: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', trim: true },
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

RatingSchema.index({ sessionId: 1, raterId: 1 }, { unique: true })

export default mongoose.model<IRating>('Rating', RatingSchema)
