'use client';
import { useEffect, useState } from 'react';
import { getToken } from '@/lib/supabase/client';
import { getProfile, updateProfile } from '@/lib/api/profile';
import { useLangStore } from '@/lib/stores/langStore';
import { User, Save, Loader2, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { t } = useLangStore();

  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (!token) return;
      try { const p = await getProfile(token); setProfile(p || {}); }
      catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    const token = await getToken();
    if (!token) return;
    try { await updateProfile(profile, token); toast.success('Profile saved!'); }
    catch (e) { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  const fields = [
    ['Full Name', 'full_name', 'text', ''],
    ['Age', 'age', 'number', ''],
    ['Gender', 'gender', 'text', 'Male / Female / Other'],
    ['Blood Type', 'blood_type', 'text', 'e.g. O+'],
    ['Weight (kg)', 'weight_kg', 'number', ''],
    ['Height (cm)', 'height_cm', 'number', ''],
  ];
  const textareaFields = [
    ['Known Medical Conditions', 'medical_conditions', 'e.g. Hypertension, Diabetes'],
    ['Current Medications', 'medications', 'List your current medications'],
    ['Allergies', 'allergies', 'Food, drug, or environmental allergies'],
  ];
  const emergencyFields = [
    ['Emergency Contact Name', 'emergency_contact_name', 'text'],
    ['Emergency Contact Phone', 'emergency_contact_phone', 'tel'],
    ['Relationship', 'emergency_contact_relationship', 'text'],
  ];

  if (loading) return <div className="flex items-center justify-center h-full"><Loader2 className="w-6 h-6 text-indigo-400 animate-spin" /></div>;

  return (
    <div className="p-6 max-w-2xl mx-auto overflow-y-auto h-full">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center"><User className="w-6 h-6 text-indigo-400" /></div>
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>{t('healthProfile')}</h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Your profile helps MediGuard give personalized advice</p>
        </div>
      </div>
      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-2xl p-5 glass">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Personal Information</h2>
          <div className="grid grid-cols-2 gap-3">
            {fields.map(([label, key, type, ph]) => (
              <div key={key as string} className={type === 'text' && key === 'full_name' ? 'col-span-2' : ''}>
                <label className="block text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>{label}</label>
                <input type={type as string} placeholder={ph as string} value={profile[key as string] || ''}
                  onChange={e => setProfile((p: any) => ({ ...p, [key as string]: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-white/5 border focus:outline-none focus:border-indigo-500 transition-all"
                  style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl p-5 glass">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Medical History</h2>
          <div className="space-y-3">
            {textareaFields.map(([label, key, ph]) => (
              <div key={key as string}>
                <label className="block text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>{label}</label>
                <textarea rows={3} placeholder={ph as string} value={profile[key as string] || ''}
                  onChange={e => setProfile((p: any) => ({ ...p, [key as string]: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-white/5 border focus:outline-none focus:border-indigo-500 transition-all resize-none"
                  style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl p-5 glass">
          <h2 className="text-sm font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text)' }}><Phone className="w-4 h-4 text-red-400" />Emergency Contact</h2>
          <div className="space-y-3">
            {emergencyFields.map(([label, key, type]) => (
              <div key={key as string}>
                <label className="block text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>{label}</label>
                <input type={type as string} value={profile[key as string] || ''}
                  onChange={e => setProfile((p: any) => ({ ...p, [key as string]: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-white/5 border focus:outline-none focus:border-indigo-500 transition-all"
                  style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
              </div>
            ))}
          </div>
        </div>
        <button type="submit" disabled={saving}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium text-white transition-all hover:opacity-90 disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}>
          {saving ? <><Loader2 className="w-4 h-4 animate-spin" />Saving...</> : <><Save className="w-4 h-4" />Save Profile</>}
        </button>
      </form>
    </div>
  );
}
