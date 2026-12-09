import { useState, useEffect } from 'react'
import api from '../api/axios'
import Navbar from '../components/Navbar'

interface Transaction {
  id: string
  type: string
  amount: number
  description: string
  createdAt: string
}

export default function Wallet() {
  const [balance, setBalance] = useState(0)
  const [heldInEscrow, setHeldInEscrow] = useState(0)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/wallet')
        setBalance(res.data.wallet?.balance || 0)
        setHeldInEscrow(res.data.heldInEscrow || 0)
        setTransactions(res.data.transactions || [])
      } catch {}
      setLoading(false)
    }
    load()
  }, [])

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: "url('/images/auth-bg.jpg')" }}
    >
      <Navbar />

      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-[#1e2670] mb-6">My Wallet</h1>

        {/* Balance Card */}
        <div className="bg-gradient-to-r from-[#1e2670] via-[#2563eb] to-[#7c3aed] rounded-2xl p-6 text-white mb-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-blue-100 text-sm font-medium mb-1">Available Balance</p>
              <p className="text-5xl font-bold mb-1">{balance}</p>
              <p className="text-blue-100 text-sm">SkillCoins</p>
            </div>
            <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-3 border border-white/20">
              <p className="text-blue-100 text-xs font-medium">🔒 Held in Escrow</p>
              <p className="text-2xl font-bold mt-0.5">{heldInEscrow} SC</p>
              <p className="text-[11px] text-blue-100">Pending active sessions</p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-white/20 flex items-center gap-2">
            <span className="text-blue-100 text-xs">💡 New users start with 50 free SkillCoins</span>
          </div>
        </div>

        {/* How Credits Work */}
        <div className="card mb-6">
          <h2 className="font-bold text-[#1e2670] mb-3">How Credits &amp; Escrow Work</h2>
          <div className="space-y-2.5 text-sm text-gray-600">
            <div className="flex items-start gap-2.5">
              <span>📅</span>
              <span><strong>Book Session:</strong> Credits are locked in escrow until both participants confirm completion</span>
            </div>
            <div className="flex items-start gap-2.5">
              <span>✅</span>
              <span><strong>Mutual Completion:</strong> Credits are transferred to the mentor automatically</span>
            </div>
            <div className="flex items-start gap-2.5">
              <span>↩️</span>
              <span><strong>Cancel Session:</strong> Held credits are refunded back to the learner&apos;s wallet</span>
            </div>
            <div className="flex items-start gap-2.5">
              <span>🔄</span>
              <span><strong>Skill Swap:</strong> Exchange skills directly with others at zero credit cost</span>
            </div>
          </div>
        </div>

        {/* Transaction History */}
        <div className="card">
          <h2 className="font-bold text-[#1e2670] mb-4">Transaction History</h2>
          {loading ? (
            <div className="text-center py-8 text-gray-400">Loading transactions...</div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 font-medium">No transactions yet</p>
              <p className="text-gray-400 text-xs mt-1">Your credit history will appear here once you book or teach a session</p>
            </div>
          ) : (
            <div className="space-y-3">
              {transactions.map(t => (
                <div key={t.id} className="flex items-center justify-between p-3.5 bg-indigo-50/50 border border-indigo-100 rounded-xl">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{t.description}</p>
                    <p className="text-xs text-gray-400">{new Date(t.createdAt).toLocaleString()}</p>
                  </div>
                  <span className={`font-bold text-sm ${
                    t.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-500'
                  }`}>
                    {t.type === 'CREDIT' ? '+' : '-'}{t.amount} SC
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
