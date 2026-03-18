'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useLangStore } from '@/lib/stores/langStore';
import { LANGUAGES } from '@/lib/i18n/translations';
import { Shield, Mail, Lock, Loader2, Globe } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [showLang, setShowLang] = useState(false);
  const router = useRouter();
  const { t, lang, setLang } = useLangStore();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) { setError(err.message); setLoading(false); return; }
    router.push('/chat');
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    setError('');
    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });
    if (err) { setError(err.message); setGoogleLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, #0d0d14 0%, #13131f 50%, #0d0d20 100%)' }}>
      <div style={{ position: 'fixed', top: 0, left: '25%', width: '384px', height: '384px', background: '#6366f1', borderRadius: '50%', filter: 'blur(80px)', opacity: 0.05, pointerEvents: 'none' }} />
      <div style={{ position: 'fixed', bottom: 0, right: '25%', width: '384px', height: '384px', background: '#8b5cf6', borderRadius: '50%', filter: 'blur(80px)', opacity: 0.05, pointerEvents: 'none' }} />

      <div className="w-full max-w-md relative z-10 animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4 cursor-pointer" style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}>
              <Shield className="w-7 h-7 text-white" />
            </div>
          </Link>
          <h1 className="text-2xl font-bold text-white">MediGuard AI</h1>
          <p className="text-sm mt-1" style={{ color: '#6b7280' }}>{t('welcomeBack')}</p>
        </div>

        <div className="rounded-2xl p-8" style={{ background: '#13131f', border: '1px solid rgba(255,255,255,0.06)' }}>

          {/* Google Sign In */}
          <button
            onClick={handleGoogle}
            disabled={googleLoading || loading}
            className="w-full flex items-center justify-center gap-3 py-2.5 rounded-xl text-sm font-medium transition-all hover:bg-white/[0.07] disabled:opacity-50 mb-4"
            style={{ border: '1px solid rgba(255,255,255,0.1)', color: '#e5e7eb', background: 'rgba(255,255,255,0.03)' }}
          >
            {googleLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            Continue with Google
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.06)' }} />
            <span className="text-xs" style={{ color: '#4b5563' }}>or continue with email</span>
            <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.06)' }} />
          </div>

          {/* Email form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: '#9ca3af' }}>{t('email')}</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: '#6b7280' }} />
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none transition-all"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: '#9ca3af' }}>{t('password')}</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: '#6b7280' }} />
                <input
                  type="password" value={password} onChange={e => setPassword(e.target.value)} required
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none transition-all"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
                />
              </div>
            </div>

            {error && (
              <p className="text-xs px-3 py-2 rounded-lg" style={{ color: '#f87171', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
                {error}
              </p>
            )}

            <button type="submit" disabled={loading || googleLoading}
              className="w-full py-2.5 rounded-xl font-medium text-sm text-white transition-all hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}>
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing in...</> : t('login')}
            </button>
          </form>

          <p className="text-center text-xs mt-4" style={{ color: '#6b7280' }}>
            {t('noAccount')}{' '}
            <Link href="/signup" className="font-medium hover:text-indigo-300" style={{ color: '#818cf8' }}>{t('signup')}</Link>
          </p>
        </div>

        {/* Language picker */}
        <div className="mt-4 flex justify-center">
          <div className="relative">
            <button onClick={() => setShowLang(!showLang)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-all hover:text-white"
              style={{ color: '#6b7280' }}>
              <Globe className="w-3.5 h-3.5" />
              {LANGUAGES.find(l => l.code === lang)?.flag} {LANGUAGES.find(l => l.code === lang)?.name || 'English'}
            </button>
            {showLang && (
              <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 rounded-xl p-2 shadow-xl z-50 min-w-48 max-h-48 overflow-y-auto" style={{ background: '#13131f', border: '1px solid rgba(255,255,255,0.08)' }}>
                {LANGUAGES.map(l => (
                  <button key={l.code} onClick={() => { setLang(l.code); setShowLang(false); }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all"
                    style={{ color: lang === l.code ? '#a5b4fc' : '#9ca3af', background: lang === l.code ? 'rgba(99,102,241,0.15)' : 'transparent' }}>
                    <span>{l.flag}</span><span>{l.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="text-center mt-3 text-xs" style={{ color: '#374151' }}>
          <Link href="/" className="hover:text-gray-500">← Back to home</Link>
        </p>
      </div>
    </div>
  );
}