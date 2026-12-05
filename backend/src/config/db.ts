import dns from 'dns'
import mongoose from 'mongoose'

export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL
  if (!uri) {
    throw new Error('MONGODB_URI is not set in backend/.env')
  }

  try {
    await mongoose.connect(uri)
  } catch (err: any) {
    // Windows/ISP DNS often blocks SRV lookups for mongodb+srv://; retry with public DNS
    if (uri.startsWith('mongodb+srv://') && (err?.code === 'ECONNREFUSED' || String(err?.message).includes('querySrv'))) {
      dns.setServers(['8.8.8.8', '1.1.1.1'])
      await mongoose.connect(uri)
    } else {
      throw err
    }
  }

  console.log('✅ MongoDB Atlas connected!')
}

export default mongoose
