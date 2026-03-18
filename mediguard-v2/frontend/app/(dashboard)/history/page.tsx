'use client';
import { useEffect, useState } from 'react';
import { getToken } from '@/lib/supabase/client';
import { useLangStore } from '@/lib/stores/langStore';
import { TrendingUp, Loader2, Activity } from 'lucide-react';
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function HistoryPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { t } = useLangStore();

  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (!token) return;
      try {
        const res = await fetch(`${API}/api/symptoms/trends?days=30`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) setData(await res.json());
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <div className="flex items-center justify-center h-full"><Loader2 className="w-6 h-6 text-indigo-400 animate-spin" /></div>;

  return (
    <div className="p-6 max-w-2xl mx-auto overflow-y-auto h-full">
      <h1 className="text-xl font-bold mb-2" style={{ color: 'var(--text)' }}>{t('history')}</h1>
      <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>Your symptom patterns over the last 30 days</p>

      {!data || data.total === 0 ? (
        <div className="text-center py-16">
          <Activity className="w-12 h-12 mx-auto mb-4 text-indigo-400 opacity-40" />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No symptom history yet</p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>Start chatting to track your symptoms</p>
        </div>
      ) : (
        <>
          <div className="rounded-2xl p-5 glass mb-6">
            <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Most Reported Symptoms</h2>
            <div className="space-y-3">
              {data.summary?.map((item: any) => (
                <div key={item.symptom} className="flex items-center gap-3">
                  <span className="text-xs w-28 capitalize" style={{ color: 'var(--text-muted)' }}>{item.symptom}</span>
                  <div className="flex-1 h-2 rounded-full" style={{ background: 'var(--border)' }}>
                    <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${Math.min((item.count / data.summary[0].count) * 100, 100)}%` }} />
                  </div>
                  <span className="text-xs font-medium w-6 text-right" style={{ color: 'var(--text)' }}>{item.count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl p-5 glass">
            <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Recent Records</h2>
            <div className="space-y-2">
              {data.trends?.slice(0, 20).map((item: any, i: number) => (
                <div key={i} className="flex items-center gap-3 py-2 border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                  <span className={`text-xs px-2 py-0.5 rounded-full badge-${item.risk_level || 'low'}`}>{item.risk_level || 'low'}</span>
                  <span className="text-xs flex-1 capitalize" style={{ color: 'var(--text)' }}>{item.symptom}</span>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{new Date(item.recorded_at).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
