import mongoose, { Document, Schema } from 'mongoose'

export interface INotification extends Document {
  message: string
  isRead: boolean
  type: string
  userId: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const NotificationSchema = new Schema<INotification>(
  {
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    type: { type: String, default: 'GENERAL' },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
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

export default mongoose.model<INotification>('Notification', NotificationSchema)
