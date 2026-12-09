import mongoose, { Document, Schema } from 'mongoose'

export interface IEscrow extends Document {
  amount: number
  status: 'HELD' | 'RELEASED' | 'REFUNDED'
  sessionId: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const EscrowSchema = new Schema<IEscrow>(
  {
    amount: { type: Number, required: true },
    status: { type: String, enum: ['HELD', 'RELEASED', 'REFUNDED'], default: 'HELD' },
    sessionId: { type: Schema.Types.ObjectId, ref: 'Session', required: true, unique: true },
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

export default mongoose.model<IEscrow>('Escrow', EscrowSchema)
