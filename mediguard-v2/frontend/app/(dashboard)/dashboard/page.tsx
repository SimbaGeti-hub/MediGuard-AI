'use client';
import { useEffect, useState } from 'react';
import { getToken } from '@/lib/supabase/client';
import { useLangStore } from '@/lib/stores/langStore';
import { TrendingUp, MessageSquare, AlertTriangle, Activity, Loader2 } from 'lucide-react';

export default function DashboardPage() {
  const [trends, setTrends] = useState<any>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useLangStore();
  const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (!token) return;
      try {
        const [trendsRes, sessionsRes] = await Promise.all([
          fetch(`${API}/api/symptoms/trends`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${API}/api/sessions/`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        if (trendsRes.ok) setTrends(await trendsRes.json());
        if (sessionsRes.ok) { const d = await sessionsRes.json(); setSessions(d.sessions || []); }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <div className="flex items-center justify-center h-full"><Loader2 className="w-6 h-6 text-indigo-400 animate-spin" /></div>;

  const stats = [
    { label: 'Total Conversations', value: sessions.length, icon: MessageSquare, color: '#6366f1' },
    { label: 'Symptoms Tracked', value: trends?.total || 0, icon: Activity, color: '#22c55e' },
    { label: 'Top Concern', value: trends?.summary?.[0]?.symptom || 'None yet', icon: TrendingUp, color: '#f59e0b' },
    { label: 'Risk Alerts', value: trends?.trends?.filter((t: any) => t.risk_level === 'high' || t.risk_level === 'critical').length || 0, icon: AlertTriangle, color: '#ef4444' },
  ];

  return (
    <div className="p-6 max-w-4xl mx-auto overflow-y-auto h-full">
      <h1 className="text-xl font-bold mb-6" style={{ color: 'var(--text)' }}>{t('dashboard')}</h1>
      <div className="grid grid-cols-2 gap-4 mb-8">
        {stats.map(s => (
          <div key={s.label} className="rounded-2xl p-5 glass animate-fade-in">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
                <p className="text-2xl font-bold" style={{ color: 'var(--text)' }}>{s.value}</p>
              </div>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${s.color}20` }}>
                <s.icon className="w-5 h-5" style={{ color: s.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {trends?.summary?.length > 0 && (
        <div className="rounded-2xl p-5 glass mb-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Top Symptoms (Last 30 Days)</h2>
          <div className="space-y-3">
            {trends.summary.slice(0, 6).map((item: any) => {
              const max = trends.summary[0].count;
              return (
                <div key={item.symptom} className="flex items-center gap-3">
                  <span className="text-xs w-24 capitalize" style={{ color: 'var(--text-muted)' }}>{item.symptom}</span>
                  <div className="flex-1 h-2 rounded-full" style={{ background: 'var(--border)' }}>
                    <div className="h-2 rounded-full bg-indigo-500 transition-all" style={{ width: `${(item.count / max) * 100}%` }} />
                  </div>
                  <span className="text-xs w-6 text-right font-medium" style={{ color: 'var(--text)' }}>{item.count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {sessions.length > 0 && (
        <div className="rounded-2xl p-5 glass">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Recent Conversations</h2>
          <div className="space-y-2">
            {sessions.slice(0, 5).map((s: any) => (
              <div key={s.id} className="flex items-center gap-3 py-2 border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                  <MessageSquare className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate" style={{ color: 'var(--text)' }}>{s.title || 'New Conversation'}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{new Date(s.updated_at).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
