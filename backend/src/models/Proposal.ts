import mongoose, { Document, Schema } from 'mongoose'

export interface IProposal extends Document {
  skillOffered: string
  skillRequested: string
  message?: string | null
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  senderId: mongoose.Types.ObjectId
  receiverId: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const ProposalSchema = new Schema<IProposal>(
  {
    skillOffered: { type: String, required: true, trim: true },
    skillRequested: { type: String, required: true, trim: true },
    message: { type: String, default: null },
    status: { type: String, enum: ['PENDING', 'ACCEPTED', 'REJECTED'], default: 'PENDING' },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    receiverId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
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

export default mongoose.model<IProposal>('Proposal', ProposalSchema)
