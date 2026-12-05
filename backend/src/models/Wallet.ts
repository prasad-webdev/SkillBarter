import mongoose, { Document, Schema } from 'mongoose'

export interface IWallet extends Document {
  balance: number
  userId: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const WalletSchema = new Schema<IWallet>(
  {
    balance: { type: Number, default: 50, min: 0 },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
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

export default mongoose.model<IWallet>('Wallet', WalletSchema)
