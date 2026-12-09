import { Link } from 'react-router-dom'

const SKILL_PILLS = [
  '🐍 Python',
  '⚛️ React',
  '📘 TypeScript',
  '🟢 Node.js',
  '🎨 UI/UX Design',
  '🗄️ MongoDB & SQL',
  '☕ Java',
  '📊 Data Analysis',
]

const FEATURES = [
  {
    icon: '💡',
    title: 'Skill Profiling',
    desc: 'Showcase skills you can teach, list what you want to learn, set your proficiency level, and share weekly availability.',
  },
  {
    icon: '🔍',
    title: 'Smart User Directory',
    desc: 'Search and filter mentors or peers by skill, name, or role and inspect full profiles before connecting.',
  },
  {
    icon: '🤝',
    title: '1-to-1 Skill Swaps',
    desc: 'Send and accept direct skill exchange proposals in your Inbox at zero credit cost — I teach you, you teach me.',
  },
  {
    icon: '🪙',
    title: 'SkillCoins Wallet & Bonus',
    desc: 'Every new member receives 50 free SkillCoins on signup. Earn more credits by mentoring other learners.',
  },
  {
    icon: '🔒',
    title: 'Escrow-Protected Booking',
    desc: 'Mentors set their session fee (5–50 SC). Credits stay locked in escrow during booking and release only on completion.',
  },
  {
    icon: '🎥',
    title: 'Online Meet Sharing',
    desc: 'Mentors share Google Meet or Zoom links directly inside the session card so both participants can join with one click.',
  },
]

const STEPS = [
  {
    num: '01',
    title: 'Create Free Account',
    desc: 'Register as a Learner, Mentor, or Both and instantly receive 50 free SkillCoins in your wallet.',
  },
  {
    num: '02',
    title: 'Set Your Skill Profile',
    desc: 'Add skills you offer, skills you want to learn, your teaching fee, and your weekly schedule.',
  },
  {
    num: '03',
    title: 'Book or Propose a Swap',
    desc: 'Browse the User Directory to book a mentor session via escrow or send a free 1-to-1 swap proposal.',
  },
  {
    num: '04',
    title: 'Learn Live & Complete',
    desc: 'Join via the shared Meet link, complete your session, and release SkillCoins automatically.',
  },
]

const FAQS = [
  {
    q: 'Do I need to pay real money to learn on SkillBarter?',
    a: 'No! You start with 50 free SkillCoins on signup, earn more by mentoring others, or swap skills 1-to-1 at zero cost.',
  },
  {
    q: 'Who decides how many credits a session costs?',
    a: 'Only the mentor sets their session rate (between 5 and 50 SkillCoins). Learners cannot alter the mentor fee.',
  },
  {
    q: 'How are my SkillCoins kept safe when booking?',
    a: 'Credits are held safely in Escrow when you book a session and are only released to the mentor after you mark the session complete.',
  },
]

export default function Landing() {
  const isLoggedIn = Boolean(localStorage.getItem('token'))

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* Top Navbar — Always shows Sign In + Get Started for all users */}
      <header className="bg-white/95 backdrop-blur-md border-b border-gray-100 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center">
            <img
              src="/images/logo-wordmark.jpg"
              alt="SkillBarter"
              className="h-8 object-contain"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-gray-600">
            <a href="#top" className="text-[#1e2670] font-semibold border-b-2 border-[#1e2670] pb-1">
              Home
            </a>
            <a href="#features" className="hover:text-[#1e2670] transition-colors pb-1">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#1e2670] transition-colors pb-1">
              About
            </a>
            <a href="#faq" className="hover:text-[#1e2670] transition-colors pb-1">
              FAQ
            </a>
            {isLoggedIn && (
              <Link to="/dashboard" className="text-blue-600 hover:text-[#1e2670] font-semibold pb-1">
                Dashboard
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="border border-gray-200 hover:border-[#1e2670] text-gray-800 hover:text-[#1e2670] font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="bg-[#1e2670] hover:bg-[#161c54] text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors shadow-sm"
            >
              Get Started →
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section (Skilli-inspired clean 2-column layout in SkillBarter colors) */}
      <section id="top" className="max-w-6xl mx-auto px-6 pt-12 pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Content */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 bg-indigo-50 text-[#1e2670] border border-indigo-100 px-3.5 py-1.5 rounded-full text-xs font-semibold">
              ✨ Peer-to-Peer Collaborative Knowledge Exchange Platform
            </span>

            <h1 className="text-4xl md:text-5xl font-extrabold text-[#0f172a] leading-[1.15] tracking-tight">
              Elevate Peer Skill
              <br />
              <span className="bg-gradient-to-r from-[#0099ff] via-[#1e2670] to-[#7c3aed] bg-clip-text text-transparent">
                Exchange &amp; Live
              </span>
              <br />
              <span className="text-[#1e2670]">Mentorship</span>
            </h1>

            <p className="text-gray-600 text-base md:text-lg leading-relaxed max-w-xl">
              SkillBarter unites peer skill profiling, direct 1-to-1 barter proposals, and escrow-protected live mentoring sessions into a single platform — exchange knowledge using SkillCoins instead of money.
            </p>

            {/* Primary CTA buttons */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to="/register"
                className="bg-[#1e2670] hover:bg-[#161c54] text-white font-semibold px-6 py-3.5 rounded-xl text-sm transition-all shadow-md"
              >
                Create Free Account →
              </Link>
              <Link
                to="/login"
                className="border border-gray-200 hover:border-[#1e2670] bg-white text-gray-800 hover:text-[#1e2670] font-semibold px-6 py-3.5 rounded-xl text-sm transition-all shadow-sm"
              >
                🔑 Sign In
              </Link>
              <a
                href="#features"
                className="text-sm font-semibold text-[#1e2670] hover:underline px-2 py-2"
              >
                Explore Platform
              </a>
            </div>

            {/* Bottom Supported Skills Bar (matching Skilli's bottom strip) */}
            <div className="pt-4">
              <div className="flex items-center justify-between text-[11px] font-bold tracking-wider uppercase text-gray-400 mb-3">
                <span>Popular Skills on SkillBarter</span>
                <span className="text-emerald-600 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Live Mentoring &amp; Swaps
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SKILL_PILLS.map((pill) => (
                  <span
                    key={pill}
                    className="bg-gray-50 border border-gray-200 text-gray-700 text-xs font-medium px-3 py-1.5 rounded-lg"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Visual Card (matching Skilli's rounded hero visual + floating badges) */}
          <div className="lg:col-span-5 relative flex justify-center">
            <div className="relative w-full max-w-md">
              {/* Subtle dot pattern top-right */}
              <div
                className="hidden sm:block absolute -top-4 -right-4 w-24 h-24 opacity-30 pointer-events-none"
                style={{
                  backgroundImage: 'radial-gradient(#1e2670 1.5px, transparent 1.5px)',
                  backgroundSize: '10px 10px',
                }}
              />

              {/* Main Visual Box */}
              <div
                className="relative rounded-3xl p-7 shadow-xl border border-indigo-100 bg-cover bg-center overflow-hidden"
                style={{ backgroundImage: "url('/images/auth-bg.jpg')" }}
              >
                <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 shadow-md border border-white text-center">
                  <img
                    src="/images/logo-full.jpg"
                    alt="SkillBarter Logo"
                    className="w-52 mx-auto object-contain mb-4"
                  />
                  <div className="bg-indigo-50/80 border border-indigo-100 rounded-xl p-3 text-left space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#1e2670]">New User Bonus</span>
                      <span className="bg-[#1e2670] text-white px-2.5 py-0.5 rounded-full font-bold">+50 SC</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-700">Escrow Protection</span>
                      <span className="text-emerald-700 font-semibold">🔒 Active</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-700">Direct Skill Swaps</span>
                      <span className="text-purple-700 font-semibold">0 SC Fee</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating Skill Badges */}
              <div className="hidden sm:flex items-center gap-1.5 absolute -left-5 top-8 bg-white shadow-lg border border-gray-100 rounded-xl px-3 py-2 text-xs font-bold text-[#1e2670]">
                <span>🐍</span> Python
              </div>
              <div className="hidden sm:flex items-center gap-1.5 absolute -right-4 top-24 bg-white shadow-lg border border-gray-100 rounded-xl px-3 py-2 text-xs font-bold text-blue-600">
                <span>⚛️</span> React
              </div>
              <div className="hidden sm:flex items-center gap-1.5 absolute -left-3 bottom-10 bg-white shadow-lg border border-gray-100 rounded-xl px-3 py-2 text-xs font-bold text-orange-600">
                <span>🎨</span> UI/UX
              </div>
              <div className="hidden sm:flex items-center gap-1.5 absolute -right-3 bottom-6 bg-white shadow-lg border border-gray-100 rounded-xl px-3 py-2 text-xs font-bold text-emerald-600">
                <span>🪙</span> 50 Free SC
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What SkillBarter Provides */}
      <section
        id="features"
        className="py-14 bg-cover bg-center border-t border-indigo-100"
        style={{ backgroundImage: "url('/images/auth-bg.jpg')" }}
      >
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-10">
            <span className="inline-block bg-white/90 text-[#1e2670] border border-indigo-100 px-3 py-1 rounded-full text-xs font-bold mb-2">
              WHAT WE PROVIDE
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-[#1e2670]">Built for Collaborative Peer Learning</h2>
            <p className="text-gray-600 text-sm mt-1">
              Everything you need to teach, learn, and barter skills securely
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div key={f.title} className="card hover:shadow-xl transition-all hover:-translate-y-0.5">
                <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl mb-4">
                  {f.icon}
                </div>
                <h3 className="font-bold text-[#1e2670] text-base mb-1.5">{f.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works & Roles */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-6 py-14 space-y-10">
        <div>
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold text-[#1e2670]">How SkillBarter Works</h2>
            <p className="text-gray-500 text-sm mt-1">Get started in four simple steps</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {STEPS.map((s) => (
              <div key={s.num} className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-5">
                <span className="inline-block text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#1e2670] text-white mb-3">
                  Step {s.num}
                </span>
                <h3 className="font-bold text-[#1e2670] text-sm mb-1.5">{s.title}</h3>
                <p className="text-xs text-gray-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 border-t-4 border-t-emerald-500 shadow-sm">
            <h3 className="font-bold text-[#1e2670] text-lg mb-2">🎓 For Learners</h3>
            <p className="text-sm text-gray-600">
              Use your 50 free SkillCoins to book 1-on-1 mentoring sessions in Python, React, UI/UX, or any listed skill with escrow protection.
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-6 border-t-4 border-t-[#1e2670] shadow-sm">
            <h3 className="font-bold text-[#1e2670] text-lg mb-2">👨‍🏫 For Mentors</h3>
            <p className="text-sm text-gray-600">
              Set your own session fee (5–50 SkillCoins), share your meeting links directly, and build your SkillCoins wallet by helping peers.
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-6 border-t-4 border-t-purple-500 shadow-sm">
            <h3 className="font-bold text-[#1e2670] text-lg mb-2">🔄 For Peer Swappers</h3>
            <p className="text-sm text-gray-600">
              Choose the <strong>Both</strong> role to teach and learn simultaneously, or propose direct skill swaps without spending any credits.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="bg-gray-50 border-t border-gray-100 py-14">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-bold text-[#1e2670] text-center mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {FAQS.map((item) => (
              <div key={item.q} className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                <h3 className="font-bold text-[#1e2670] text-sm mb-1.5">{item.q}</h3>
                <p className="text-sm text-gray-600">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-6xl mx-auto px-6 py-12">
        <div className="bg-gradient-to-r from-[#1e2670] via-[#2563eb] to-[#7c3aed] rounded-2xl p-8 md:p-10 text-center text-white shadow-xl">
          <h2 className="text-2xl md:text-3xl font-bold mb-2">Ready to Start Exchanging Skills?</h2>
          <p className="text-blue-100 text-sm max-w-xl mx-auto mb-6">
            Join SkillBarter today, claim your 50 free SkillCoins, and connect with peers who want to learn what you know.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/register"
              className="bg-white text-[#1e2670] hover:bg-blue-50 font-bold px-7 py-3 rounded-xl text-sm transition-colors shadow-md"
            >
              Create Free Account
            </Link>
            <Link
              to="/login"
              className="border border-white/60 text-white hover:bg-white/10 font-semibold px-7 py-3 rounded-xl text-sm transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-6 text-center text-xs text-gray-500">
        SkillBarter — Peer-to-Peer Collaborative Knowledge Exchange Platform
      </footer>
    </div>
  )
}
