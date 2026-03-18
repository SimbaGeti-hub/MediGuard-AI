import Link from 'next/link';
import { Shield, Brain, Globe, FileText, Mic, MapPin, Bell, TrendingUp, ArrowRight, Check } from 'lucide-react';

export default function LandingPage() {
  const features = [
    { icon: Brain, title: 'AI-Powered Diagnosis', desc: 'GPT-4o analyzes your symptoms with the knowledge of a senior clinician', color: '#6366f1' },
    { icon: Globe, title: '8 Languages', desc: 'English, Luganda, Kiswahili, French, Arabic, Portuguese, Spanish, Kinyarwanda', color: '#22c55e' },
    { icon: FileText, title: 'Lab Result Analysis', desc: 'Upload your blood test, prescription, or discharge summary for instant explanation', color: '#f59e0b' },
    { icon: Mic, title: 'Voice Input', desc: 'Too sick to type? Just speak your symptoms in your language', color: '#ec4899' },
    { icon: MapPin, title: 'Find Nearby Care', desc: 'Locate the nearest hospitals, clinics, and pharmacies instantly', color: '#14b8a6' },
    { icon: Bell, title: 'Medication Reminders', desc: 'Never miss a dose with smart medication tracking and reminders', color: '#f97316' },
    { icon: TrendingUp, title: 'Symptom History', desc: 'Track health patterns over time and share summaries with your doctor', color: '#8b5cf6' },
    { icon: Shield, title: 'Emergency Detection', desc: 'AI detects critical situations and alerts your emergency contact via SMS', color: '#ef4444' },
  ];

  const stats = [
    { value: '20+', label: 'Medical Topics' },
    { value: '8', label: 'Languages' },
    { value: '24/7', label: 'Available' },
    { value: '100%', label: 'Private' },
  ];

  return (
    <div className="min-h-screen" style={{ background: '#0d0d14', color: '#f0f0f8' }}>

      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(13,13,20,0.8)', backdropFilter: 'blur(10px)', position: 'sticky', top: 0, zIndex: 50 }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold text-sm" style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}>M</div>
          <span className="font-bold text-white">MediGuard AI</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login">
            <button className="px-4 py-2 rounded-xl text-sm transition-all hover:text-white" style={{ color: '#9ca3af' }}>
              Sign in
            </button>
          </Link>
          <Link href="/signup">
            <button className="px-4 py-2 rounded-xl text-sm text-white font-medium transition-all hover:opacity-90" style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}>
              Get Started Free
            </button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative px-6 py-24 text-center overflow-hidden">
        {/* Glow blobs */}
        <div style={{ position: 'absolute', top: '-100px', left: '20%', width: '500px', height: '500px', background: '#4f46e5', borderRadius: '50%', filter: 'blur(120px)', opacity: 0.08, pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '-100px', right: '20%', width: '400px', height: '400px', background: '#8b5cf6', borderRadius: '50%', filter: 'blur(100px)', opacity: 0.06, pointerEvents: 'none' }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium mb-8" style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)', color: '#a5b4fc' }}>
            🌍 Built for Africa · Trusted healthcare guidance
          </div>

          <h1 className="text-5xl font-bold mb-6 leading-tight" style={{ color: 'white' }}>
            Your Personal<br />
            <span style={{ background: 'linear-gradient(135deg, #6366f1, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              AI Health Companion
            </span>
          </h1>

          <p className="text-lg mb-10 max-w-xl mx-auto" style={{ color: '#9ca3af', lineHeight: '1.7' }}>
            Get instant, accurate medical guidance in your language. Describe your symptoms, upload lab results, or ask about medications — available 24/7, free of charge.
          </p>

          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link href="/signup">
              <button className="flex items-center gap-2 px-8 py-3.5 rounded-2xl text-base font-semibold text-white transition-all hover:opacity-90 hover:scale-[1.02] active:scale-[0.99]" style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)', boxShadow: '0 0 40px rgba(99,102,241,0.25)' }}>
                Start for Free <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
            <Link href="/login">
              <button className="px-8 py-3.5 rounded-2xl text-base font-medium transition-all hover:bg-white/5" style={{ color: '#9ca3af', border: '1px solid rgba(255,255,255,0.1)' }}>
                Sign In
              </button>
            </Link>
          </div>

          <p className="mt-4 text-xs" style={{ color: '#4b5563' }}>No credit card required · Free to use · Private & secure</p>
        </div>
      </section>

      {/* Stats */}
      <section className="px-6 py-12 border-y" style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
        <div className="max-w-3xl mx-auto grid grid-cols-4 gap-8 text-center">
          {stats.map(s => (
            <div key={s.label}>
              <p className="text-3xl font-bold text-white mb-1">{s.value}</p>
              <p className="text-xs" style={{ color: '#6b7280' }}>{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-20 max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-white mb-3">Everything you need</h2>
          <p className="text-base" style={{ color: '#6b7280' }}>Professional healthcare guidance, built for the African context</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {features.map(f => (
            <div key={f.title} className="p-6 rounded-2xl transition-all hover:scale-[1.01]" style={{ background: '#13131f', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4" style={{ background: `${f.color}20` }}>
                <f.icon className="w-5 h-5" style={{ color: f.color }} />
              </div>
              <h3 className="text-sm font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-xs leading-relaxed" style={{ color: '#6b7280' }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-20" style={{ background: 'rgba(255,255,255,0.02)', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-3">How it works</h2>
          <p className="mb-14" style={{ color: '#6b7280' }}>Get medical guidance in 3 simple steps</p>
          <div className="grid grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Describe your symptoms', desc: 'Type, speak, or upload a file. Use any of our 8 supported languages.' },
              { step: '02', title: 'AI analyzes & responds', desc: 'Our agent searches medical databases and live web sources for accurate guidance.' },
              { step: '03', title: 'Take action', desc: 'Get care recommendations, doctor summaries, and nearby facility locations.' },
            ].map(s => (
              <div key={s.step} className="text-center">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-bold text-white mx-auto mb-4" style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}>{s.step}</div>
                <h3 className="text-sm font-semibold text-white mb-2">{s.title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: '#6b7280' }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20 text-center">
        <div className="max-w-xl mx-auto p-10 rounded-3xl" style={{ background: '#13131f', border: '1px solid rgba(99,102,241,0.2)' }}>
          <div className="text-4xl mb-4">🏥</div>
          <h2 className="text-2xl font-bold text-white mb-3">Ready to take control of your health?</h2>
          <p className="text-sm mb-8" style={{ color: '#6b7280' }}>Join thousands of people getting better health guidance today.</p>
          <div className="space-y-3">
            {['No credit card required', 'Available in 8 languages', 'Works on any device'].map(item => (
              <div key={item} className="flex items-center gap-2 justify-center">
                <Check className="w-4 h-4 text-green-400" />
                <span className="text-sm" style={{ color: '#9ca3af' }}>{item}</span>
              </div>
            ))}
          </div>
          <Link href="/signup">
            <button className="mt-8 w-full py-3.5 rounded-2xl text-base font-semibold text-white transition-all hover:opacity-90" style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}>
              Get Started Free
            </button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-8 border-t text-center" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        <div className="flex items-center justify-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-xs font-bold" style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}>M</div>
          <span className="text-sm font-semibold text-white">MediGuard AI</span>
        </div>
        <p className="text-xs" style={{ color: '#4b5563' }}>
          MediGuard AI provides health information, not medical advice. Always consult a qualified healthcare provider for diagnosis and treatment.
        </p>
      </footer>

    </div>
  );
}