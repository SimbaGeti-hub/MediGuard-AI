'use client';
import { useState } from 'react';
import { useThemeStore } from '@/lib/stores/themeStore';
import { useLangStore } from '@/lib/stores/langStore';
import { LANGUAGES } from '@/lib/i18n/translations';
import { Settings, Sun, Moon, Globe, Check } from 'lucide-react';

export default function SettingsPage() {
  const { theme, setTheme } = useThemeStore();
  const { lang, setLang, t } = useLangStore();

  return (
    <div className="p-6 max-w-2xl mx-auto overflow-y-auto h-full">
      <h1 className="text-xl font-bold mb-6" style={{ color: 'var(--text)' }}>{t('settings')}</h1>

      {/* Theme */}
      <div className="rounded-2xl p-5 glass mb-4">
        <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Appearance</h2>
        <div className="grid grid-cols-2 gap-3">
          {[{key:'dark', icon: Moon, label: t('darkMode')}, {key:'light', icon: Sun, label: t('lightMode')}].map(opt => (
            <button key={opt.key} onClick={() => setTheme(opt.key as 'dark' | 'light')}
              className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${theme === opt.key ? 'border-indigo-500 bg-indigo-500/10' : 'border-transparent bg-white/5 hover:bg-white/[0.07]'}`}>
              <opt.icon className={`w-5 h-5 ${theme === opt.key ? 'text-indigo-400' : ''}`} style={{ color: theme === opt.key ? undefined : 'var(--text-muted)' }} />
              <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>{opt.label}</span>
              {theme === opt.key && <Check className="w-4 h-4 text-indigo-400 ml-auto" />}
            </button>
          ))}
        </div>
      </div>

      {/* Language */}
      <div className="rounded-2xl p-5 glass">
        <h2 className="text-sm font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text)' }}><Globe className="w-4 h-4 text-indigo-400" />Language</h2>
        <div className="grid grid-cols-2 gap-2">
          {LANGUAGES.map(l => (
            <button key={l.code} onClick={() => setLang(l.code)}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border transition-all ${lang === l.code ? 'border-indigo-500 bg-indigo-500/10' : 'border-transparent bg-white/5 hover:bg-white/[0.07]'}`}>
              <span className="text-lg">{l.flag}</span>
              <span className="text-sm" style={{ color: 'var(--text)' }}>{l.name}</span>
              {lang === l.code && <Check className="w-3.5 h-3.5 text-indigo-400 ml-auto" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
