'use client';
import { useState } from 'react';
import { getToken } from '@/lib/supabase/client';
import { useLangStore } from '@/lib/stores/langStore';
import { MapPin, Search, Loader2, Phone, Navigation } from 'lucide-react';
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function NearbyPage() {
  const [places, setPlaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState('hospital');
  const [note, setNote] = useState('');
  const { t } = useLangStore();

  const findNearby = async () => {
    setLoading(true);
    try {
      const token = await getToken();
      if (!token) return;
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const res = await fetch(`${API}/api/nearby/?lat=${lat}&lng=${lng}&type=${type}`, { headers: { Authorization: `Bearer ${token}` } });
        const data = await res.json();
        setPlaces(data.places || []);
        if (data.note) setNote(data.note);
        setLoading(false);
      }, () => {
        // Fallback to Kampala coords
        fetch(`${API}/api/nearby/?lat=0.3476&lng=32.5825&type=${type}`, { headers: { Authorization: `Bearer ${token}` } })
          .then(r => r.json()).then(d => { setPlaces(d.places || []); if(d.note) setNote(d.note); setLoading(false); });
      });
    } catch (e) { console.error(e); setLoading(false); }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto overflow-y-auto h-full">
      <h1 className="text-xl font-bold mb-6" style={{ color: 'var(--text)' }}>{t('nearby')}</h1>
      <div className="rounded-2xl p-5 glass mb-6">
        <div className="flex gap-2 mb-4">
          {['hospital', 'clinic', 'pharmacy'].map(tp => (
            <button key={tp} onClick={() => setType(tp)}
              className={`flex-1 py-2 rounded-xl text-xs font-medium transition-all capitalize ${type === tp ? 'text-white' : 'border'}`}
              style={type === tp ? { background: 'linear-gradient(135deg, #4f46e5, #6366f1)' } : { borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
              {tp}
            </button>
          ))}
        </div>
        <button onClick={findNearby} disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm text-white transition-all hover:opacity-90 disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}>
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Finding...</> : <><Search className="w-4 h-4" />Find Nearby {type}s</>}
        </button>
      </div>
      {note && <p className="text-xs mb-4 px-1" style={{ color: 'var(--text-muted)' }}>{note}</p>}
      <div className="space-y-3">
        {places.map((p, i) => (
          <div key={i} className="rounded-2xl p-4 glass animate-fade-in">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0"><MapPin className="w-5 h-5 text-indigo-400" /></div>
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{p.name}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{p.address}</p>
                {p.distance && <p className="text-xs mt-0.5 text-green-400">{p.distance}</p>}
                {p.phone && (
                  <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-xs mt-1 text-indigo-400 hover:text-indigo-300">
                    <Phone className="w-3 h-3" />{p.phone}
                  </a>
                )}
              </div>
              <a href={`https://maps.google.com/?q=${encodeURIComponent(p.name + ' ' + (p.address || ''))}`} target="_blank" rel="noopener noreferrer"
                className="p-2 rounded-lg hover:bg-white/5 transition-all" style={{ color: 'var(--text-muted)' }}>
                <Navigation className="w-4 h-4" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
