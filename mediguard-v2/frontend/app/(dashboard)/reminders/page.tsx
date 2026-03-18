'use client';
import { useEffect, useState } from 'react';
import { getToken } from '@/lib/supabase/client';
import { getReminders, createReminder, deleteReminder } from '@/lib/api/reminders';
import { useLangStore } from '@/lib/stores/langStore';
import { Bell, Plus, Trash2, Loader2, Pill } from 'lucide-react';
import toast from 'react-hot-toast';

export default function RemindersPage() {
  const [reminders, setReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ medication_name: '', dosage: '', frequency: 'daily', times: ['08:00'], notes: '' });
  const { t } = useLangStore();

  const load = async () => {
    const token = await getToken();
    if (!token) return;
    try { const r = await getReminders(token); setReminders(r.reminders || []); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = await getToken();
    if (!token) return;
    try { await createReminder(form, token); await load(); setShowForm(false); setForm({ medication_name: '', dosage: '', frequency: 'daily', times: ['08:00'], notes: '' }); toast.success('Reminder added!'); }
    catch (e) { toast.error('Failed to add reminder'); }
  };

  const handleDelete = async (id: string) => {
    const token = await getToken();
    if (!token) return;
    await deleteReminder(id, token);
    setReminders(r => r.filter(x => x.id !== id));
    toast.success('Reminder removed');
  };

  return (
    <div className="p-6 max-w-2xl mx-auto overflow-y-auto h-full">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold" style={{ color: 'var(--text)' }}>{t('reminders')}</h1>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm text-white transition-all hover:opacity-90" style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}>
          <Plus className="w-4 h-4" /> Add Reminder
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="rounded-2xl p-5 glass mb-6 space-y-4 animate-slide-up">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>New Medication Reminder</h2>
          {[['Medication Name', 'medication_name', 'text', 'e.g. Metformin'], ['Dosage', 'dosage', 'text', 'e.g. 500mg'], ['Notes', 'notes', 'text', 'Optional notes']].map(([label, key, type, ph]) => (
            <div key={key as string}>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{label}</label>
              <input type={type as string} placeholder={ph as string} value={(form as any)[key as string]} onChange={e => setForm(f => ({ ...f, [key as string]: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-sm bg-white/5 border focus:outline-none focus:border-indigo-500 transition-all" style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
            </div>
          ))}
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Time</label>
            <input type="time" value={form.times[0]} onChange={e => setForm(f => ({ ...f, times: [e.target.value] }))}
              className="px-3 py-2 rounded-xl text-sm bg-white/5 border focus:outline-none focus:border-indigo-500" style={{ borderColor: 'var(--border)', color: 'var(--text)' }} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-2 rounded-xl text-sm text-white" style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}>Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-sm border" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>Cancel</button>
          </div>
        </form>
      )}

      {loading ? <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 text-indigo-400 animate-spin" /></div>
        : reminders.length === 0 ? (
          <div className="text-center py-16">
            <Pill className="w-12 h-12 mx-auto mb-4 text-indigo-400 opacity-40" />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No medication reminders yet</p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>Add a reminder to track your medications</p>
          </div>
        ) : (
          <div className="space-y-3">
            {reminders.map(r => (
              <div key={r.id} className="rounded-2xl p-4 glass flex items-center gap-4 animate-fade-in">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0"><Pill className="w-5 h-5 text-indigo-400" /></div>
                <div className="flex-1">
                  <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>{r.medication_name}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{r.dosage} · {r.frequency} at {r.times?.join(', ')}</p>
                  {r.notes && <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>{r.notes}</p>}
                </div>
                <button onClick={() => handleDelete(r.id)} className="p-2 rounded-lg hover:text-red-400 hover:bg-red-500/10 transition-all" style={{ color: 'var(--text-muted)' }}><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
