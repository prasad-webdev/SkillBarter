import mongoose, { Document, Schema } from 'mongoose'

export interface ITransaction extends Document {
  type: 'CREDIT' | 'DEBIT'
  amount: number
  description: string
  walletId: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const TransactionSchema = new Schema<ITransaction>(
  {
    type: { type: String, enum: ['CREDIT', 'DEBIT'], required: true },
    amount: { type: Number, required: true },
    description: { type: String, required: true },
    walletId: { type: Schema.Types.ObjectId, ref: 'Wallet', required: true },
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

export default mongoose.model<ITransaction>('Transaction', TransactionSchema)
