'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { createClient, getToken } from '@/lib/supabase/client';
import { fetchSessions, createSession, deleteSession } from '@/lib/api/sessions';
import { useSessionStore } from '@/lib/stores/sessionStore';
import { useThemeStore } from '@/lib/stores/themeStore';
import { useLangStore } from '@/lib/stores/langStore';
import { LANGUAGES } from '@/lib/i18n/translations';
import { formatDate } from '@/lib/utils';
import { ChatSession } from '@/lib/types/chat';
import {
  MessageSquarePlus, User, Settings, LogOut, Trash2,
  ChevronLeft, Shield, Sun, Moon, Globe, LayoutDashboard,
  Bell, MapPin, TrendingUp, ChevronRight,
} from 'lucide-react';

export default function Sidebar({ user }: { user: any }) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();
  const { sessions, setSessions, addSession, removeSession, setActiveSession, activeSessionId } = useSessionStore();
  const { theme, toggleTheme } = useThemeStore();
  const { t, lang, setLang } = useLangStore();
  const [collapsed, setCollapsed] = useState(false);
  const [loadingNew, setLoadingNew] = useState(false);
  const [showLang, setShowLang] = useState(false);
  const [langSearch, setLangSearch] = useState('');
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);

  const loadSessions = useCallback(async () => {
    const token = await getToken();
    if (!token) return;
    try {
      const result = await fetchSessions(token);
      setSessions(result.sessions || []);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    loadSessions();

    // When a message is sent, poll every 2 seconds for 10 seconds
    // to catch the title update from the backend without needing a refresh
    const handleTitleUpdate = () => {
      if (pollRef.current) clearInterval(pollRef.current);
      let count = 0;
      pollRef.current = setInterval(async () => {
        await loadSessions();
        count++;
        if (count >= 5) {
          clearInterval(pollRef.current!);
          pollRef.current = null;
        }
      }, 2000);
    };

    window.addEventListener('session-title-updated', handleTitleUpdate);
    return () => {
      window.removeEventListener('session-title-updated', handleTitleUpdate);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [loadSessions]);

  useEffect(() => {
    const match = pathname.match(/\/chat\/([^\/]+)/);
    if (match) setActiveSession(match[1]);
  }, [pathname]);

  const handleNewChat = async () => {
    setLoadingNew(true);
    const token = await getToken();
    if (!token) { router.push('/login'); return; }
    try {
      const session = await createSession(token);
      if (session?.id) {
        addSession(session);
        setActiveSession(session.id);
        router.push(`/chat/${session.id}`);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingNew(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    const token = await getToken();
    if (!token) return;
    await deleteSession(id, token);
    removeSession(id);
    if (activeSessionId === id) router.push('/chat');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  const navItems = [
    { href: '/dashboard', icon: LayoutDashboard, label: t('dashboard') },
    { href: '/reminders',  icon: Bell,            label: t('reminders') },
    { href: '/nearby',     icon: MapPin,           label: t('nearby') },
    { href: '/history',    icon: TrendingUp,       label: t('history') },
  ];

  const grouped = sessions.reduce((acc: Record<string, ChatSession[]>, s) => {
    const label = formatDate(s?.updated_at);
    if (!acc[label]) acc[label] = [];
    acc[label].push(s);
    return acc;
  }, {});

  const filteredLangs = LANGUAGES.filter(l =>
    l.name.toLowerCase().includes(langSearch.toLowerCase()) ||
    l.region.toLowerCase().includes(langSearch.toLowerCase())
  );
  const regions = [...new Set(filteredLangs.map(l => l.region))];

  const isLight = theme === 'light';

  // ── Collapsed view ──────────────────────────────────────────────────────────
  if (collapsed) return (
    <div
      className="w-14 flex-shrink-0 flex flex-col items-center py-4 gap-2 border-r"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      <button
        onClick={() => setCollapsed(false)}
        className="p-2 rounded-lg transition-all hover:bg-white/5"
        style={{ color: 'var(--text-muted)' }}
        title="Expand sidebar"
      >
        <Shield className="w-5 h-5" />
      </button>

      <button
        onClick={handleNewChat}
        className="p-2 rounded-lg transition-all hover:bg-white/5"
        style={{ color: 'var(--text-muted)' }}
        title={t('newConversation')}
      >
        <MessageSquarePlus className="w-5 h-5" />
      </button>

      <div className="w-8 border-t my-1" style={{ borderColor: 'var(--border)' }} />

      {navItems.map(n => (
        <Link key={n.href} href={n.href}>
          <button
            className="p-2 rounded-lg transition-all hover:bg-white/5"
            style={{
              color: pathname === n.href ? '#818cf8' : 'var(--text-muted)',
              background: pathname === n.href ? 'rgba(99,102,241,0.1)' : 'transparent',
            }}
            title={n.label}
          >
            <n.icon className="w-4 h-4" />
          </button>
        </Link>
      ))}

      <div className="flex-1" />

      <Link href="/profile">
        <button className="p-2 rounded-lg hover:bg-white/5 transition-all" style={{ color: 'var(--text-muted)' }} title={t('healthProfile')}>
          <User className="w-4 h-4" />
        </button>
      </Link>
      <Link href="/settings">
        <button className="p-2 rounded-lg hover:bg-white/5 transition-all" style={{ color: 'var(--text-muted)' }} title={t('settings')}>
          <Settings className="w-4 h-4" />
        </button>
      </Link>
      <button
        onClick={toggleTheme}
        className="p-2 rounded-lg hover:bg-white/5 transition-all"
        style={{ color: 'var(--text-muted)' }}
        title={isLight ? t('darkMode') : t('lightMode')}
      >
        {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
      </button>
      <button
        onClick={handleLogout}
        className="p-2 rounded-lg hover:text-red-400 hover:bg-red-500/5 transition-all"
        style={{ color: 'var(--text-muted)' }}
        title={t('signOut')}
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );

  // ── Expanded view ───────────────────────────────────────────────────────────
  return (
    <div
      className="w-64 flex-shrink-0 flex flex-col border-r"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-xs flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}
          >
            M
          </div>
          <span className="font-semibold text-sm" style={{ color: 'var(--text)' }}>
            {t('appName')}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleTheme}
            className="p-1 rounded-lg hover:bg-white/5 transition-all"
            style={{ color: 'var(--text-muted)' }}
            title={isLight ? t('darkMode') : t('lightMode')}
          >
            {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setCollapsed(true)}
            className="p-1 rounded-lg hover:bg-white/5 transition-all"
            style={{ color: 'var(--text-muted)' }}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* New Chat Button */}
      <div className="px-3 pt-3 pb-2">
        <button
          onClick={handleNewChat}
          disabled={loadingNew}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-all disabled:opacity-50 hover:border-indigo-500/40 hover:text-indigo-300"
          style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', background: 'transparent' }}
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>{loadingNew ? 'Creating...' : t('newConversation')}</span>
        </button>
      </div>

      {/* Nav Items */}
      <div className="px-2 pb-2">
        {navItems.map(n => (
          <Link key={n.href} href={n.href}>
            <button
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all mb-0.5"
              style={{
                color: pathname === n.href ? '#a5b4fc' : 'var(--text-muted)',
                background: pathname === n.href ? 'rgba(99,102,241,0.1)' : 'transparent',
              }}
            >
              <n.icon className="w-3.5 h-3.5" />
              <span>{n.label}</span>
            </button>
          </Link>
        ))}
      </div>

      <div className="mx-3 border-t mb-2" style={{ borderColor: 'var(--border)' }} />

      {/* Sessions List */}
      <div className="flex-1 overflow-y-auto px-2 py-1">
        {Object.entries(grouped).map(([label, group]) => (
          <div key={label}>
            <p
              className="text-xs px-2 py-1.5 font-medium"
              style={{ color: 'var(--text-muted)', opacity: 0.45 }}
            >
              {label}
            </p>
            {group.map(session => (
              <div
                key={session.id}
                className="group flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-all"
                style={{
                  color: activeSessionId === session.id ? 'white' : 'var(--text-muted)',
                  background: activeSessionId === session.id ? 'rgba(99,102,241,0.1)' : 'transparent',
                  borderLeft: activeSessionId === session.id ? '2px solid #6366f1' : '2px solid transparent',
                  paddingLeft: activeSessionId === session.id ? '6px' : '8px',
                }}
                onClick={() => { setActiveSession(session.id); router.push(`/chat/${session.id}`); }}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-xs truncate">{session.title || t('newConversation')}</p>
                </div>
                <button
                  onClick={e => handleDelete(e, session.id)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-400 transition-all flex-shrink-0"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        ))}
        {sessions.length === 0 && (
          <p
            className="text-xs text-center py-8"
            style={{ color: 'var(--text-muted)', opacity: 0.35 }}
          >
            No conversations yet
          </p>
        )}
      </div>

      {/* Footer */}
      <div className="border-t p-3 space-y-0.5" style={{ borderColor: 'var(--border)' }}>
        <Link href="/profile">
          <button
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all hover:bg-white/[0.03]"
            style={{
              color: 'var(--text-muted)',
              background: pathname === '/profile' ? 'rgba(255,255,255,0.05)' : 'transparent',
            }}
          >
            <User className="w-4 h-4" />
            <span>{t('healthProfile')}</span>
          </button>
        </Link>

        <Link href="/settings">
          <button
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all hover:bg-white/[0.03]"
            style={{
              color: 'var(--text-muted)',
              background: pathname === '/settings' ? 'rgba(255,255,255,0.05)' : 'transparent',
            }}
          >
            <Settings className="w-4 h-4" />
            <span>{t('settings')}</span>
          </button>
        </Link>

        {/* Language Picker */}
        <div className="relative">
          <button
            onClick={() => { setShowLang(!showLang); setLangSearch(''); }}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all hover:bg-white/[0.03]"
            style={{ color: 'var(--text-muted)' }}
          >
            <Globe className="w-4 h-4" />
            <span className="flex-1 text-left">
              {LANGUAGES.find(l => l.code === lang)?.flag}{' '}
              {LANGUAGES.find(l => l.code === lang)?.name || 'English'}
            </span>
            <ChevronRight
              className="w-3 h-3 transition-transform"
              style={{ transform: showLang ? 'rotate(90deg)' : 'rotate(0deg)' }}
            />
          </button>

          {showLang && (
            <div
              className="absolute bottom-full mb-1 left-0 right-0 rounded-xl shadow-2xl z-50"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                maxHeight: '340px',
                overflowY: 'auto',
              }}
            >
              {/* Search */}
              <div
                className="p-2 border-b sticky top-0"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
              >
                <input
                  type="text"
                  placeholder="Search language..."
                  value={langSearch}
                  onChange={e => setLangSearch(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg text-xs focus:outline-none"
                  style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid var(--border)',
                    color: 'var(--text)',
                  }}
                  autoFocus
                />
              </div>

              {/* Grouped by region */}
              {regions.length > 0 ? (
                regions.map(region => (
                  <div key={region}>
                    <p
                      className="px-3 pt-2 pb-1 text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)', opacity: 0.4 }}
                    >
                      {region}
                    </p>
                    {filteredLangs
                      .filter(l => l.region === region)
                      .map(l => (
                        <button
                          key={l.code}
                          onClick={() => { setLang(l.code); setShowLang(false); setLangSearch(''); }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs transition-all hover:bg-white/[0.04]"
                          style={{
                            color: lang === l.code ? '#a5b4fc' : 'var(--text-muted)',
                            background: lang === l.code ? 'rgba(99,102,241,0.12)' : 'transparent',
                          }}
                        >
                          <span className="text-sm w-5 text-center">{l.flag}</span>
                          <span className="flex-1 text-left">{l.name}</span>
                          {lang === l.code && (
                            <span className="text-indigo-400 text-xs">✓</span>
                          )}
                        </button>
                      ))}
                  </div>
                ))
              ) : (
                <p className="px-3 py-6 text-xs text-center" style={{ color: 'var(--text-muted)' }}>
                  No language found
                </p>
              )}
            </div>
          )}
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs hover:text-red-400 hover:bg-red-500/5 transition-all"
          style={{ color: 'var(--text-muted)' }}
        >
          <LogOut className="w-4 h-4" />
          <span>{t('signOut')}</span>
        </button>

        <p className="text-xs px-2 pt-1 truncate" style={{ color: 'var(--text-muted)', opacity: 0.35 }}>
          {user?.email}
        </p>
      </div>
    </div>
  );
}