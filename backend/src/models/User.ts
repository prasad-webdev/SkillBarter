import mongoose, { Document, Schema } from 'mongoose'

export interface ISkillOffered {
  skillName: string
  proficiency: string
  creditsPerSession?: number
}

export interface ISkillWanted {
  skillName: string
}

export interface IAvailability {
  day: string
  timeFrom: string
  timeTo: string
}

export interface IUser extends Document {
  name: string
  email: string
  password: string
  role: 'LEARNER' | 'MENTOR' | 'BOTH'
  bio?: string
  creditsPerSession: number
  skillsOffered: ISkillOffered[]
  skillsWanted: ISkillWanted[]
  availability: IAvailability[]
  resetOtp?: string | null
  resetOtpExpires?: Date | null
  createdAt: Date
  updatedAt: Date
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['LEARNER', 'MENTOR', 'BOTH'], default: 'LEARNER' },
    bio: { type: String, default: '' },
    creditsPerSession: { type: Number, default: 10, min: 5, max: 50 },
    skillsOffered: [
      {
        skillName: { type: String, required: true },
        proficiency: { type: String, default: 'Intermediate' },
        creditsPerSession: { type: Number, default: 10, min: 5, max: 50 },
      },
    ],
    skillsWanted: [
      {
        skillName: { type: String, required: true },
      },
    ],
    availability: [
      {
        day: { type: String, required: true },
        timeFrom: { type: String, required: true },
        timeTo: { type: String, required: true },
      },
    ],
    resetOtp: { type: String, default: null },
    resetOtpExpires: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret: any) => {
        ret.id = ret._id.toString()
        delete ret._id
        delete ret.password
        delete ret.resetOtp
        delete ret.resetOtpExpires
        return ret
      },
    },
  }
)

export default mongoose.model<IUser>('User', UserSchema)
